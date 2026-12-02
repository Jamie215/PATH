<script lang="ts">
  /**
   * A screener's recovery outlook: the zoned score bar with the published
   * figures, then the highlighted decision pathway. Used by the screener
   * results page and the Pain Classification results.
   */
  import RecoveryOutlook from './RecoveryOutlook.svelte';
  import RecoveryPathway from './RecoveryPathway.svelte';
  import type { ScreenerOutlook } from '../../assessments/screening';

  interface Props {
    outlook: ScreenerOutlook;
    total: number;
    maxScore: number;
    subscores: Record<string, number> | null;
    /** Heading text; defaults to the outlook's own. */
    heading?: string;
  }

  let { outlook, total, maxScore, subscores, heading }: Props = $props();
  const id = $props.id();
</script>

<section class="outlook-section" aria-labelledby="{id}-heading">
  <h2 id="{id}-heading" class="section-heading">{heading ?? outlook.heading}</h2>
  <RecoveryOutlook {outlook} {total} {maxScore} />
  {#if subscores}
    <h3 class="outlook-section__sub">Decision pathway</h3>
    <RecoveryPathway {outlook} {total} {maxScore} {subscores} />
  {/if}
</section>

<style>
  .outlook-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .outlook-section__sub {
    font-size: 1rem;
    margin: var(--space-3) 0 0 0;
  }
</style>
