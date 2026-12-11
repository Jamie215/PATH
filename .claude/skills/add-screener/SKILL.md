---
name: add-screener
description: Add a new single-total questionnaire (screener) to PATH, such as a new pain, mood or symptom scale, with its survey page, results page, PDF report and printable answer sheet. Use when asked to add, port or scaffold a new assessment or screener.
---

# Add a screener

A *screener* is a questionnaire with one rating per item and one total score
(like PHQ-4). The full description is in README.md, "Adding a screener". This
skill is the checklist. Use `phq4/` as the simplest example to copy, and
`tids/` if the tool has prognostic bands or subscales.

## Before you start

Ask for anything you don't have. Never invent clinical content:
- the exact item wording and rating scale, from the validated source
- the scoring rule, maximum score and cutoffs, with a citation
- the slug (short lowercase name, used in the URL)

If a cutoff is uncertain, add it with a `TODO(PI)` comment and list it in
README "Open items for the project owner". Don't guess.

## Steps (slug `newtool`)

1. `src/assessments/newtool/questions.ts`: items and rating scale.
2. `src/assessments/newtool/scoring.ts`: maximum score, cutoffs, bands and
   `score()`. **This is the only place these numbers may live.** Views, PDFs
   and the composite import them from here.
3. `src/assessments/newtool/omr-template.ts`: the printable answer sheet.
   Copy a sibling's and adjust the layout.
4. `src/assessments/newtool/definition.ts`: ties the three together, with the
   survey intro and the PDF report text (plain language for clinicians).
5. Add it to `SCREENERS` in `src/assessments/screeners.ts`.
6. Give it a name, description and icon in `src/assessments/registry.ts`.
   If the icon is new, add it to `scripts/icons.json` and run
   `node scripts/fetch-icons.mjs` (a test fails until you do).
7. Only if asked: feed it into Pain Classification
   (`pain-classification/config.ts`, `ACUTE_CHILDREN`). The model would also
   need new coefficients, which must come from the PI.
8. Add unit tests for `score()`: lowest score, highest score, and each cutoff
   boundary (just below, exactly on, just above).

## Rules to keep

- Patient data stays in the browser (`sessionStorage`, `path:` prefix). No new
  network calls.
- Colours come from CSS variables in `src/styles/global.css`.
- Update README if the list of tools changes.

## Done when

```bash
npm run check && npm test && npm run build
npm run test:e2e
```

All pass. Report each command's result. Open `/newtool/` in `npm run dev` if
you can, and say if you couldn't.
