import { describe, it, expect } from 'vitest';
import * as phq4 from './phq4/scoring';
import * as slanss from './briefslanss/scoring';
import * as frebaq from './frebaq/scoring';
import * as tids from './tids/scoring';
import { TIDS_OUTLOOK } from './tids/definition';
import { bandFor, resolveOutlook } from './outlook';
import { SCREENERS, screenerBySlug } from './screeners';
import { assessmentBySlug } from './registry';

/** Build a response with every item rated `value`, or per-item via an array. */
function respond(symptoms: readonly string[], values: number | number[], extra = {}) {
  const r: Record<string, unknown> = { ...extra };
  symptoms.forEach((s, i) => {
    r[`${s}_exp`] = Array.isArray(values) ? values[i] : values;
  });
  return r;
}

describe('PHQ-4', () => {
  const score = (v: number | number[]) => phq4.score(respond(phq4.SYMPTOMS, v) as phq4.PHQ4Response);

  it('sums the four 0–3 items', () => {
    expect(score([0, 1, 2, 3]).total_score).toBe(6);
    expect(score(3).total_score).toBe(phq4.MAX_SCORE);
  });

  it.each([
    [0, 'normal', 'Normal — minimal distress'],
    [2, 'normal', 'Normal — minimal distress'],
    [3, 'mild', 'Mild psychological distress'],
    [5, 'mild', 'Mild psychological distress'],
    [6, 'moderate', 'Moderate psychological distress'],
    [8, 'moderate', 'Moderate psychological distress'],
    [9, 'severe', 'Severe psychological distress'],
    [12, 'severe', 'Severe psychological distress'],
  ])('total %i → %s', (total, tone, interpretation) => {
    // Spread the total across items (max 3 each).
    const items = [0, 0, 0, 0].map((_, i) => Math.max(0, Math.min(3, total - 3 * i)));
    const r = score(items);
    expect(r.total_score).toBe(total);
    expect(r.interpretation).toBe(interpretation);
    expect(phq4.tone(total)).toBe(tone);
    expect(phq4.SCORING.isElevated(total)).toBe(total >= phq4.CUTOFFS.mild);
  });
});

describe('Brief S-LANSS', () => {
  const score = (v: number | number[]) =>
    slanss.score(respond(slanss.SYMPTOMS, v) as slanss.BriefSLANSSResponse);

  it('counts Yes answers', () => {
    expect(score([1, 0, 1, 0]).total_score).toBe(2);
    expect(score(1).total_score).toBe(slanss.MAX_SCORE);
  });

  it('flips to neuropathic at the cutoff', () => {
    expect(score([1, 1, 0, 0]).interpretation).toBe('Pain is less likely to be neuropathic');
    expect(score([1, 1, 1, 0]).interpretation).toBe('Pain is predominantly neuropathic');
    expect(slanss.tone(slanss.NEUROPATHIC_CUTOFF - 1)).toBe('normal');
    expect(slanss.tone(slanss.NEUROPATHIC_CUTOFF)).toBe('elevated');
  });
});

describe('FreBAQ', () => {
  const score = (v: number | number[], extra = {}) =>
    frebaq.score(respond(frebaq.SYMPTOMS, v, extra) as frebaq.FreBAQResponse);

  it('sums the six 0–4 items', () => {
    expect(score([0, 1, 2, 3, 4, 0]).total_score).toBe(10);
    expect(score(4).total_score).toBe(frebaq.MAX_SCORE);
  });

  it('flags the upper half as elevated', () => {
    expect(frebaq.tone(frebaq.ELEVATED_CUTOFF - 1)).toBe('normal');
    expect(frebaq.tone(frebaq.ELEVATED_CUTOFF)).toBe('elevated');
  });

  it('does not score the bothersome area', () => {
    expect(score(1, { bothersome_area: 'left knee' }).total_score).toBe(6);
  });
});

