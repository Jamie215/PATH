/**
 * Smoke tests for every user flow, in a real browser against the built site.
 * Unit tests cover scoring; these check the pages work end to end: each
 * survey can be completed, its results show the right score, and the PDF
 * downloads. Each test gets a fresh browser context (an empty sessionStorage).
 */
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SCREENERS } from '../src/assessments/screeners';
import { assessmentBySlug } from '../src/assessments/registry';
import { PDFDocument, PDFRadioGroup } from 'pdf-lib';
import { generateCombinedAnswerSheets } from '../src/lib/omr/sheet';
import { MSI_OMR_TEMPLATE } from '../src/assessments/msi/omr-template';
import { BRIEFSLANSS_OMR_TEMPLATE } from '../src/assessments/briefslanss/omr-template';
import { FREBAQ_OMR_TEMPLATE } from '../src/assessments/frebaq/omr-template';
import { PHQ4_OMR_TEMPLATE } from '../src/assessments/phq4/omr-template';
import { TIDS_OMR_TEMPLATE } from '../src/assessments/tids/omr-template';

/**
 * Pick option `idx` (or the last one, if fewer) in every rating group,
 * including MSI follow-ups that only appear once a frequency is chosen.
 */
async function answerAll(page: Page, idx: number): Promise<void> {
  // Surveys render in the browser after load; wait for one before answering.
  await page.locator('.rating[role=radiogroup]').first().waitFor();
  const unanswered = page.locator('.rating[role=radiogroup]:not(:has([aria-checked=true]))');
  for (let guard = 0; guard < 50 && (await unanswered.count()) > 0; guard++) {
    const options = unanswered.first().getByRole('radio');
    await options.nth(Math.min(idx, (await options.count()) - 1)).click();
  }
}

/** Click a download button and check a real PDF arrives. */
async function expectPdf(page: Page, button: RegExp): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: button }).click(),
  ]);
  const bytes = readFileSync((await download.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  return download.suggestedFilename();
}

/**
 * Record every request that goes anywhere but this site. Patient data must
 * never leave the browser (CLAUDE.md), so every test fails if a page contacts
 * another host. `data:` and `blob:` URLs stay inside the browser and are fine.
 * The CSP already blocks most hosts; this also catches requests it lets
 * through (Hugging Face, allowed for the handwriting model). No flow here loads the handwriting model; a test that does must allow
 * Hugging Face explicitly.
 */
function watchOutsideRequests(page: Page, baseURL: string): string[] {
  const site = new URL(baseURL).origin;
  const outside: string[] = [];
  const check = (url: string) => {
    if (url.startsWith('data:') || url.startsWith('blob:')) return;
    if (new URL(url).origin !== site && !outside.includes(url)) outside.push(url);
  };
  // Page and context events together cover the page, its frames and workers.
  page.on('request', (r) => check(r.url()));
  page.context().on('request', (r) => check(r.url()));
  return outside;
}

let outsideRequests: string[] = [];
test.beforeEach(({ page, baseURL }) => {
  outsideRequests = watchOutsideRequests(page, baseURL!);
});
test.afterEach(() => {
  expect(outsideRequests, 'requests to a host other than this site').toEqual([]);
});

/** Fail the test on any uncaught page error or console error. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test.describe('screeners', () => {
  for (const def of SCREENERS) {
    const { title } = assessmentBySlug(def.slug);

    test(`${title}: survey → results → PDF`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`/${def.slug}/`);
      await expect(page.locator('h1')).toHaveText(title);

      if (def.areaField) {
        await page.locator('.area__input').fill('My Right Knee.');
        await page.getByRole('button', { name: 'Confirm' }).click();
        await expect(page.locator('.area-summary__text')).toContainText('my right knee');
      }

      // The top answer on every item gives the maximum score.
      await answerAll(page, 99);
      await page.getByRole('button', { name: 'See results' }).click();
      await page.waitForURL(`**/${def.slug}/results/`);
      await expect(page.locator('.score-card__value')).toHaveText(String(def.scoring.maxScore));
      if (def.areaField) await expect(page.locator('.area-body')).toHaveText('right knee');
      if (def.outlook) {
        // The top answer everywhere lands in the highest band, with every subscale flagged.
        const top = def.outlook.bands[def.outlook.bands.length - 1];
        await expect(page.locator('.scale__tick--active .scale__zone')).toHaveText(top.zone);
        await expect(page.locator('.sub--flag')).toHaveCount(def.outlook.subscales.length);
        await expect(page.locator('.outlook-section__ref a')).toHaveAttribute(
          'href',
          `https://doi.org/${def.outlook.reference.doi}`,
        );
      }

      expect(await expectPdf(page, /Download results/)).toMatch(new RegExp(`^${def.report.filenamePrefix}`));
      expect(errors).toEqual([]);
    });
  }
});

