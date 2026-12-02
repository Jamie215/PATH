<script lang="ts">
  /**
   * Recovery outlook headline: the total on a bar split into the screener's
   * zones, with a pin at the score and each zone's name and range beneath it
   * (the zone names, best to worst, show which way is better). Then
   * each zone's short published figure under its name and range, and the
   * source. (The band's conclusion is on the score card's pill and in the
   * pathway, so it is not repeated here.) Bands, labels and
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
      `(${band.min} to ${band.max}): ${band.label}.` +
      (band.odds.length ? ` In the study, ${band.odds.join('; ')}.` : ''),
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
        ></div>
      {/each}
    </div>
    <div class="scale__ticks" aria-hidden="true">
      {#each outlook.bands as b (b.key)}
        <div class="scale__tick" class:scale__tick--active={b.key === band.key} style:flex-grow={b.max - b.min + 1}>
          <span class="scale__zone">{b.zone}</span>
          <span>{b.min === b.max ? b.min : `${b.min}–${b.max}`}</span>
          {#each b.odds as line (line)}
            <span class="scale__odds">{line}</span>
          {/each}
        </div>
      {/each}
    </div>
  </figure>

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

  .scale__odds {
    margin-top: var(--space-1);
  }

  .scale__tick--active .scale__zone,
  .scale__tick--active .scale__odds {
    color: var(--color-text);
    font-weight: 600;
  }


  .outlook__source {
    margin: 0;
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }

  @media (max-width: 480px) {
    .scale__tick {
      font-size: 0.7rem;
    }
    /* The end zones can be narrower than their labels on a phone: anchor
       them to the bar's edges so the text runs inwards instead of off-screen. */
    .scale__tick:first-child {
      align-items: flex-start;
      text-align: left;
    }
    .scale__tick:last-child {
      align-items: flex-end;
      text-align: right;
    }
  }
</style>
