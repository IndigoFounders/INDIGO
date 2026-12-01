<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  type Props = {
    label: string;
    name: string;
    value?: string;
    type?: HTMLInputAttributes['type'];
    hint?: string;
    error?: string;
    required?: boolean;
    multiline?: boolean;
    autocomplete?: HTMLInputAttributes['autocomplete'];
  };

  let {
    label,
    name,
    value = $bindable(''),
    type = 'text',
    hint,
    error,
    required = false,
    multiline = false,
    autocomplete,
  }: Props = $props();

  const id = $props.id();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = $derived(
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined,
  );
</script>

<div class="field" data-invalid={error ? 'true' : undefined}>
  <label for={id}>
    {label}{#if required}<span aria-hidden="true"> *</span>{/if}
  </label>
  {#if multiline}
    <textarea
      {id}
      {name}
      {required}
      rows="5"
      bind:value
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}></textarea>
  {:else}
    <input
      {id}
      {name}
      {type}
      {required}
      {autocomplete}
      bind:value
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
    />
  {/if}
  {#if error}<p id={errorId} class="error" role="alert">{error}</p>{/if}
  {#if hint}<p id={hintId} class="hint">{hint}</p>{/if}
</div>

<style>
  .field {
    display: grid;
    gap: 0.5rem;
  }
  label {
    font: 500 0.85rem/1.2 var(--font-sans);
    color: var(--color-text);
  }
  input,
  textarea {
    width: 100%;
    padding: 0.9rem 1rem;
    border: 1px solid var(--line-strong);
    border-radius: 0.875rem;
    background: color-mix(in srgb, var(--color-text) 3%, transparent);
    color: var(--color-text);
    font: 400 1rem/1.4 var(--font-sans);
    transition: border-color 0.2s var(--ease-out);
  }
  textarea {
    resize: vertical;
  }
  input:focus-visible,
  textarea:focus-visible {
    outline: none;
    border-color: var(--color-text);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-text) 15%, transparent);
  }
  [data-invalid] input,
  [data-invalid] textarea {
    border-color: var(--color-danger);
  }
  .hint,
  .error {
    margin: 0;
    font-size: 0.8rem;
  }
  .hint {
    color: var(--color-text-dim);
  }
  .error {
    color: var(--color-danger);
  }
</style>
