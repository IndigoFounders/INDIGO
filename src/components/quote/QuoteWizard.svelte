<script lang="ts">
  // Cotizador paso a paso: un paso por pantalla, borrador en el navegador, validación por paso
  // con el mismo esquema que usa el servidor y, al final, el código de seguimiento.
  import { onMount, tick } from 'svelte';
  import { fill } from '../../i18n/fill';
  import type { Dictionary } from '../../i18n/dictionaries';
  import {
    budgets,
    emptyDraft,
    problemLimits,
    projectTypes,
    stages,
    stepErrors,
    steps,
    timelines,
    type FieldErrors,
    type QuoteDraft,
    type QuoteField,
  } from '../../lib/quote/schema';
  import Button from '../ui/Button.svelte';
  import TextField from '../ui/TextField.svelte';

  type Props = {
    locale: 'es' | 'en';
    text: Dictionary['quote'];
    privacyHref: string;
    trackHref: string;
    homeHref: string;
    siteKey?: string;
  };

  let { locale, text, privacyHref, trackHref, homeHref, siteKey }: Props = $props();

  const STORAGE = 'indigo:quote-draft';

  let draft = $state<QuoteDraft>({ ...emptyDraft });
  let index = $state(0);
  let errors = $state<FieldErrors>({});
  let status = $state<'idle' | 'sending' | 'done'>('idle');
  let formError = $state('');
  let code = $state('');
  let copied = $state(false);
  let website = $state('');
  let token = $state('');
  let ready = $state(false);
  let heading = $state<HTMLElement>();
  let form = $state<HTMLFormElement>();
  let captcha = $state<HTMLElement>();

  const step = $derived(steps[index]!);
  const isReview = $derived(step.id === 'review');
  const message = (key: string | undefined) =>
    key ? (text.errors[key.split('.').at(-1) as keyof Dictionary['quote']['errors']] ?? '') : '';

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null');
      if (saved?.draft) {
        draft = { ...emptyDraft, ...saved.draft, privacy: saved.draft.privacy === true };
        index = Math.min(Math.max(0, Number(saved.index) || 0), steps.length - 1);
      }
    } catch {
      localStorage.removeItem(STORAGE);
    }
    ready = true;
  });

  // Guarda el borrador en cada cambio (sin el estado de envío ni el honeypot).
  $effect(() => {
    if (!ready || status === 'done') return;
    const snapshot = $state.snapshot(draft);
    localStorage.setItem(STORAGE, JSON.stringify({ draft: snapshot, index }));
  });

  async function go(to: number) {
    errors = {};
    formError = '';
    index = to;
    await tick();
    heading?.focus({ preventScroll: true });
    form?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  async function showErrors(found: FieldErrors) {
    errors = found;
    await tick();
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  async function onsubmit(event: SubmitEvent) {
    event.preventDefault();
    if (status === 'sending') return;
    if (!isReview) {
      const found = stepErrors(step.id, { ...draft, locale });
      if (Object.keys(found).length) return showErrors(found);
      return go(index + 1);
    }
    await send();
  }

  async function send() {
    status = 'sending';
    formError = '';
    try {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...draft, locale, website, turnstileToken: token }),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok && body.code) {
        code = body.code;
        status = 'done';
        localStorage.removeItem(STORAGE);
        // El seguimiento lo trae ya escrito si la persona sigue en esta pestaña.
        sessionStorage.setItem('indigo:last-code', code);
        await tick();
        heading?.focus();
        return;
      }
      status = 'idle';
      if (response.status === 400 && body.errors) {
        const found = body.errors as FieldErrors;
        const first = steps.findIndex((s) =>
          (s.fields as readonly QuoteField[]).some((f) => found[f]),
        );
        await go(first === -1 ? 0 : first);
        return showErrors(found);
      }
      formError = message(
        response.status === 429 ? 'rate' : response.status === 403 ? 'human' : 'server',
      );
      resetCaptcha();
    } catch {
      status = 'idle';
      formError = text.errors.server;
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
      setTimeout(() => (copied = false), 2400);
    } catch {
      // Sin permiso de portapapeles: el código queda seleccionable en pantalla.
    }
  }

  function toggleType(type: (typeof projectTypes)[number], checked: boolean) {
    draft.projectTypes = checked
      ? [...draft.projectTypes.filter((t) => t !== type), type]
      : draft.projectTypes.filter((t) => t !== type);
  }

  // Cloudflare Turnstile, solo si hay clave pública y en el paso de revisión.
  type Turnstile = {
    render: (el: HTMLElement, options: Record<string, unknown>) => string;
    reset: (id?: string) => void;
  };
  let widget: string | undefined;
  const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

  function resetCaptcha() {
    token = '';
    if (widget) turnstile()?.reset(widget);
  }

  $effect(() => {
    if (!siteKey || !isReview || !captcha || status === 'done') return;
    const el = captcha;
    const render = () => {
      widget = turnstile()?.render(el, {
        sitekey: siteKey,
        theme: 'dark',
        language: locale,
        callback: (value: string) => (token = value),
        'expired-callback': () => (token = ''),
      });
    };
    if (turnstile()) render();
    else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = render;
      document.head.append(script);
    }
    return () => {
      widget = undefined;
      el.replaceChildren();
    };
  });

  const summary = $derived([
    {
      step: 0,
      label: text.review.needs,
      value: draft.projectTypes.map((p) => text.types[p]).join(', '),
    },
    { step: 1, label: text.review.stage, value: draft.stage ? text.stages[draft.stage] : '' },
    { step: 2, label: text.review.problem, value: draft.problem },
    {
      step: 3,
      label: text.review.plan,
      value: [
        draft.timeline && text.timelines[draft.timeline],
        draft.budget && text.budgets[draft.budget],
      ]
        .filter(Boolean)
        .join(' · '),
    },
    {
      step: 4,
      label: text.review.contact,
      value: [draft.name, draft.email, draft.company, draft.phone].filter(Boolean).join('\n'),
    },
  ]);
