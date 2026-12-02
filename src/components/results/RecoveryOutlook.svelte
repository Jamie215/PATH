<script lang="ts">
  /**
   * Recovery outlook headline: the total on a bar split into the screener's
   * zones (lower score = better outlook, shown by a caption above the bar),
   * with a pin at the score and each zone's name and range beneath it. Then
   * the band's conclusion and its short published figure. Bands, labels and
   * figures all come from the screener's `outlook` (TIDS: tids/scoring.ts).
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
    <div class="scale__direction" aria-hidden="true">
      <span>← Lower score: better outlook</span>
      <span>Higher score: poorer outlook →</span>
    </div>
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
        ></div>
      {/each}
    </div>
    <div class="scale__ticks" aria-hidden="true">
      {#each outlook.bands as b (b.key)}
        <div class="scale__tick" class:scale__tick--active={b.key === band.key} style:flex-grow={b.max - b.min + 1}>
          <span class="scale__zone">{b.zone}</span>
          <span>{b.min === b.max ? b.min : `${b.min}–${b.max}`}</span>
        </div>
      {/each}
    </div>
  </figure>

  <div class="verdict verdict--{band.tone}">
    <p class="verdict__label">{band.label}</p>
    {#each band.odds as line (line)}
      <p class="verdict__odds">{line}</p>
    {/each}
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

  .scale__direction {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    font-size: 0.8rem;
    color: var(--color-text-muted);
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
    min-width: 0;
    opacity: 0.45;
  }

  .zone--active {
    opacity: 1;
  }

  .zone--normal {
    background: var(--color-primary-tint);
  }
  .zone--moderate {
    background: var(--color-amber-200);
  }
  .zone--severe {
    background: var(--color-amber-500);
  }

  .scale__ticks {
    display: flex;
    gap: 2px;
    margin-top: var(--space-1);
  }

  .scale__tick {
    flex-basis: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    font-size: 0.8rem;
    line-height: 1.3;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .scale__zone {
    font-weight: 600;
  }

  .scale__tick--active .scale__zone {
    color: var(--color-text);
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
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
  }

  .outlook__source {
    margin: 0;
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }

  @media (max-width: 480px) {
    .scale__direction,
    .scale__tick {
      font-size: 0.7rem;
    }
  }
</style>
