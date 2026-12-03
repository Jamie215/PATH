<script lang="ts">
  /**
   * The screener's decision pathway (TIDS user's guide decision tree) with the
   * patient's route highlighted: total score → risk band → subscales →
   * intervention focus. Bands and subscales the route does not reach are
   * faded but still shown, so the whole tree stays readable.
   *
   * On wider screens the connecting lines branch like the guide's tree: from
   * the total down to the patient's band, then from that band to each flagged
   * subscale. They assume the three-column rows the TIDS has. On phones the
   * rows stack into one column, so a plain line joins the steps instead.
   */
  import type { ScreenerOutlook } from '../../assessments/screening';
  import { resolveOutlook } from '../../assessments/outlook';

  interface Props {
    outlook: ScreenerOutlook;
    total: number;
    maxScore: number;
    subscores: Record<string, number>;
  }

  let { outlook, total, maxScore, subscores }: Props = $props();

  const state = $derived(resolveOutlook(outlook, total, subscores));
  const pct = (v: number, max: number): number => (Math.min(max, Math.max(0, v)) / max) * 100;

  // Centre of each of the three grid columns, measured from the left and from
  // the right edge (the rows use a `--space-3` gap between columns).
  const COL = '(100% - 2 * var(--space-3)) / 6';
  const FROM_LEFT = [`calc(${COL})`, '50%', `calc(100% - ${COL})`];
  const FROM_RIGHT = [`calc(100% - ${COL})`, '50%', `calc(${COL})`];

  interface Link {
    from: number;
    to: number[];
    lo: number;
    hi: number;
  }
  function link(from: number, to: number[]): Link {
    return { from, to, lo: Math.min(from, ...to), hi: Math.max(from, ...to) };
  }

  const bandIndex = $derived(outlook.bands.findIndex((b) => b.key === state.band.key));
  // The total sits above the middle column and leads to the patient's band.
  const toBand = $derived(link(1, [bandIndex]));
  const flaggedIdx = $derived(state.subscales.flatMap((s, i) => (s.flagged ? [i] : [])));
  // From the band to every flagged subscale; no branch when the route stops.
  const toSubs = $derived(flaggedIdx.length ? link(bandIndex, flaggedIdx) : null);
</script>

