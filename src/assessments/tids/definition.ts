/**
 * TIDS (Injury Distress) — everything the app needs to run it, including the
 * recovery outlook (risk bands and subscales) its results show.
 * See `ScreenerDefinition` in ../screening.ts.
 */
import {
  SCREENING_DISCLAIMER,
  type ScreenerDefinition,
  type ScreenerOutlook,
} from '../screening';
import { QUESTIONS, EXPERIENCE_OPTIONS, INTRO } from './questions';
import {
  BAND_LABELS,
  BANDS,
  MAX_SCORE,
  SCORING,
  SUBSCALES,
  SUBSCALES_CHECKED,
  score,
  tone,
  type TIDSResponse,
} from './scoring';
import { TIDS_OMR_TEMPLATE } from './omr-template';

/**
 * Built entirely from scoring.ts (ranges, labels, colour tone and which bands
 * check the subscales), so no clinical rule is restated here; only the zone
 * names and the reference are display text.
 */
export const TIDS_OUTLOOK: ScreenerOutlook = {
  heading: 'Recovery outlook',
  bands: [
    {
      key: 'low',
      min: 0,
      max: BANDS.lowMax,
      zone: 'Recovery predicted',
      label: BAND_LABELS.low,
      tone: tone(0),
      checksSubscales: SUBSCALES_CHECKED.low,
    },
    {
      key: 'moderate',
      min: BANDS.lowMax + 1,
      max: BANDS.highMin - 1,
      zone: 'Moderate or unknown risk',
      label: BAND_LABELS.moderate,
      tone: tone(BANDS.lowMax + 1),
      checksSubscales: SUBSCALES_CHECKED.moderate,
    },
    {
      key: 'high',
      min: BANDS.highMin,
      max: MAX_SCORE,
      zone: 'Minimal or no recovery predicted',
      label: BAND_LABELS.high,
      tone: tone(BANDS.highMin),
      checksSubscales: SUBSCALES_CHECKED.high,
    },
  ],
  subscales: SUBSCALES.map(({ key, label, max, cutoff, focus }) => ({ key, label, max, cutoff, focus })),
  // The cut-score paper the bands come from (the user's guide's citation,
  // shortened) and the licence credit CC BY-NC-SA requires.
  reference: {
    text: 'Walton DM, et al. PLoS One. 2021;16(3):e0248745.',
    doi: '10.1371/journal.pone.0248745',
    licence: 'TIDS © David M. Walton, CC BY-NC-SA 4.0.',
  },
};

export const TIDS: ScreenerDefinition = {
  slug: 'tids',
  questions: QUESTIONS,
  options: EXPERIENCE_OPTIONS,
  intro: INTRO,
  scoring: SCORING,
  score: (r) => score(r as unknown as TIDSResponse),
  omrTemplate: TIDS_OMR_TEMPLATE,
  outlook: TIDS_OUTLOOK,
  report: {
    heading: 'TIDS',
    subtitle: 'Traumatic Injuries Distress Scale — results report',
    note:
      `TIDS total score bands: 0–${BANDS.lowMax} recovery predicted, ` +
      `${BANDS.lowMax + 1}–${BANDS.highMin - 1} moderate or unknown risk, ` +
      `${BANDS.highMin}–${MAX_SCORE} minimal or no recovery predicted over 6 to 12 months. ` +
      'Intended for use 2 days to 4 weeks after a musculoskeletal injury. ' +
      SCREENING_DISCLAIMER,
    filenamePrefix: 'Injury_Distress_Results',
  },
};
