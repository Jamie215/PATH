<script lang="ts">
  /**
   * Footer of every results view: "Return to home", "Edit answers" (back to the
   * survey with the saved answers filled in) and "Redo assessment", plus
   * the PDF error (if the last download failed). "Redo" clears the session so
   * the restarted assessment begins a fresh encounter (see lib/session-clear).
   */
  interface Props {
    redoHref: string;
    /** The survey page, which refills itself from the saved answers. */
    editHref?: string;
    error: string | null;
  }

  let { redoHref, editHref, error }: Props = $props();
</script>

<div class="actions">
  <a href="/" class="btn btn--secondary">Return to home</a>
  {#if editHref}
    <a href={editHref} class="btn btn--secondary">Edit answers</a>
  {/if}
  <a href={redoHref} data-clear-session class="btn btn--primary">Redo assessment</a>
</div>
{#if error}
  <p class="pdf-error" role="alert">PDF download failed: {error}</p>
{/if}

<style>
  .actions {
    display: flex;
    justify-content: center;
    gap: var(--space-3);
    flex-wrap: wrap;
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  .pdf-error {
    color: var(--color-danger);
    font-size: 0.9rem;
    margin: var(--space-3) 0 0 0;
    text-align: center;
  }
</style>
