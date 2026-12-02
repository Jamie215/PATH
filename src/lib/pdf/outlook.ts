/**
 * PDF drawing for a screener's recovery outlook (TIDS): the zoned score bar
 * with a pin at the total and the published figures, then the decision
 * pathway with the patient's route highlighted. Mirrors the on-screen
 * RecoveryOutlook and RecoveryPathway components; what is highlighted comes
 * from the shared `resolveOutlook`, so screen and PDF always agree.
 *
 * Shared by the TIDS report (pdf/screening.ts) and the Pain Classification
 * report (pdf/pain-classification.ts).
 */
import type { OutlookBand, ScreenerOutlook, Tone } from '../../assessments/screening';
import { resolveOutlook } from '../../assessments/outlook';
import {
  drawSectionHeading,
  drawText,
  ensureSpace,
  moveDown,
  wrapText,
  COLOR_AMBER_400,
  COLOR_AMBER_500,
  COLOR_AMBER_BG,
  COLOR_AMBER_BORDER,
  COLOR_AMBER_PILL_BG,
  COLOR_BORDER,
  COLOR_MUTED,
  COLOR_PRIMARY,
  COLOR_PRIMARY_TINT,
  COLOR_TEXT,
  COLOR_TINT,
  CONTENT_W,
  MARGIN_X,
  type Ctx,
  type Rgb,
} from './report-kit';

/** Opacity for the parts of the bar and pathway the patient's route skips. */
const FADED = 0.4;

function zoneFill(tone: Tone): Rgb {
  if (tone === 'severe') return COLOR_AMBER_500;
  if (tone === 'moderate' || tone === 'mild') return COLOR_AMBER_PILL_BG;
  return COLOR_PRIMARY_TINT;
}

function activeBorder(tone: Tone): Rgb {
  if (tone === 'severe') return COLOR_AMBER_BORDER;
  if (tone === 'moderate' || tone === 'mild') return COLOR_AMBER_400;
  return COLOR_PRIMARY;
}

/** Draw `text` centred on `cx` at baseline `y`. */
function centred(ctx: Ctx, text: string, cx: number, y: number, size: number, bold: boolean, color: Rgb, opacity = 1): void {
  const font = bold ? ctx.fontBold : ctx.font;
  const w = font.widthOfTextAtSize(text, size);
  ctx.page.drawText(text, { x: cx - w / 2, y, size, font, color, opacity });
}

export function drawOutlook(
  ctx: Ctx,
  opts: {
    outlook: ScreenerOutlook;
    total: number;
    maxScore: number;
    subscores: Record<string, number> | null;
    heading?: string;
  },
): void {
  const { outlook, total, maxScore, subscores } = opts;
  const state = resolveOutlook(outlook, total, subscores);

  drawSectionHeading(ctx, opts.heading ?? outlook.heading);
  drawBar(ctx, outlook.bands, state.band, total, maxScore);
  drawVerdict(ctx, state.band);

  for (const line of wrapText(outlook.source, CONTENT_W, ctx.font, 8.5)) {
    ensureSpace(ctx, 12);
    drawText(ctx, line, { size: 8.5, color: COLOR_MUTED });
    moveDown(ctx, 12);
  }
  moveDown(ctx, 10);

  if (subscores) drawPathway(ctx, outlook, state, total, maxScore);
}

/**
 * The zoned 0–max bar: a direction caption above it (lower = better), a pin
 * at the total, and each zone's name and range beneath it.
 */