</script>

{#if status === 'done'}
  <div class="done">
    <h2 class="title font-display" tabindex="-1" bind:this={heading}>{text.done.title}</h2>
    <p class="lead">{text.done.text}</p>
    <div class="code-box">
      <p class="code-label" id="code-label">{text.done.codeLabel}</p>
      <p class="code" data-testid="tracking-code" aria-labelledby="code-label">{code}</p>
      <button type="button" class="copy" onclick={copy}>{text.done.copy}</button>
      <p class="sr-only" role="status">{copied ? text.done.copied : ''}</p>
      {#if copied}<span class="copied" aria-hidden="true">{text.done.copied}</span>{/if}
    </div>
    <div class="actions">
      <Button href={trackHref} variant="indigo" size="lg">{text.done.track}</Button>
      <Button href={homeHref} variant="ghost">{text.done.home}</Button>
    </div>
  </div>
{:else}
  <form bind:this={form} novalidate {onsubmit} aria-labelledby="step-title" data-step={step.id}>
    <div class="progress">
      <p>{fill(text.progress, { n: index + 1, total: steps.length })}</p>
      <span class="track" aria-hidden="true">
        <span class="fill" style:--p={(index + 1) / steps.length}></span>
      </span>
    </div>

    <h2 id="step-title" class="title font-display" tabindex="-1" bind:this={heading}>
      {#if step.id === 'needs'}{text.needs.title}
      {:else if step.id === 'stage'}{text.stage.title}
      {:else if step.id === 'problem'}{text.problem.title}
      {:else if step.id === 'plan'}{text.plan.title}
      {:else if step.id === 'contact'}{text.contact.title}
      {:else}{text.review.title}{/if}
    </h2>

    <div class="body">
      {#if step.id === 'needs'}
        <fieldset
          aria-labelledby="step-title"
          aria-describedby={errors.projectTypes ? 'types-hint types-error' : 'types-hint'}
        >
          <p id="types-hint" class="hint">{text.needs.hint}</p>
          <div class="options">
            {#each projectTypes as type, i (type)}
              <label class="option">
                <input
                  type="checkbox"
                  name="projectTypes"
                  value={type}
                  checked={draft.projectTypes.includes(type)}
                  onchange={(e) => toggleType(type, e.currentTarget.checked)}
                  aria-invalid={i === 0 && errors.projectTypes ? 'true' : undefined}
                />
                <span class="name">{text.types[type]}</span>
              </label>
            {/each}
          </div>
          {#if errors.projectTypes}
            <p id="types-error" class="error" role="alert">{message(errors.projectTypes)}</p>
          {/if}
        </fieldset>
      {:else if step.id === 'stage'}
        <fieldset
          aria-labelledby="step-title"
          aria-describedby={errors.stage ? 'stage-error' : undefined}
        >
          <div class="options">
            {#each stages as stage, i (stage)}
              <label class="option">
                <input
                  type="radio"
                  name="stage"
                  value={stage}
                  bind:group={draft.stage}
                  aria-invalid={i === 0 && errors.stage ? 'true' : undefined}
                />
                <span class="name">
                  {text.stages[stage]}
                  <small>{text.stages[`${stage}Text`]}</small>
                </span>
              </label>
            {/each}
          </div>
          {#if errors.stage}<p id="stage-error" class="error" role="alert">
              {message(errors.stage)}
            </p>{/if}
        </fieldset>
      {:else if step.id === 'problem'}
        <TextField
          label={text.problem.label}
          name="problem"
          multiline
          required
          bind:value={draft.problem}
          hint={text.problem.hint}
          error={message(errors.problem) || undefined}
        />
        <p class="count" aria-live="polite">
          {fill(text.problem.count, { n: draft.problem.trim().length, max: problemLimits.max })}
        </p>
      {:else if step.id === 'plan'}
        <fieldset aria-describedby={errors.timeline ? 'timeline-error' : undefined}>
          <legend>{text.plan.timeline}</legend>
          <div class="options">
            {#each timelines as timeline, i (timeline)}
              <label class="option">
                <input
                  type="radio"
                  name="timeline"
                  value={timeline}
                  bind:group={draft.timeline}
                  aria-invalid={i === 0 && errors.timeline ? 'true' : undefined}
                />
                <span class="name">{text.timelines[timeline]}</span>
              </label>
            {/each}
          </div>
          {#if errors.timeline}
            <p id="timeline-error" class="error" role="alert">{message(errors.timeline)}</p>
          {/if}
        </fieldset>
        <fieldset aria-describedby={errors.budget ? 'budget-error' : undefined}>
          <legend>{text.plan.budget}</legend>
          <div class="options">
            {#each budgets as budget, i (budget)}
              <label class="option">
                <input
                  type="radio"
                  name="budget"
                  value={budget}
                  bind:group={draft.budget}
                  aria-invalid={i === 0 && errors.budget ? 'true' : undefined}
                />
                <span class="name">{text.budgets[budget]}</span>
              </label>
            {/each}
          </div>
          {#if errors.budget}<p id="budget-error" class="error" role="alert">
              {message(errors.budget)}
            </p>{/if}
        </fieldset>
      {:else if step.id === 'contact'}
        <div class="fields">
          <TextField
            label={text.contact.name}
            name="name"
            required
            autocomplete="name"
            bind:value={draft.name}
            error={message(errors.name) || undefined}
          />
          <TextField
            label={text.contact.email}
            name="email"
            type="email"
            required
            autocomplete="email"
            bind:value={draft.email}
            error={message(errors.email) || undefined}
          />
          <TextField
            label={text.contact.company}
            name="company"
            autocomplete="organization"
            bind:value={draft.company}
          />
          <TextField
            label={text.contact.phone}
            name="phone"
            type="tel"
            autocomplete="tel"
            bind:value={draft.phone}
          />
          <div class="consent">
            <label class="option check">
              <input
                type="checkbox"
                name="privacy"
                bind:checked={draft.privacy}
                aria-invalid={errors.privacy ? 'true' : undefined}
                aria-describedby={errors.privacy ? 'privacy-error' : undefined}
              />
              <span class="name">
                {text.contact.privacy}
                <a href={privacyHref} target="_blank" rel="noopener">{text.contact.privacyLink}</a>
              </span>
            </label>
            {#if errors.privacy}
              <p id="privacy-error" class="error" role="alert">{message(errors.privacy)}</p>
            {/if}
          </div>
          <div class="trap" aria-hidden="true">
            <label>
              {text.honeypot}
              <input name="website" tabindex="-1" autocomplete="off" bind:value={website} />
            </label>
          </div>
        </div>
      {:else}
        <dl class="summary">
          {#each summary as row (row.step)}
            <div class="row">
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
              <button type="button" class="edit" onclick={() => go(row.step)}>
                {text.edit}<span class="sr-only"> {row.label}</span>
              </button>
            </div>
          {/each}
        </dl>
        {#if siteKey}<div class="captcha" bind:this={captcha}></div>{/if}
      {/if}
    </div>

    {#if formError}<p class="error form-error" role="alert">{formError}</p>{/if}

    <div class="nav">
      {#if index > 0}
        <Button variant="ghost" onclick={() => go(index - 1)}>{text.back}</Button>
      {/if}
      <span class="spacer"></span>
      <Button type="submit" disabled={status === 'sending'}>
        {isReview ? (status === 'sending' ? text.sending : text.send) : text.next}
      </Button>
    </div>
  </form>
{/if}

<style>
  form,
  .done {
    display: grid;
    gap: clamp(1.75rem, 4vw, 2.5rem);
    scroll-margin-top: 7rem;
  }
  .progress {
    display: grid;
    gap: 0.75rem;
  }
  .progress p {
    margin: 0;
    color: var(--color-text-dim);
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }
  .track {
    display: block;
    height: 2px;
    background: var(--line);
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    background: var(--color-text);
    transform-origin: left;
    transform: scaleX(var(--p));
    transition: transform 0.5s var(--ease-out);
  }
  .title {
    margin: 0;
    font-size: clamp(2.4rem, 6vw, 4rem);
    line-height: 0.92;
    outline: none;
  }
  .body {
    display: grid;
    gap: 2.5rem;
  }
  fieldset {
    display: grid;
    gap: 1rem;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }
  legend {
    padding: 0;
    margin-bottom: 0.5rem;
    font-weight: 600;
    font-size: 1.05rem;
  }
  .hint {
    margin: 0;
    color: var(--color-text-dim);
  }
  .options {
    display: grid;
    border-top: 1px solid var(--line);
  }
  .option {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1.05rem 0.25rem;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    font-size: 1.1rem;
    transition: color 0.2s var(--ease-out);
  }
  .option.check {
    border: 0;
    padding: 0.5rem 0;
    font-size: 1rem;
    align-items: flex-start;
  }
  .option .name {
    display: grid;
    gap: 0.2rem;
  }
  .option.check .name {
    display: block;
  }
  .option small {
    color: var(--color-text-dim);
    font-size: 0.9rem;
  }
  .option a {
    color: inherit;
  }
  /* Casillas propias: un cuadro (o círculo) con borde que se llena de blanco al elegir. */
  .option input {
    appearance: none;
    flex: none;
    order: 2;
    margin: 0 0 0 auto;
    width: 1.35rem;
    height: 1.35rem;
    border: 1.5px solid var(--line-strong);
    border-radius: 0.35rem;
    background: transparent;
    cursor: pointer;
    transition:
      background-color 0.18s var(--ease-out),
      border-color 0.18s var(--ease-out),
      box-shadow 0.18s var(--ease-out);
  }
  .option.check input {
    order: 0;
    margin: 0.1rem 0 0;
  }
  .option input[type='radio'] {
    border-radius: 50%;
  }
  .option input:checked {
    border-color: var(--color-text);
    background: var(--color-text);
    box-shadow: inset 0 0 0 3.5px var(--color-ink);
  }
  .option input[aria-invalid='true'] {
    border-color: var(--color-danger);
  }
  @media (hover: hover) and (pointer: fine) {
    .option:hover input:not(:checked) {
      border-color: var(--color-text);
    }
  }
  .count {
    margin: -1.75rem 0 0;
    color: var(--color-text-dim);
    font-size: 0.8rem;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .fields {
    display: grid;
    gap: 1.25rem;
  }
  .consent {
    display: grid;
    gap: 0.4rem;
    margin-top: 0.5rem;
  }
  .error {
    margin: 0;
    color: var(--color-danger);
    font-size: 0.875rem;
  }
  .form-error {
    font-size: 1rem;
  }
  .trap {
    position: absolute;
    left: -10000px;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
  .summary {
    display: grid;
    margin: 0;
    border-top: 1px solid var(--line);
  }
  .summary .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.35rem 1.5rem;
    padding: 1.1rem 0;
    border-bottom: 1px solid var(--line);
  }
  .summary dt {
    color: var(--color-text-dim);
    font-size: 0.875rem;
  }
  .summary dd {
    grid-column: 1;
    margin: 0;
    white-space: pre-line;
    overflow-wrap: anywhere;
    line-height: 1.5;
  }
  .edit {
    grid-row: 1 / span 2;
    grid-column: 2;
    align-self: center;
    padding: 0.5rem 0;
    border: 0;
    background: none;
    color: var(--color-text);
    font: inherit;
    font-size: 0.9rem;
    text-decoration: underline;
    text-underline-offset: 0.25em;
    cursor: pointer;
  }
  .nav {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding-top: 0.5rem;
  }
  .spacer {
    flex: 1;
  }
  .lead {
    margin: 0;
    max-width: 34rem;
    color: var(--color-text-dim);
    font-size: 1.1rem;
    line-height: 1.55;
  }
  .code-box {
    position: relative;
    display: grid;
    justify-items: start;
    gap: 0.75rem;
    padding: clamp(1.5rem, 4vw, 2.25rem) 0;
    border-block: 1px solid var(--line);
  }
  .code-label {
    margin: 0;
    color: var(--color-text-dim);
    font-size: 0.875rem;
  }
  .code {
    margin: 0;
    font-family: var(--font-mono);
    font-size: clamp(1.9rem, 7vw, 3.4rem);
    font-weight: 600;
    letter-spacing: 0.04em;
    user-select: all;
  }
  .copy {
    padding: 0.55rem 0.9rem;
    border: 1px solid var(--line-strong);
    border-radius: 0.375rem;
    background: transparent;
    color: var(--color-text);
    font: 500 0.9rem/1 var(--font-sans);
    cursor: pointer;
  }
  .copied {
    color: var(--color-text-dim);
    font-size: 0.85rem;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    align-items: center;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .fill {
      transition: none;
    }
  }
</style>
