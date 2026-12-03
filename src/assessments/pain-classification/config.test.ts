import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACUTE_CHILDREN, KEYS, fieldError, hasAllFields, loadChildInputs } from './config';
import { set as storeSet } from '../../lib/storage';
import { fakeSessionStorage } from '../../lib/__fixtures__/session-storage';

const COMPLETE: Record<string, Record<string, number>> = {
  msi: { somatic: 20, nonsomatic: 10 },
  briefslanss: { total_score: 4 },
  frebaq: { total_score: 0 },
  phq4: { total_score: 7 },
  tids: { pain: 3, affect: 4, intrusion: 1 },
};

const msi = ACUTE_CHILDREN.find((c) => c.slug === 'msi')!;
const tids = ACUTE_CHILDREN.find((c) => c.slug === 'tids')!;

describe('TIDS child', () => {
  it('takes the three subscales from a scored survey result', () => {
    expect(tids.fromResult({ total_score: 8, subscales: { pain: 3, affect: 4, intrusion: 1 } })).toEqual({
      pain: 3,
      affect: 4,
      intrusion: 1,
    });
  });

  it('rejects a result without subscales', () => {
    expect(tids.fromResult({ total_score: 8 })).toBeNull();
    expect(tids.fromResult(null)).toBeNull();
  });
});

describe('fieldError', () => {
  const field = { key: 'pain', label: 'Uncontrolled Pain', min: 0, max: 8 };

  it('accepts whole numbers from min to max, and an empty field', () => {
    for (const v of [0, 4, 8, undefined, Number.NaN]) expect(fieldError(field, v)).toBeNull();
  });

  it('rejects scores outside the range', () => {
    expect(fieldError(field, 9)).toBe('Enter a score from 0 to 8.');
    expect(fieldError(field, -1)).toBe('Enter a score from 0 to 8.');
  });

  it('rejects decimals, or values off a custom step', () => {
    expect(fieldError(field, 2.5)).toBe('Enter a whole number.');
    expect(fieldError({ ...field, step: 0.5 }, 2.5)).toBeNull();
    expect(fieldError({ ...field, step: 0.5 }, 2.25)).toBe('Enter a multiple of 0.5.');
  });
});

describe('hasAllFields', () => {
  it('needs a finite number for every manual field', () => {
    expect(hasAllFields(msi, { somatic: 20, nonsomatic: 10 })).toBe(true);
    expect(hasAllFields(msi, { somatic: 20 })).toBe(false);
    expect(hasAllFields(msi, { somatic: 20, nonsomatic: Number.NaN })).toBe(false);
    expect(hasAllFields(msi, null)).toBe(false);
    // In range only: MSI somatic is 0–60.
    expect(hasAllFields(msi, { somatic: 61, nonsomatic: 10 })).toBe(false);
    expect(hasAllFields(msi, { somatic: 20.5, nonsomatic: 10 })).toBe(false);
  });

  it('counts 0 as a value, not as missing', () => {
    expect(hasAllFields(msi, { somatic: 0, nonsomatic: 0 })).toBe(true);
  });
});

describe('loadChildInputs', () => {
  beforeEach(() => vi.stubGlobal('window', { sessionStorage: fakeSessionStorage() }));
  afterEach(() => vi.unstubAllGlobals());

  const save = (inputs: Record<string, Record<string, number>>) => {
    for (const [slug, values] of Object.entries(inputs)) storeSet(KEYS.manualPrefix + slug, values);
  };

  it('returns every child once all are complete', () => {
    save(COMPLETE);
    expect(loadChildInputs()).toEqual(COMPLETE);
  });

  it('returns null when a child is missing', () => {
    const { phq4: _omit, ...rest } = COMPLETE;
    save(rest);
    expect(loadChildInputs()).toBeNull();
  });

  it('requires TIDS, even though the classification model does not use it', () => {
    const { tids: _omit, ...rest } = COMPLETE;
    save(rest);
    expect(loadChildInputs()).toBeNull();
  });

  it('returns null when a stored score is out of range', () => {
    save({ ...COMPLETE, tids: { pain: 9, affect: 4, intrusion: 1 } });
    expect(loadChildInputs()).toBeNull();
  });

  it('returns null when a child is only partly filled', () => {
    save({ ...COMPLETE, msi: { somatic: 20 } });
    expect(loadChildInputs()).toBeNull();
  });
});