function drawBar(ctx: Ctx, bands: readonly OutlookBand[], active: OutlookBand, total: number, maxScore: number): void {
  const barH = 18;
  ensureSpace(ctx, barH + 90);
  const slotW = CONTENT_W / (maxScore + 1);
  const pinX = MARGIN_X + (Math.min(maxScore, Math.max(0, total)) + 0.5) * slotW;

  // Direction caption: which end of the scale is the better outlook.
  // (Standard PDF fonts have no arrow glyphs, so the arrows are drawn.)
  moveDown(ctx, 4);
  ctx.page.drawSvgPath('M 0 0 L 5 -3 L 5 3 Z', { x: MARGIN_X, y: ctx.y + 3, color: COLOR_MUTED });
  drawText(ctx, 'Lower score: better outlook', { x: MARGIN_X + 8, size: 8.5, color: COLOR_MUTED });
  const right = MARGIN_X + CONTENT_W;
  const rightText = 'Higher score: poorer outlook';
  const rw = ctx.font.widthOfTextAtSize(rightText, 8.5);
  drawText(ctx, rightText, { x: right - 8 - rw, size: 8.5, color: COLOR_MUTED });
  ctx.page.drawSvgPath('M 0 0 L -5 -3 L -5 3 Z', { x: right, y: ctx.y + 3, color: COLOR_MUTED });

  // Score label above the pin.
  moveDown(ctx, 18);
  centred(ctx, String(total), pinX, ctx.y, 12, true, COLOR_TEXT);
  moveDown(ctx, 12);

  const barTop = ctx.y;
  for (const b of bands) {
    const x = MARGIN_X + b.min * slotW;
    const w = (b.max - b.min + 1) * slotW;
    const on = b.key === active.key;
    ctx.page.drawRectangle({
      x: x + 1,
      y: barTop - barH,
      width: w - 2,
      height: barH,
      color: zoneFill(b.tone),
      opacity: on ? 1 : FADED,
    });
    // Zone name, then its range, under the zone.
    centred(ctx, b.zone, x + w / 2, barTop - barH - 12, 8.5, true, on ? COLOR_TEXT : COLOR_MUTED);
    const range = b.min === b.max ? String(b.min) : `${b.min}–${b.max}`;
    centred(ctx, range, x + w / 2, barTop - barH - 23, 8.5, false, COLOR_MUTED);
  }

  // Pin: a downward triangle just above the bar.
  ctx.page.drawSvgPath('M -5 0 L 5 0 L 0 7 Z', { x: pinX, y: barTop + 8, color: COLOR_TEXT });

  moveDown(ctx, barH + 38);
}

/** Tinted box: the band's conclusion and its short published figure. */
function drawVerdict(ctx: Ctx, band: OutlookBand): void {
  const size = 12;
  const lines = band.odds.flatMap((o) => wrapText(o, CONTENT_W - 32, ctx.fontBold, size));
  const boxH = 26 + lines.length * 16 + 6;
  ensureSpace(ctx, boxH + 10);
  const top = ctx.y;
  const isNormal = band.tone === 'normal';
  ctx.page.drawRectangle({
    x: MARGIN_X,
    y: top - boxH,
    width: CONTENT_W,
    height: boxH,
    color: isNormal ? COLOR_TINT : COLOR_AMBER_BG,
    borderColor: COLOR_BORDER,
    borderWidth: 0.5,
  });
  ctx.page.drawRectangle({ x: MARGIN_X, y: top - boxH, width: 4, height: boxH, color: activeBorder(band.tone) });

  moveDown(ctx, 17);
  drawText(ctx, band.label, { x: MARGIN_X + 16, size: 11, bold: true });
  moveDown(ctx, 16);
  for (const line of lines) {
    drawText(ctx, line, { x: MARGIN_X + 16, size, bold: true });
    moveDown(ctx, 16);
  }
  ctx.y = top - boxH - 16;
}

function drawStepLabel(ctx: Ctx, label: string, y: number): void {
  ctx.page.drawText(label.toUpperCase(), { x: MARGIN_X, y, size: 8, font: ctx.fontBold, color: COLOR_MUTED });
}

/** Height of a branching connector between two pathway rows. */
const BRANCH_H = 30;

/**
 * Branching connector, like the guide's tree: down from `fromX`, across to
 * the targets, and down into each target with an arrowhead. The step label
 * sits at the left of it. Leaves `ctx.y` at the top of the next row.
 */
