/**
 * TIDS (Injury Distress) — everything the app needs to run it, including the
 * recovery outlook (risk bands, published odds, subscales) its results show.
 * See `ScreenerDefinition` in ../screening.ts.
 */
import { SCREENING_DISCLAIMER, type ScreenerDefinition, type ScreenerOutlook } from '../screening';
import { QUESTIONS, EXPERIENCE_OPTIONS, INTRO } from './questions';
import {
  BAND_LABELS,
  BANDS,
  MAX_SCORE,
  RECOVERY_ODDS,
  SCORING,
  SUBSCALES,
  score,
  type TIDSResponse,
} from './scoring';
import { TIDS_OMR_TEMPLATE } from './omr-template';

/** Built entirely from scoring.ts, so no cutoff is restated here. */
export const TIDS_OUTLOOK: ScreenerOutlook = {
  heading: 'Recovery outlook',
  bands: [
    {
      key: 'low',
      min: 0,
      max: BANDS.lowMax,
      zone: 'Low',
      label: BAND_LABELS.low,
      tone: 'normal',
      odds: RECOVERY_ODDS.low,
      checksSubscales: false,
    },
    {
      key: 'moderate',
      min: BANDS.lowMax + 1,
      max: BANDS.highMin - 1,
      zone: 'Moderate',
      label: BAND_LABELS.moderate,
      tone: 'moderate',
      odds: RECOVERY_ODDS.moderate,
      checksSubscales: true,
    },
    {
      key: 'high',
      min: BANDS.highMin,
      max: MAX_SCORE,
      zone: 'High',
      label: BAND_LABELS.high,
      tone: 'severe',
      odds: RECOVERY_ODDS.high,
      checksSubscales: true,
    },
  ],
  subscales: SUBSCALES.map(({ key, label, max, cutoff, focus }) => ({ key, label, max, cutoff, focus })),
  source:
    'Figures are for groups of people with acute musculoskeletal injuries in the published study ' +
    '(Walton et al., PLoS One 2021), not a personal prediction.',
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
      'TIDS © David M. Walton, CC BY-NC-SA 4.0. ' +
      SCREENING_DISCLAIMER,
    filenamePrefix: 'Injury_Distress_Results',
  },
};
