/**
 * TIDS (Injury Distress) — everything the app needs to run it, including the
 * recovery outlook (risk bands and subscales) its results show.
 * See `ScreenerDefinition` in ../screening.ts.
 */
import {
  SCREENING_DISCLAIMER,
  type ScreenerDefinition,
  type ScreenerOutlook,
  type ScreenerReferences,
} from '../screening';
import { QUESTIONS, EXPERIENCE_OPTIONS, INTRO } from './questions';
import {
  BAND_LABELS,
  BANDS,
  MAX_SCORE,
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
      zone: 'Recovery likely',
      label: BAND_LABELS.low,
      tone: 'normal',
      checksSubscales: false,
    },
    {
      key: 'moderate',
      min: BANDS.lowMax + 1,
      max: BANDS.highMin - 1,
      zone: 'Uncertain',
      label: BAND_LABELS.moderate,
      tone: 'moderate',
      checksSubscales: true,
    },
    {
      key: 'high',
      min: BANDS.highMin,
      max: MAX_SCORE,
      zone: 'Recovery unlikely',
      label: BAND_LABELS.high,
      tone: 'severe',
      checksSubscales: true,
    },
  ],
  subscales: SUBSCALES.map(({ key, label, max, cutoff, focus }) => ({ key, label, max, cutoff, focus })),
};

/**
 * The two papers the user's guide ("How should it be cited?") asks to be
 * cited, worded as the guide gives them, and its licence. The DOI is the one
 * the guide links to.
 */
export const TIDS_REFERENCES: ScreenerReferences = {
  citations: [
    {
      text:
        'Walton DM, Krebs D, Moulden D, Wade P, Levesque L, Elliott J, MacDermid JC. ' +
        'The Traumatic Injuries Distress Scale: a new tool that quantifies distress and has ' +
        'predictive validity with patient-reported outcomes. ' +
        'Journal of Orthopedic and Sports Physical Therapy. 2016;46(10):920-928.',
    },
    {
      text:
        'Walton DM, Elliott JM, Lee J, Fakhereddin M, Seo W. Identification of clinically-useful ' +
        'cut scores of the Traumatic Injuries Distress Scale (TIDS) for predicting rate of recovery ' +
        'following musculoskeletal trauma. PLoS One. 2021;16(3):e0248745.',
      doi: '10.1371/journal.pone.0248745',
    },
  ],
  licence:
    'TIDS © David M. Walton, December 2022. Used under the Creative Commons ' +
    'Attribution-NonCommercial-ShareAlike 4.0 International licence (CC BY-NC-SA 4.0).',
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
  references: TIDS_REFERENCES,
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