describe('TIDS', () => {
  const score = (v: number | number[]) => tids.score(respond(tids.SYMPTOMS, v) as tids.TIDSResponse);
  /** Rate only the given guide item numbers (1–12) as `value`. */
  const only = (items: number[], value = 2) =>
    tids.SYMPTOMS.map((_, i) => (items.includes(i + 1) ? value : 0));

  it('sums the twelve 0–2 items', () => {
    expect(score(2).total_score).toBe(tids.MAX_SCORE);
    expect(score(1).total_score).toBe(12);
  });

  it('builds each subscale from the guide item numbers', () => {
    // Uncontrolled Pain = 2+3+6+8, Negative Affect = 1+7+9+10+11+12, Intrusion = 4+5.
    expect(score(only([2, 3, 6, 8])).subscales).toEqual({ pain: 8, affect: 0, intrusion: 0 });
    expect(score(only([1, 7, 9, 10, 11, 12])).subscales).toEqual({ pain: 0, affect: 12, intrusion: 0 });
    expect(score(only([4, 5])).subscales).toEqual({ pain: 0, affect: 0, intrusion: 4 });
  });

  it('subscale maxima add up to the total maximum, and every item is in one subscale', () => {
    expect(tids.SUBSCALES.reduce((a, s) => a + s.max, 0)).toBe(tids.MAX_SCORE);
    const items = tids.SUBSCALES.flatMap((s) => s.items).sort((a, b) => a - b);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const s of tids.SUBSCALES) expect(s.max).toBe(s.items.length * 2);
  });

  it('total equals the sum of its subscales', () => {
    const r = score([2, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0]);
    expect(tids.fromSubscales(r.subscales)).toBe(r.total_score);
  });

  it.each([
    [0, 'low', 'normal'],
    [3, 'low', 'normal'],
    [4, 'moderate', 'moderate'],
    [10, 'moderate', 'moderate'],
    [11, 'high', 'severe'],
    [24, 'high', 'severe'],
  ])('total %i → %s band', (total, band, tone) => {
    expect(tids.band(total)).toBe(band);
    expect(tids.tone(total)).toBe(tone);
    expect(tids.SCORING.isElevated(total)).toBe(band !== 'low');
  });

  it('labels the result with the decision-tree conclusion', () => {
    expect(score(0).interpretation).toBe('Recovery predicted');
    expect(score(2).interpretation).toBe('Minimal or no recovery predicted');
  });
});

describe('recovery outlook', () => {
  it('bands cover 0 to the maximum with no gaps or overlaps', () => {
    const bands = TIDS_OUTLOOK.bands;
    expect(bands[0].min).toBe(0);
    expect(bands[bands.length - 1].max).toBe(tids.MAX_SCORE);
    for (let i = 1; i < bands.length; i++) expect(bands[i].min).toBe(bands[i - 1].max + 1);
    for (let t = 0; t <= tids.MAX_SCORE; t++) expect(bandFor(TIDS_OUTLOOK, t).key).toBe(tids.band(t));
  });

  it("colours each band with the same tone as the score card (scoring.ts tone())", () => {
    for (let t = 0; t <= tids.MAX_SCORE; t++) expect(bandFor(TIDS_OUTLOOK, t).tone).toBe(tids.tone(t));
  });

  it('checks the subscales in the bands the decision tree says (scoring.ts)', () => {
    expect(TIDS_OUTLOOK.bands.map((b) => [b.key, b.checksSubscales])).toEqual(
      Object.entries(tids.SUBSCALES_CHECKED),
    );
  });

  it('stops at "Recovery predicted" in the low band, without flagging subscales', () => {
    const s = resolveOutlook(TIDS_OUTLOOK, 3, { pain: 3, affect: 0, intrusion: 0 });
    expect(s.band.key).toBe('low');
    expect(s.subscales.every((x) => !x.active && !x.flagged)).toBe(true);
  });

  it('flags subscales over their cutoff in the moderate and high bands', () => {
    const s = resolveOutlook(TIDS_OUTLOOK, 12, { pain: 7, affect: 4, intrusion: 0 });
    expect(s.band.key).toBe('high');
    expect(s.subscales.map((x) => [x.spec.key, x.flagged])).toEqual([
      ['pain', true],
      ['affect', true],
      ['intrusion', false],
    ]);
  });

  it('flags each subscale exactly at its decision-tree cutoff', () => {
    const flagged = (sub: Record<string, number>) =>
      resolveOutlook(TIDS_OUTLOOK, 7, sub).subscales.filter((x) => x.flagged).map((x) => x.spec.key);
    // Pain and Negative Affect flag at 3, Intrusion / Hyperarousal at 1.
    expect(flagged({ pain: 2, affect: 2, intrusion: 0 })).toEqual([]);
    expect(flagged({ pain: 3, affect: 3, intrusion: 1 })).toEqual(['pain', 'affect', 'intrusion']);
  });

  it('names the zones from best to worst outlook as the score rises', () => {
    expect(TIDS_OUTLOOK.bands.map((b) => b.zone)).toEqual([
      'Recovery predicted',
      'Moderate or unknown risk',
      'Minimal or no recovery predicted',
    ]);
  });

  it('cites the cut-score paper with its DOI and the CC BY-NC-SA licence', () => {
    const ref = TIDS_OUTLOOK.reference;
    expect(ref.text).toBe('Walton DM, et al. PLoS One. 2021;16(3):e0248745.');
    expect(ref.doi).toBe('10.1371/journal.pone.0248745');
    expect(ref.licence).toContain('CC BY-NC-SA 4.0');
  });
});

