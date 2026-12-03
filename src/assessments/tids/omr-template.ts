/**
 * TIDS optical-mark answer-sheet template. Twelve items, each a 0–2 scale
 * (Never / Occasionally / Often). The short word labels sit directly under
 * each bubble, so no decode legend is needed. Twelve rows is the longest
 * single-group sheet, so rows are tighter than on the four- and six-item
 * forms to keep the comment box on page one.
 */
import { QUESTIONS, EXPERIENCE_OPTIONS, INTRO } from './questions';
import { buildSingleGroupTemplate } from '../omr/single-group-template';
import { assessmentBySlug } from '../registry';

export const TIDS_OMR_TEMPLATE = buildSingleGroupTemplate({
  id: 'tids-v1',
  title: assessmentBySlug('tids').title,
  subtitle: 'Scannable Form',
  instructions: [
    'For each item, fill in ONE bubble for how often it has bothered you since your injury.',
    'To change an answer, cross out the wrong bubble with an X and fill the correct one.',
  ],
  sectionTitle: INTRO,
  groupLabel: '',
  optionHeaders: EXPERIENCE_OPTIONS.map((o) => o.label),
  optionValues: EXPERIENCE_OPTIONS.map((o) => o.value),
  legend: [],
  items: QUESTIONS.map((q) => ({ key: `${q.symptom}_exp`, label: q.symptomLabel, description: q.description })),
  // Narrow answer columns leave the widest statement column, so most items fit
  // on one line and the longest wrap to two.
  colSpacing: 58,
  firstRowY: 335,
  rowSpacing: 28,
  // Comment box region (pt, top-left) to crop from a scan for handwriting
  // recognition — tracks where the generator draws the box below the grid.
  scanTextFields: [
    { key: 'other_comments', label: 'Comments', kind: 'box', rect: { x: 54, y: 680, width: 504, height: 44 } },
  ],
});
