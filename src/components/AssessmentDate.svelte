<script lang="ts">
  /**
   * One-line "Assessment date" stamp, shown above the patient name on results pages.
   *
   * Shows the date the results are generated (i.e. when the assessment was
   * completed and viewed). Rendered client-side so it reflects the local date.
   */
  const date = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
</script>

<p class="assessment-date">
  <span class="assessment-date__label">Assessment date:</span>
  <span class="assessment-date__value">{date}</span>
</p>

<style>
  .assessment-date {
    margin: 0 0 var(--space-4) 0;
    font-size: 0.95rem;
    color: var(--color-text-muted);
  }

  .assessment-date__value {
    font-weight: 500;
  }
</style>
