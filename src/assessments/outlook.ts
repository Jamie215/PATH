/**
 * Works out what a screener's recovery outlook shows for one result: the band
 * the total falls in, and for each subscale whether the decision pathway
 * reaches it and whether it is flagged. Shared by the on-screen views and the
 * PDF reports so they can never disagree. Pure logic, no clinical constants:
 * the bands and cutoffs come from the screener's `outlook` (built from its
 * scoring.ts).
 */
import type { OutlookBand, OutlookSubscale, ScreenerOutlook } from './screening';

export interface SubscaleState {
  spec: OutlookSubscale;
  score: number;
  /** The pathway checks subscales at this total (not in the low band). */
  active: boolean;
  /** Checked and at or above its cutoff: its focus applies. */
  flagged: boolean;
}

export interface OutlookState {
  band: OutlookBand;
  subscales: SubscaleState[];
}

/** The band containing `total`; out-of-range totals clamp to the end bands. */
export function bandFor(outlook: ScreenerOutlook, total: number): OutlookBand {
  const { bands } = outlook;
  return bands.find((b) => total >= b.min && total <= b.max) ?? (total < bands[0].min ? bands[0] : bands[bands.length - 1]);
}

export function resolveOutlook(
  outlook: ScreenerOutlook,
  total: number,
  subscores: Record<string, number> | null | undefined,
): OutlookState {
  const band = bandFor(outlook, total);
  const subscales = subscores
    ? outlook.subscales.map((spec): SubscaleState => {
        const score = subscores[spec.key] ?? 0;
        const active = band.checksSubscales;
        return { spec, score, active, flagged: active && score >= spec.cutoff };
      })
    : [];
  return { band, subscales };
}
