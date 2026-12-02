/**
 * Builds the TIDS PDF report at a score in each band, so a drawing error in
 * the recovery outlook (bar, figures or pathway) fails here, not only in the
 * browser tests.
 */
import { describe, expect, it } from 'vitest';
import { generateScreeningReport } from './screening';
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