function drawBranch(ctx: Ctx, fromX: number, toXs: number[], label: string): void {
  const top = ctx.y;
  const mid = top - BRANCH_H / 2;
  const bottom = top - BRANCH_H;
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    ctx.page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 1.5, color: COLOR_PRIMARY });

  line(fromX, top, fromX, mid);
  const lo = Math.min(fromX, ...toXs);
  const hi = Math.max(fromX, ...toXs);
  if (hi - lo > 0.5) line(lo, mid, hi, mid);
  for (const x of toXs) {
    line(x, mid, x, bottom + 6);
    ctx.page.drawSvgPath('M -4 0 L 4 0 L 0 6 Z', { x, y: bottom + 6, color: COLOR_PRIMARY });
  }
  drawStepLabel(ctx, label, mid - 3);
  ctx.y = bottom - 1;
}

/** One box of the pathway, with a border that marks it as on the route. */
function drawBox(ctx: Ctx, x: number, top: number, w: number, h: number, on: boolean, tone: Tone): void {
  ctx.page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    color: on ? (tone === 'normal' ? COLOR_TINT : COLOR_AMBER_BG) : undefined,
    borderColor: on ? activeBorder(tone) : COLOR_BORDER,
    borderWidth: on ? 1.5 : 0.75,
  });
}

