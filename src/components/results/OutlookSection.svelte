<script lang="ts">
  /**
   * A screener's recovery outlook: the zoned score bar, the highlighted
   * decision pathway, and a small reference note under them. Used by the screener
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
  <p class="outlook-section__ref">
    Reference: {outlook.reference.text}
    <!-- noreferrer: the results page's address is not sent to the publisher. -->
    <a href="https://doi.org/{outlook.reference.doi}" target="_blank" rel="noopener noreferrer"
      >doi:{outlook.reference.doi}</a
    >
    {#if outlook.reference.licence}<br />{outlook.reference.licence}{/if}
  </p>
</section>

<style>
  .outlook-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .outlook-section__ref {
    margin: var(--space-2) 0 0 0;
    font-size: 0.8rem;
    line-height: 1.5;
    color: var(--color-text-muted);
  }
  /* The DOI breaks onto the next line on a phone rather than widening the page. */
  .outlook-section__ref a {
    overflow-wrap: anywhere;
  }

  .outlook-section__sub {
    font-size: 1rem;
    margin: var(--space-3) 0 0 0;
  }
</style>
