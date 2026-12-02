<script lang="ts">
  /**
   * "References" at the end of a results page: the questionnaire's source
   * papers in Vancouver style (numbered, as journals print them), each DOI as
   * a link, then its licence line. Data comes from the screener definition's
   * `references` (TIDS: tids/definition.ts).
   */
  import type { ScreenerReferences } from '../../assessments/screening';

  interface Props {
    references: ScreenerReferences;
    /** Heading text; defaults to "References". */
    heading?: string;
  }

  let { references, heading = 'References' }: Props = $props();
  const id = $props.id();
</script>

<section class="refs" aria-labelledby="{id}-heading">
  <h2 id="{id}-heading" class="section-heading">{heading}</h2>
  <ol class="refs__list">
    {#each references.citations as c (c.text)}
      <li>
        {c.text}
        {#if c.doi}
          <!-- noreferrer: the results page's address is not sent to the publisher. -->
          <a href="https://doi.org/{c.doi}" target="_blank" rel="noopener noreferrer">doi:{c.doi}</a>
        {/if}
      </li>
    {/each}
  </ol>
  {#if references.licence}
    <p class="refs__licence">{references.licence}</p>
  {/if}
</section>

<style>
  .refs {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    font-size: 0.85rem;
    line-height: 1.5;
    color: var(--color-text-muted);
  }

  .refs__list {
    margin: 0;
    padding-left: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  /* Long DOIs break onto the next line rather than widening the page. */
  .refs__list a {
    overflow-wrap: anywhere;
  }

  .refs__licence {
    margin: 0;
  }
</style>