function drawPathway(
  ctx: Ctx,
  outlook: ScreenerOutlook,
  state: ReturnType<typeof resolveOutlook>,
  total: number,
  maxScore: number,
): void {
  const gap = 10;
  const colW = (CONTENT_W - 2 * gap) / 3;
  const pad = 8;

  const inner = colW - 2 * pad;
  const bandLines = outlook.bands.map((b) => wrapText(b.label, inner, ctx.fontBold, 9));
  const bandH = 22 + Math.max(...bandLines.map((l) => l.length)) * 11 + 4;
  const note: string[] = state.band.checksSubscales
    ? []
    : wrapText(
        `Not needed at this score: the pathway stops at "${state.band.label}". ` +
          'Subscale scores are shown faded for reference.',
        CONTENT_W,
        ctx.font,
        9,
      );
  const subs = state.subscales.map((s) => ({
    s,
    title: wrapText(s.spec.label, inner - 40, ctx.fontBold, 9),
    focus: s.flagged ? wrapText(s.spec.focus, inner, ctx.fontBold, 8.5) : [],
  }));
  const titleLines = Math.max(...subs.map((x) => x.title.length));
  const focusLines = Math.max(1, ...subs.map((x) => x.focus.length));
  const subH = 14 + titleLines * 11 + 16 + 12 + focusLines * 11 + 6;

  const colCentre = (i: number) => MARGIN_X + i * (colW + gap) + colW / 2;
  const bandIndex = outlook.bands.findIndex((b) => b.key === state.band.key);
  const flagged = state.subscales.flatMap((s, i) => (s.flagged ? [i] : []));
  if (state.band.checksSubscales && !flagged.length) note.push('No subscale is at or above its cutoff.');
  const rootH = 24;

  // Keep the whole pathway on one page: heading, root, two rows, connectors.
  ensureSpace(
    ctx,
    18 + rootH + BRANCH_H + bandH + (flagged.length ? BRANCH_H : 22 + note.length * 12) + subH + 10,
  );
  drawText(ctx, 'Decision pathway', { size: 11, bold: true });
  moveDown(ctx, 12);

  // Root: the total, centred over the middle column like the guide's tree.
  const rootTop = ctx.y;
  const rootW = 90;
  const centreX = MARGIN_X + CONTENT_W / 2;
  drawBox(ctx, centreX - rootW / 2, rootTop, rootW, rootH, true, 'normal');
  centred(ctx, `${total} / ${maxScore}`, centreX, rootTop - 16, 11, true, COLOR_TEXT);
  drawStepLabel(ctx, 'Total score', rootTop - 15);
  ctx.y = rootTop - rootH;

  // Row 1: risk band, reached from the total.
  drawBranch(ctx, centreX, [colCentre(bandIndex)], 'Risk band');
  const bandTop = ctx.y;
  outlook.bands.forEach((b, i) => {
    const on = b.key === state.band.key;
    const x = MARGIN_X + i * (colW + gap);
    drawBox(ctx, x, bandTop, colW, bandH, on, b.tone);
    const opacity = on ? 1 : FADED + 0.15;
    ctx.page.drawText(`${b.min}–${b.max}`, { x: x + pad, y: bandTop - 14, size: 8.5, font: ctx.font, color: COLOR_MUTED, opacity });
    bandLines[i].forEach((line, k) => {
      ctx.page.drawText(line, { x: x + pad, y: bandTop - 27 - k * 11, size: 9, font: ctx.fontBold, color: COLOR_TEXT, opacity });
    });
  });
  ctx.y = bandTop - bandH;

  // Row 2: subscales. The route branches from the band to each flagged one;
  // with none flagged (or in the low band) it stops, and a note says why.
  if (flagged.length) {
    drawBranch(ctx, colCentre(bandIndex), flagged.map(colCentre), 'Subscales');
  } else {
    moveDown(ctx, 18);
    drawStepLabel(ctx, 'Subscales', ctx.y);
    moveDown(ctx, 14);
    for (const line of note) {
      drawText(ctx, line, { size: 9, color: COLOR_MUTED });
      moveDown(ctx, 12);
    }
    moveDown(ctx, 2);
  }
  const subTop = ctx.y;

  subs.forEach(({ s, title, focus }, i) => {
    const x = MARGIN_X + i * (colW + gap);
    drawBox(ctx, x, subTop, colW, subH, s.flagged, 'normal');
    const opacity = s.active ? 1 : FADED + 0.15;
    let y = subTop - 14;
    title.forEach((line, k) => {
      ctx.page.drawText(line, { x: x + pad, y: y - k * 11, size: 9, font: ctx.fontBold, color: COLOR_TEXT, opacity });
    });
    const scoreText = `${s.score} / ${s.spec.max}`;
    const sw = ctx.fontBold.widthOfTextAtSize(scoreText, 9);
    ctx.page.drawText(scoreText, { x: x + colW - pad - sw, y, size: 9, font: ctx.fontBold, color: COLOR_TEXT, opacity });
    y -= titleLines * 11 + 4;

    // Mini bar: score fill with a tick at the cutoff.
    const trackY = y - 6;
    const frac = (v: number) => Math.min(1, Math.max(0, v / s.spec.max));
    ctx.page.drawRectangle({ x: x + pad, y: trackY, width: inner, height: 5, color: COLOR_BORDER, opacity });
    ctx.page.drawRectangle({
      x: x + pad,
      y: trackY,
      width: inner * frac(s.score),
      height: 5,
      color: s.flagged ? COLOR_PRIMARY : COLOR_PRIMARY_TINT,
      opacity,
    });
    const cutX = x + pad + inner * frac(s.spec.cutoff);
    ctx.page.drawLine({ start: { x: cutX, y: trackY - 3 }, end: { x: cutX, y: trackY + 8 }, thickness: 1.2, color: COLOR_TEXT, opacity });
    y = trackY - 14;

    ctx.page.drawText(`Flag at ${s.spec.cutoff} or more`, { x: x + pad, y, size: 8, font: ctx.font, color: COLOR_MUTED, opacity });
    y -= 13;
    if (s.flagged) {
      focus.forEach((line, k) => {
        ctx.page.drawText(line, { x: x + pad, y: y - k * 11, size: 8.5, font: ctx.fontBold, color: COLOR_PRIMARY });
      });
    } else if (s.active) {
      ctx.page.drawText('Below cutoff', { x: x + pad, y, size: 8.5, font: ctx.font, color: COLOR_MUTED });
    }
  });

  ctx.y = subTop - subH - 26;
}
