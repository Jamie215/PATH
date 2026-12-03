/**
 * TIDS (Traumatic Injuries Distress Scale) survey questions, English version,
 * worded as in the user's guide (Walton, V12132022). Item order matters: the
 * subscales in ./scoring.ts are defined by item number (1–12).
 */
import type { Symptom } from './scoring';
import type { ScreenerQuestion } from '../screening';

export const QUESTIONS: readonly ScreenerQuestion<Symptom>[] = [
  { symptom: 'concentration', symptomLabel: 'Difficulty maintaining your concentration' },
  { symptom: 'thinkingOfPain', symptomLabel: 'Difficulty thinking about anything other than the pain' },
  { symptom: 'overwhelmed', symptomLabel: 'A feeling of being overwhelmed by pain or other symptoms' },
  {
    symptom: 'flashbacks',
    symptomLabel: 'Flashbacks of the time you were injured, that come while you’re awake and feel very real',
  },
  {
    symptom: 'woundUp',
    symptomLabel:
      'Feeling ‘wound up’, agitated or scared when in a place that reminds you of the time you were injured',
  },
  { symptom: 'painFrustration', symptomLabel: 'Frustration at your inability to control your pain' },
  { symptom: 'motivation', symptomLabel: 'Loss of motivation to get up and start a new day' },
  { symptom: 'allDayPain', symptomLabel: 'Pain that lasts an entire day without easing' },
  { symptom: 'appearance', symptomLabel: 'Loss of interest in your appearance' },
  { symptom: 'enjoyment', symptomLabel: 'Difficulty doing the things that you would normally enjoy' },
  {
    symptom: 'numb',
    symptomLabel: 'Feeling ‘numb’ or disconnected, as if you are watching the world through a window',
  },
  { symptom: 'anger', symptomLabel: 'Anger directed at others' },
] as const;

/** 0 Never · 1 Occasionally · 2 Often (0–2 per item → 0–24 total). */
export const EXPERIENCE_OPTIONS = [
  { value: 0, label: 'Never' },
  { value: 1, label: 'Occasionally' },
  { value: 2, label: 'Often' },
] as const;

export const INTRO =
  'Rate the extent to which you have been bothered by the following symptoms since your injury.';