test('Edit answers: results → survey keeps the saved answers', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/phq4/');
  await answerAll(page, 1); // "Several days" on all four items: total 4
  await page.getByRole('button', { name: 'See results' }).click();
  await page.waitForURL('**/phq4/results/');
  await expect(page.locator('.score-card__value')).toHaveText('4');

  await page.getByRole('link', { name: 'Edit answers' }).click();
  await page.waitForURL('**/phq4/');
  await expect(page.locator('.rating [aria-checked=true]')).toHaveCount(4);
  // Change one answer to the top option and resubmit: total 6.
  await page.locator('.rating[role=radiogroup]').first().getByRole('radio').last().click();
  await page.getByRole('button', { name: 'See results' }).click();
  await page.waitForURL('**/phq4/results/');
  await expect(page.locator('.score-card__value')).toHaveText('6');
  expect(errors).toEqual([]);
});

test('Symptom Index: intake → survey → results with charts → PDF', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/msi/');
  await page.getByRole('radio', { name: /healthcare professional/ }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.waitForURL('**/msi/survey/');
  await answerAll(page, 2); // Often · Quite Bothersome on every symptom
  await page.getByRole('button', { name: 'See results' }).click();
  await page.waitForURL('**/msi/results/');
  await expect(page.getByText('Screening results')).toBeVisible(); // professional-only
  await expect(page.locator('canvas')).toHaveCount(2);
  await expectPdf(page, /Download results/);
  expect(errors).toEqual([]);
});

