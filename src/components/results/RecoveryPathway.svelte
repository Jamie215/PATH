<script lang="ts">
  /**
   * The screener's decision pathway (TIDS user's guide decision tree) with the
   * patient's route highlighted: total score → risk band → subscales →
   * intervention focus. Bands and subscales the route does not reach are
   * faded but still shown, so the whole tree stays readable.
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
</script>

<ol class="path" aria-label="Decision pathway">
  <li class="path__step">
    <p class="path__step-label">Total score</p>
    <div class="node node--on node--root">
      <strong>{total}</strong> / {maxScore}
    </div>
  </li>

  <li class="path__step">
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

  <li class="path__step">
    <p class="path__step-label">Subscales</p>
    {#if !state.band.checksSubscales}
      <p class="path__note">
        Not needed at this score: the pathway stops at “{state.band.label}”. Subscale scores are
        shown faded for reference.
      </p>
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

  /* A short connector line from each step down to the next. */
  .path__step {
    position: relative;
  }
  .path__step + .path__step::before {
    content: '';
    position: absolute;
    top: calc(-1 * var(--space-5));
    left: 1.25rem;
    height: var(--space-5);
    border-left: 2px solid var(--color-primary-tint);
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

  .node--root {
    display: inline-block;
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
  }
</style>
