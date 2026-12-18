import { describe, expect, it } from 'vitest';
import { splitSavedResponse } from './saved-response';

describe('splitSavedResponse', () => {
  it('returns null when nothing is saved', () => {
    expect(splitSavedResponse(null)).toBeNull();
  });

  it('separates answers, area and comment', () => {
    expect(
      splitSavedResponse({ a_exp: 1, b_exp: 0, bothersome_area: 'right knee', other_comments: 'worse at night' }),
    ).toEqual({ answers: { a_exp: 1, b_exp: 0 }, area: 'right knee', comments: 'worse at night' });
  });

  it('leaves area and comment undefined when absent', () => {
    expect(splitSavedResponse({ pain_freq: 2 })).toEqual({ answers: { pain_freq: 2 }, area: undefined, comments: undefined });
  });
});
