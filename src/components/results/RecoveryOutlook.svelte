<script lang="ts">
  /**
   * Recovery outlook headline: the total on a bar split into the screener's
   * risk zones, with a pin at the score, then the band's conclusion and the
   * published recovery figures in "X of 100" form. Bands, labels and figures
   * all come from the screener's `outlook` (TIDS: tids/scoring.ts).
   */
  import type { ScreenerOutlook } from '../../assessments/screening';
  import { bandFor } from '../../assessments/outlook';

  interface Props {
    outlook: ScreenerOutlook;
    total: number;
    maxScore: number;
  }

  let { outlook, total, maxScore }: Props = $props();

  const band = $derived(bandFor(outlook, total));
  /** Each score is one equal-width slot, so zone widths match their ranges. */
  const slots = $derived(maxScore + 1);
  const pinPct = $derived(((Math.min(maxScore, Math.max(0, total)) + 0.5) / slots) * 100);
  const summary = $derived(
    `Score ${total} of ${maxScore}, in the ${band.zone.toLowerCase()} zone ` +
      `(${band.min} to ${band.max}): ${band.label}.`,
  );
</script>

<div class="outlook">
  <figure class="scale" aria-label={summary}>
    <div class="scale__pin-row" aria-hidden="true">
      <span class="scale__pin" style:left="{pinPct}%">
        <span class="scale__pin-label">{total}</span>
        <span class="scale__pin-arrow"></span>
      </span>
    </div>
    <div class="scale__bar" aria-hidden="true">
      {#each outlook.bands as b (b.key)}
        <div
          class="zone zone--{b.tone}"
          class:zone--active={b.key === band.key}
          style:flex-grow={b.max - b.min + 1}
        >
          <span class="zone__name">{b.zone}</span>
        </div>
      {/each}
    </div>
    <div class="scale__ticks" aria-hidden="true">
      {#each outlook.bands as b (b.key)}
        <div class="scale__tick" style:flex-grow={b.max - b.min + 1}>
          <span>{b.min === b.max ? b.min : `${b.min}–${b.max}`}</span>
        </div>
      {/each}
    </div>
  </figure>

  <div class="verdict verdict--{band.tone}">
    <p class="verdict__label">{band.label}</p>
    <ul class="verdict__odds">
      {#each band.odds as line (line)}
        <li>{line}</li>
      {/each}
    </ul>
  </div>
  <p class="outlook__source">{outlook.source}</p>
</div>

<style>
  .outlook {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .scale {
    margin: 0;
  }

  .scale__pin-row {
    position: relative;
    height: 2.25rem;
  }

  .scale__pin {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .scale__pin-label {
    font-weight: 700;
    font-size: 1.1rem;
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
  }

  .scale__pin-arrow {
    width: 0;
    height: 0;
    border-left: 7px solid transparent;
    border-right: 7px solid transparent;
    border-top: 9px solid var(--color-text);
  }

  .scale__bar {
    display: flex;
    gap: 2px;
    height: 2.25rem;
    border-radius: var(--radius-md);
    overflow: hidden;
  }

  .zone {
    flex-basis: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    padding: 0 var(--space-1);
    opacity: 0.45;
  }

  .zone--active {
    opacity: 1;
  }

  .zone--normal {
    background: var(--color-primary-tint-soft);
    color: var(--color-primary);
  }
  .zone--moderate {
    background: var(--color-amber-200);
    color: var(--color-amber-900);
  }
  .zone--severe {
    background: var(--color-amber-500);
    color: var(--color-amber-900);
  }

  .zone__name {
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .scale__ticks {
    display: flex;
    gap: 2px;
    margin-top: var(--space-1);
  }

  .scale__tick {
    flex-basis: 0;
    min-width: 0;
    text-align: center;
    font-size: 0.8rem;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .verdict {
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-left-width: 4px;
    border-radius: var(--radius-md);
    background: var(--color-bg-alt);
  }

  .verdict--normal {
    border-left-color: var(--color-primary);
  }
  .verdict--moderate {
    border-left-color: var(--color-amber-400);
    background: var(--color-amber-50);
  }
  .verdict--severe {
    border-left-color: var(--color-amber-700);
    background: var(--color-amber-50);
  }

  .verdict__label {
    margin: 0 0 var(--space-2) 0;
    font-weight: 600;
    color: var(--color-text);
  }

  .verdict__odds {
    margin: 0;
    padding-left: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    color: var(--color-text);
  }

  .outlook__source {
    margin: 0;
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }

  @media (max-width: 480px) {
    .zone__name {
      font-size: 0.7rem;
    }
  }
</style>