/** Start Pain Classification (acute) as a patient or a professional. */
async function startPainClassification(page: Page, role: RegExp): Promise<void> {
  await page.goto('/pain-classification/');
  await page.getByRole('radio', { name: /Acute/ }).click();
  await page.getByRole('radio', { name: role }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.waitForURL('**/pain-classification/acute/');
}

test('Pain Classification, professional: manual scores → classification → PDF', async ({ page }) => {
  const errors = watchErrors(page);
  await startPainClassification(page, /healthcare professional/);

  // The workbook's worked example: MSI 20/10, S-LANSS 4, FreBAQ 0, PHQ-4 7;
  // then TIDS subscales Pain 3, Affect 4, Intrusion 1 (total 8, moderate band).
  const scores = page.locator('input[type=number]');
  await expect(scores).toHaveCount(8);
  for (const [i, v] of [20, 10, 4, 0, 7, 3, 4, 1].entries()) {
    await scores.nth(i).fill(String(v));
    await scores.nth(i).blur();
  }
  await page.getByRole('button', { name: /See results/ }).click();
  await page.waitForURL('**/pain-classification/results/');
  await expect(page.locator('main')).toContainText('Mood-Dominant');
  await expect(page.locator('main')).toContainText('65.7%'); // TIDS does not change the model
  await expect(page.locator('.scale__tick--active .scale__zone')).toHaveText('Moderate or unknown risk');
  await expect(page.locator('.sub--flag')).toHaveCount(3);
  await expect(page.locator('.outlook-section__ref')).toContainText('PLoS One. 2021');
  await expectPdf(page, /Download results/);
  expect(errors).toEqual([]);
});

test('Pain Classification, professional: take a test in the pop-up → card filled', async ({ page }) => {
  const errors = watchErrors(page);
  await startPainClassification(page, /healthcare professional/);
  const card = page.locator('.card').filter({ hasText: 'Anxiety & Depression' });
  await expect(card).not.toHaveClass(/card--done/);

  await card.getByRole('button', { name: 'Take test' }).click();
  const dialog = page.getByRole('dialog');
  await answerAll(page, 99); // top answer on every item: PHQ-4 total 12
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toHaveCount(0);

  await expect(card).toHaveClass(/card--done/);
  await expect(card.locator('input[type=number]')).toHaveValue('12');
  await expect(card.getByRole('button', { name: 'Edit the response' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Pain Classification, professional: upload a filled PDF → confirm → classification', async ({ page }) => {
  const errors = watchErrors(page);
  // The combined "all tests" PDF, made by the app's own sheet code, with the
  // first option picked in every question (made-up answers; all scores 0).
  const doc = await PDFDocument.load(
    await generateCombinedAnswerSheets(
      [MSI_OMR_TEMPLATE, BRIEFSLANSS_OMR_TEMPLATE, FREBAQ_OMR_TEMPLATE, PHQ4_OMR_TEMPLATE, TIDS_OMR_TEMPLATE].map(
        (template) => ({ template }),
      ),
    ),
  );
  for (const field of doc.getForm().getFields()) {
    if (field instanceof PDFRadioGroup) field.select(field.getOptions()[0]);
  }
  const pdf = Buffer.from(await doc.save());

  await startPainClassification(page, /healthcare professional/);
  await page.getByRole('button', { name: 'Upload completed tests' }).click();
  await page
    .getByRole('dialog')
    .locator('input[type=file]')
    .setInputFiles({ name: 'all-tests.pdf', mimeType: 'application/pdf', buffer: pdf });

  // Each test opens pre-filled for a person to confirm.
  for (let i = 0; i < 5; i++) {
    await page.getByRole('dialog').getByRole('button', { name: /^Confirm/ }).click();
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.card--done')).toHaveCount(5);

  await page.getByRole('button', { name: /See results/ }).click();
  await page.waitForURL('**/pain-classification/results/');
  await expect(page.locator('.scale__tick--active .scale__zone')).toHaveText('Recovery predicted'); // TIDS 0
  expect(errors).toEqual([]);
});

test('Pain Classification: a partly filled test never reaches the results page', async ({ page }) => {
  await startPainClassification(page, /healthcare professional/);
  await page.locator('input[type=number]').first().fill('20'); // MSI somatic only
  await page.locator('input[type=number]').first().blur();
  await page.goto('/pain-classification/results/');
  await page.waitForURL('**/pain-classification/acute/');
});

test('Pain Classification: an out-of-range score is flagged and blocks the results', async ({ page }) => {
  await startPainClassification(page, /healthcare professional/);
  const scores = page.locator('input[type=number]');
  // Every score in range, except TIDS Uncontrolled Pain (0–8) entered as 9.
  for (const [i, v] of [20, 10, 4, 0, 7, 9, 4, 1].entries()) {
    await scores.nth(i).fill(String(v));
    await scores.nth(i).blur();
  }
  const pain = scores.nth(5);
  await expect(pain).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('alert').filter({ hasText: 'Enter a score from 0 to 8.' })).toBeVisible();
  await page.goto('/pain-classification/results/');
  await page.waitForURL('**/pain-classification/acute/');

  // Correcting it clears the message.
  await scores.nth(5).fill('3');
  await scores.nth(5).blur();
  await expect(scores.nth(5)).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByText('Enter a score from 0 to 8.')).toHaveCount(0);
});

test('Pain Classification, patient: five tests → score-free review → answers PDF', async ({ page }) => {
  const errors = watchErrors(page);
  await startPainClassification(page, /patient/);

  for (let step = 1; step <= 5; step++) {
    await expect(page.locator('.flow__title')).toContainText(`${step}.`);
    if (await page.locator('.area__input').count()) {
      await page.locator('.area__input').fill('neck');
      await page.getByRole('button', { name: 'Confirm' }).click();
    }
    await answerAll(page, 1);
    await page.getByRole('button', { name: step < 5 ? /Next test/ : /Finish & review/ }).click();
  }

  await page.waitForURL('**/pain-classification/review/');
  await expect(page.locator('main')).toContainText('Body Awareness');
  await expect(page.locator('main')).not.toContainText('Mood-Dominant'); // patients never see a classification
  await expectPdf(page, /Download my responses/);
  expect(errors).toEqual([]);
});

test('returning to the hub clears all patient data', async ({ page }) => {
  await page.goto('/phq4/');
  await answerAll(page, 0);
  await page.getByRole('button', { name: 'See results' }).click();
  await page.waitForURL('**/phq4/results/');
  await page.goto('/');
  const left = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('path:')));
  expect(left).toEqual([]);
});
