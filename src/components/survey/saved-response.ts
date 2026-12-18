/**
 * Split a survey response saved in sessionStorage back into the parts a
 * survey form is seeded with: the numeric answers, the free-text bothersome
 * area and the comment. Used to refill a form when the user returns to it
 * (e.g. "Edit answers" on a results page).
 */
export interface SavedParts {
  answers: Record<string, number>;
  area?: string;
  comments?: string;
}

export function splitSavedResponse(saved: Record<string, number | string> | null): SavedParts | null {
  if (!saved) return null;
  const answers: Record<string, number> = {};
  let area: string | undefined;
  let comments: string | undefined;
  for (const [key, value] of Object.entries(saved)) {
    if (key === 'bothersome_area' && typeof value === 'string') area = value;
    else if (key === 'other_comments' && typeof value === 'string') comments = value;
    else if (typeof value === 'number') answers[key] = value;
  }
  return { answers, area, comments };
}