{#snippet connector(l: Link)}
  <div class="link" aria-hidden="true">
    <span class="link__v link__v--top" style:left={FROM_LEFT[l.from]}></span>
    {#if l.lo !== l.hi}
      <span class="link__h" style:left={FROM_LEFT[l.lo]} style:right={FROM_RIGHT[l.hi]}></span>
    {/if}
    {#each l.to as t (t)}
      <span class="link__v link__v--bottom" style:left={FROM_LEFT[t]}></span>
    {/each}
  </div>
{/snippet}

<ol class="path" aria-label="Decision pathway">
  <li class="path__step">
    <p class="path__step-label">Total score</p>
    <div class="node node--on node--root">
      <strong>{total}</strong> / {maxScore}
    </div>
  </li>

  <li class="path__step path__step--linked">
    {@render connector(toBand)}
    <p class="path__step-label">Risk band</p>
    <div class="path__row">
      {#each outlook.bands as b (b.key)}
        {@const on = b.key === state.band.key}
        <div class="node node--{b.tone}" class:node--on={on} class:node--off={!on}>
          <span class="node__range">{b.min}–{b.max}</span>
          <span class="node__title">{b.label}</span>
          {#if on}<span class="visually-hidden">(this patient)</span>{/if}
        </div>
      {/each}
    </div>
  </li>

  <li class="path__step" class:path__step--linked={!!toSubs}>
    {#if toSubs}{@render connector(toSubs)}{/if}
    <p class="path__step-label">Subscales</p>
    {#if !state.band.checksSubscales}
      <p class="path__note">
        Not needed at this score: the pathway stops at “{state.band.label}”. Subscale scores are
        shown faded for reference.
      </p>
    {:else if !toSubs}
      <p class="path__note">No subscale is at or above its cutoff.</p>
    {/if}
    <div class="path__row">
      {#each state.subscales as s (s.spec.key)}
        <div class="node sub" class:node--on={s.flagged} class:sub--flag={s.flagged} class:node--off={!s.active}>
          <div class="sub__head">
            <span class="node__title">{s.spec.label}</span>
            <span class="sub__score"><strong>{s.score}</strong> / {s.spec.max}</span>
          </div>
          <div class="sub__track" aria-hidden="true">
            <div class="sub__fill" style:width="{pct(s.score, s.spec.max)}%"></div>
            <div class="sub__cut" style:left="{pct(s.spec.cutoff, s.spec.max)}%"></div>
          </div>
          <span class="sub__rule">Flag at {s.spec.cutoff} or more</span>
          {#if s.flagged}
            <span class="sub__focus">
              <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
              {s.spec.focus}
            </span>
          {:else if s.active}
            <span class="sub__rule">Below cutoff</span>
          {/if}
        </div>
      {/each}
    </div>
  </li>
</ol>

<style>
  .path {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .path__step {
    position: relative;
  }

  /* Branching connector (wider screens): a line down from the source column,
     across to the target column(s), and down into each target with an arrow. */
  .link {
    position: relative;
    height: 2.5rem;
    margin-top: calc(-1 * var(--space-5));
  }

  .link__v,
  .link__h {
    position: absolute;
    background: var(--color-primary);
  }

  .link__v {
    width: 2px;
    margin-left: -1px;
  }
  .link__v--top {
    top: 0;
    height: calc(50% + 1px);
  }
  .link__v--bottom {
    top: 50%;
    bottom: 7px;
  }
  .link__v--bottom::after {
    content: '';
    position: absolute;
    bottom: -7px;
    left: -4px;
    border-left: 5px solid transparent;
    border-right: 5px solid transparent;
    border-top: 7px solid var(--color-primary);
  }

  .link__h {
    top: calc(50% - 1px);
    height: 2px;
  }

  /* The step label sits at the left of the connector rather than between the
     line and the boxes it leads to. */
  .path__step--linked > .path__step-label {
    position: absolute;
    top: calc(-1 * var(--space-5) + 0.6rem);
    left: 0;
    margin: 0;
  }
  .path__step--linked > .path__note {
    margin-top: var(--space-2);
  }

  .path__step-label {
    margin: 0 0 var(--space-2) 0;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--color-text-muted);
  }

  .path__row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-3);
  }

  .path__note {
    margin: 0 0 var(--space-2) 0;
    font-size: 0.9rem;
    color: var(--color-text-muted);
  }

  .node {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-3);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-bg);
    color: var(--color-text);
  }

  /* The total sits centred over the middle column, like the guide's tree. */
  .node--root {
    display: block;
    width: fit-content;
    margin: 0 auto;
    font-size: 1.05rem;
  }

  .node--off {
    opacity: 0.45;
  }

  .node--on {
    border-width: 2px;
    border-color: var(--color-primary);
    background: var(--color-primary-tint-ghost);
  }
  .node--on.node--moderate {
    border-color: var(--color-amber-400);
    background: var(--color-amber-50);
  }
  .node--on.node--severe {
    border-color: var(--color-amber-700);
    background: var(--color-amber-50);
  }

  .node__range {
    font-size: 0.8rem;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .node__title {
    font-weight: 600;
    font-size: 0.95rem;
  }

  .sub__head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-2);
  }

  .sub__score {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .sub__track {
    position: relative;
    height: 8px;
    margin: var(--space-1) 0;
    border-radius: 999px;
    background: var(--color-border);
  }

  .sub__fill {
    height: 100%;
    border-radius: 999px;
    background: var(--color-primary-tint);
  }
  .sub--flag .sub__fill {
    background: var(--color-primary);
  }

  .sub__cut {
    position: absolute;
    top: -3px;
    bottom: -3px;
    width: 2px;
    background: var(--color-text);
  }

  .sub__rule {
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }

  .sub__focus {
    display: flex;
    gap: var(--space-1);
    align-items: flex-start;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--color-primary);
  }
  .sub__focus .material-symbols-outlined {
    font-size: 1.1rem;
  }


  @media (max-width: 640px) {
    .path__row {
      grid-template-columns: 1fr;
    }

    /* One column: drop the branching lines for a plain line between steps. */
    .link {
      display: none;
    }
    .path__step--linked > .path__step-label {
      position: static;
      margin: 0 0 var(--space-2) 0;
    }
    .path__step + .path__step::before {
      content: '';
      position: absolute;
      top: calc(-1 * var(--space-5));
      left: 1.25rem;
      height: var(--space-5);
      border-left: 2px solid var(--color-primary-tint);
    }
    .node--root {
      margin: 0;
    }
  }
</style>
