/**
 * Builds the TIDS and Pain Classification PDF reports at a score in each
 * band, so a drawing error in the recovery outlook (bar, pathway or reference
 * note) fails here, not only in the browser tests.
 */
import { describe, expect, it } from 'vitest';
import { generateScreeningReport } from './screening';
import { generatePainClassificationReport } from './pain-classification';
import { TIDS } from '../../assessments/tids/definition';
import { SYMPTOMS } from '../../assessments/tids/scoring';

const CASES: [string, number[]][] = [
  ['low (2)', [0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]],
  ['moderate (7)', [1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1]],
  ['high (13)', [1, 2, 2, 1, 1, 2, 1, 1, 0, 1, 0, 1]],
];

describe('TIDS PDF report', () => {
  it.each(CASES)('builds at a %s score', async (_name, values) => {
    const response = Object.fromEntries(SYMPTOMS.map((s, i) => [`${s}_exp`, values[i]]));
    const bytes = await generateScreeningReport(TIDS, { result: TIDS.score(response), patientName: 'Test' });
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe('%PDF-');
  });
});

describe('Pain Classification PDF report', () => {
  it.each([
    ['low', { pain: 1, affect: 1, intrusion: 0 }],
    ['moderate, none flagged', { pain: 2, affect: 2, intrusion: 0 }],
    ['high, all flagged', { pain: 6, affect: 6, intrusion: 2 }],
  ])('builds with a %s TIDS outlook', async (_name, subscores) => {
    const bytes = await generatePainClassificationReport({
      classification: 'Nociceptive',
      probs: [
        { category: 'Nociceptive', prob: 0.7 },
        { category: 'Other', prob: 0.3 },
      ],
      rows: [{ shortName: 'TIDS', entries: Object.entries(subscores), comment: '' }],
      tids: { subscores },
      patientName: 'Test',
    });
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe('%PDF-');
  });
});
