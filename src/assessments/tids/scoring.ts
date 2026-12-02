/**
 * TIDS (Traumatic Injuries Distress Scale) scoring.
 *
 * Source: The Traumatic Injuries Distress Scale user's guide, D. M. Walton,
 * version V12132022 (CC BY-NC-SA 4.0). Cut scores and recovery figures:
 * Walton DM et al., PLoS One 2021;16(3):e0248745, Table 5.
 *
 * This file is the only place the TIDS cutoffs, subscales and published
 * recovery figures are written; the results views, PDFs and the Pain
 * Classification composite import them from here.
 */
import {
  commentsOf,
  sumItems,
  type ScreenerResult,
  type ScreenerScoring,
  type Tone,
} from '../screening';

// --- Constants ---------------------------------------------------------------

/** The 12 items in guide order (item 1 first). */
export const SYMPTOMS = [
  'concentration', // 1
  'thinkingOfPain', // 2
  'overwhelmed', // 3
  'flashbacks', // 4
  'woundUp', // 5
  'painFrustration', // 6
  'motivation', // 7
  'allDayPain', // 8
  'appearance', // 9
  'enjoyment', // 10
  'numb', // 11
  'anger', // 12
] as const;

export type Symptom = (typeof SYMPTOMS)[number];

/** Twelve items rated 0–2. */
export const MAX_SCORE = 24;

/**
 * Risk bands on the total, from the guide's decision tree: ≤3 low (recovery
 * predicted), 4–10 moderate or unknown, ≥11 high (minimal or no recovery).
 *
 * TODO(PI): the guide's text says the moderate band is "4 to 9" while its
 * decision tree says "4 to 10"; we follow the tree, so a total of 10 is
 * moderate. Confirm with the PI.
 */
export const BANDS = { lowMax: 3, highMin: 11 } as const;

export type Band = 'low' | 'moderate' | 'high';

export type SubscaleKey = 'pain' | 'affect' | 'intrusion';

export interface Subscale {
  key: SubscaleKey;
  label: string;
  /** The items summed, as guide item numbers (1-based). */
  items: readonly number[];
  max: number;
  /** A subscale at or above this is flagged (decision tree). */
  cutoff: number;
  /** The treatment priority the decision tree gives a flagged subscale. */
  focus: string;
}

export const SUBSCALES: readonly Subscale[] = [
  {
    key: 'pain',
    label: 'Uncontrolled Pain',
    items: [2, 3, 6, 8],
    max: 8,
    cutoff: 3,
    focus: 'Intervention focused on symptom control',
  },
  {
    key: 'affect',
    label: 'Negative Affect',
    items: [1, 7, 9, 10, 11, 12],
    max: 12,
    cutoff: 3,
    focus: 'Intervention focused on management of negative mood',
  },
  {
    key: 'intrusion',
    label: 'Intrusion / Hyperarousal',
    items: [4, 5],
    max: 4,
    cutoff: 1,
    focus: 'Intervention focused on anxiety / post-traumatic stress symptom management',
  },
] as const;

/** What the decision tree concludes for each band. */
export const BAND_LABELS: Record<Band, string> = {
  low: 'Recovery predicted',
  moderate: 'Moderate or unknown risk (more workup)',
  high: 'Minimal or no recovery predicted',
};

/**
 * Published recovery figures, shown under each zone of the outlook bar (kept
 * short to fit the narrow 0–3 zone). Each is a positive
 * predictive value (PPV: the share of people in that band who had that
 * outcome) from Walton et al., PLoS One 2021, Table 5, interference outcome:
 *   - ≤3:  "%Interference Recovery Predicted (Rapid or Delayed)", PPV 0.87
 *   - ≥11: "Minimal or No %Interference Recovery Predicted",      PPV 0.68
 * Figures exist only at the two cut scores; the moderate band has none.
 */
export const RECOVERY_ODDS: Record<Band, readonly string[]> = {
  low: ['87% recovered'],
  moderate: [],
  high: ['68% minimal or no recovery'],
};

/** Where `RECOVERY_ODDS` comes from, shown under the figure. */
export const RECOVERY_ODDS_SOURCE = 'Walton et al., PLoS One 2021, Table 5';

// --- Types -------------------------------------------------------------------

/** Ordinal rating per item: 0=Never, 1=Occasionally, 2=Often. */
export type Experience = 0 | 1 | 2;

export type TIDSResponse = {
  [K in `${Symptom}_exp`]: Experience;
} & {
  other_comments?: string;
};

export type Subscores = Record<SubscaleKey, number>;

export interface TIDSResult extends ScreenerResult {
  subscales: Subscores;
}

// --- Scoring -----------------------------------------------------------------

export function band(total: number): Band {
  if (total <= BANDS.lowMax) return 'low';
  if (total >= BANDS.highMin) return 'high';
  return 'moderate';
}

export function tone(total: number): Tone {
  const b = band(total);
  return b === 'high' ? 'severe' : b === 'moderate' ? 'moderate' : 'normal';
}

export const SCORING: ScreenerScoring = {
  maxScore: MAX_SCORE,
  tone,
  isElevated: (total) => total > BANDS.lowMax,
};

/** The subscales at or above their cutoff. */
export function flaggedSubscales(sub: Subscores): Subscale[] {
  return SUBSCALES.filter((s) => sub[s.key] >= s.cutoff);
}

/** The total is the sum of the three subscales (every item is in exactly one). */
export function fromSubscales(sub: Subscores): number {
  return sub.pain + sub.affect + sub.intrusion;
}

/** Score a TIDS survey response: the total and the three subscales. */
export function score(response: TIDSResponse): TIDSResult {
  const subscales = {} as Subscores;
  for (const s of SUBSCALES) {
    subscales[s.key] = sumItems(response, s.items.map((n) => SYMPTOMS[n - 1]));
  }
  const total_score = sumItems(response, SYMPTOMS);
  return {
    total_score,
    interpretation: BAND_LABELS[band(total_score)],
    comments: commentsOf(response),
    subscales,
  };
}