describe('shared screener behaviour', () => {
  it('uses the comment when given, else a placeholder', () => {
    const withComment = phq4.score(
      respond(phq4.SYMPTOMS, 0, { other_comments: 'Slept badly' }) as phq4.PHQ4Response,
    );
    expect(withComment.comments).toBe('Slept badly');
    expect(phq4.score(respond(phq4.SYMPTOMS, 0) as phq4.PHQ4Response).comments).toBe(
      'No comment provided.',
    );
  });

  it('counts a missing item as 0', () => {
    const r = respond(frebaq.SYMPTOMS, 2);
    delete r.notPart_exp;
    expect(frebaq.score(r as frebaq.FreBAQResponse).total_score).toBe(10);
  });

  it('definitions agree with the scorers they wrap', () => {
    expect(screenerBySlug('phq4').scoring.maxScore).toBe(phq4.MAX_SCORE);
    expect(screenerBySlug('briefslanss').scoring.maxScore).toBe(slanss.MAX_SCORE);
    expect(screenerBySlug('frebaq').scoring.maxScore).toBe(frebaq.MAX_SCORE);
    expect(screenerBySlug('tids').scoring.maxScore).toBe(tids.MAX_SCORE);
    expect(screenerBySlug('tids').report.note).toContain('0–3 recovery predicted, 4–10 moderate or unknown risk, 11–24');
    expect(screenerBySlug('phq4').report.note).toContain('0–2 normal, 3–5 mild, 6–8 moderate, 9–12 severe');
  });

});

/**
 * Checks every screener definition is wired consistently, so a new screener
 * that is half set up fails here rather than in the browser.
 */
describe.each(SCREENERS.map((d) => [d.slug, d] as const))('%s definition', (_slug, def) => {
  const itemKeys = def.questions.map((q) => `${q.symptom}_exp`);

  it('has a registry entry (name, description, hub card)', () => {
    expect(() => assessmentBySlug(def.slug)).not.toThrow();
  });

  it('prints one answer-sheet row per question, with the same keys', () => {
    const sheetKeys = def.omrTemplate.sections.flatMap((s) => s.rows.flatMap((r) => r.fields.map((f) => f.key)));
    expect(sheetKeys).toEqual(itemKeys);
  });

  it('prints the same answer values the survey offers', () => {
    const values = def.options.map((o) => o.value);
    for (const row of def.omrTemplate.sections.flatMap((s) => s.rows)) {
      expect(row.fields[0].bubbles.map((b) => b.value)).toEqual(values);
    }
  });

  it('scores the top answer on every item as the maximum score', () => {
    const top = Math.max(...def.options.map((o) => o.value));
    const response = Object.fromEntries(itemKeys.map((k) => [k, top]));
    expect(def.score(response).total_score).toBe(def.scoring.maxScore);
  });

  it('scores the bottom answer on every item as 0', () => {
    const bottom = Math.min(...def.options.map((o) => o.value));
    const response = Object.fromEntries(itemKeys.map((k) => [k, bottom]));
    expect(def.score(response).total_score).toBe(0);
  });
});
