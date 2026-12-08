<script lang="ts">
  // Seguimiento: el cliente escribe su código y ve su proyecto. Opcionalmente lo recuerda en el
  // dispositivo (localStorage); si viene de cotizar, el código llega ya escrito (sessionStorage).
  import { onMount, tick } from 'svelte';
  import { fill } from '../../i18n/fill';
  import type { Dictionary } from '../../i18n/dictionaries';
  import type { ProjectView } from '../../server/tracking/ports';
  import Button from '../ui/Button.svelte';

  type Props = {
    locale: 'es' | 'en';
    text: Dictionary['track'];
    quoteHref: string;
  };

  let { locale, text, quoteHref }: Props = $props();

  const REMEMBER = 'indigo:track-code';
  const LAST = 'indigo:last-code';

  let code = $state('');
  let remember = $state(false);
  let status = $state<'idle' | 'loading'>('idle');
  let error = $state('');
  let project = $state<ProjectView | null>(null);
  let heading = $state<HTMLElement>();
  let input = $state<HTMLInputElement>();

  const date = (iso: string, long = true) =>
    new Intl.DateTimeFormat(
      locale,
      long ? { dateStyle: 'long' } : { day: 'numeric', month: 'short' },
    ).format(new Date(iso.length === 10 ? `${iso}T12:00:00` : iso));

  const stateLine = (item: ProjectView['phases'][number]) => {
    const range = [item.startsOn, item.endsOn]
      .filter((d): d is string => !!d)
      .map((d) => date(d, false))
      .join(' – ');
    return range ? `${text.states[item.state]} · ${range}` : text.states[item.state];
  };

  onMount(() => {
    const saved = localStorage.getItem(REMEMBER);
    if (saved) {
      code = saved;
      remember = true;
      void look(true);
      return;
    }
    // Si la persona ya empezó a escribir antes de que cargara la isla, no se pisa lo escrito.
    if (!code) code = sessionStorage.getItem(LAST) ?? input?.value ?? '';
  });

  async function look(silent = false) {
    status = 'loading';
    error = '';
    try {
      const response = await fetch('/api/track', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code, locale }),
      });
      const body = await response.json().catch(() => ({}));
      status = 'idle';
      if (response.ok && body.project) {
        project = body.project;
        if (remember) localStorage.setItem(REMEMBER, code.trim());
        else localStorage.removeItem(REMEMBER);
        await tick();
        if (!silent) heading?.focus();
        return;
      }
      const key = (body.error ?? 'server') as keyof Dictionary['track']['errors'];
      error = text.errors[key] ?? text.errors.server;
      if (key === 'notFound' || key === 'format') localStorage.removeItem(REMEMBER);
    } catch {
      status = 'idle';
      error = text.errors.server;
    }
    if (silent) remember = false;
    else input?.focus();
  }

  async function forget() {
    localStorage.removeItem(REMEMBER);
    sessionStorage.removeItem(LAST);
    project = null;
    code = '';
    remember = false;
    await tick();
    input?.focus();
  }

  function onsubmit(event: SubmitEvent) {
    event.preventDefault();
    if (status !== 'loading') void look();
  }
</script>

{#if project}
  <article class="project" aria-labelledby="project-name">
    <header class="top">
      <div class="id">
        <p class="label">{text.view.project}</p>
        <h2 id="project-name" class="name font-display" tabindex="-1" bind:this={heading}>
          {project.name}
        </h2>
        <p class="dim">{fill(text.view.updated, { date: date(project.updatedAt) })}</p>
      </div>
      <div class="code-side">
        <span class="code">{code.trim().toUpperCase()}</span>
        <button type="button" class="link-button" onclick={forget}>{text.forget}</button>
      </div>
    </header>

    <div class="progress">
      <div class="meter">
        <span id="progress-label">{text.view.progress}</span>
        <b class="tabular">{project.progress} %</b>
      </div>
      <div
        class="bar"
        role="progressbar"
        aria-labelledby="progress-label"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={project.progress}
      >
        <span style:--v={project.progress / 100}></span>
      </div>
    </div>

    <div class="grid">
      <section aria-labelledby="phases-title">
        <h3 id="phases-title">{text.view.phases}</h3>
        <ol class="phases" aria-labelledby="phases-title">
          {#each project.phases as item (item.phase)}
            <li class={item.state} aria-current={item.state === 'active' ? 'step' : undefined}>
              <i aria-hidden="true"></i>
              <span class="phase">{text.phases[item.phase]}</span>
              <span class="state">{stateLine(item)}</span>
            </li>
          {/each}
        </ol>
      </section>

      <div class="side">
        <section aria-labelledby="updates-title">
          <h3 id="updates-title">{text.view.updates}</h3>
          {#if project.updates.length}
            <ol class="updates">
              {#each project.updates as update, i (i)}
                <li>
                  <time datetime={update.publishedAt}>{date(update.publishedAt)}</time>
                  <p>{update.body}</p>
                </li>
              {/each}
            </ol>
          {:else}
            <p class="empty">{text.view.noUpdates}</p>
          {/if}
        </section>

        <section aria-labelledby="items-title">
          <h3 id="items-title">{text.view.items}</h3>
          {#if project.items.length}
            <ul class="items">
              {#each project.items as item, i (i)}
                <li>
                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                    <span class="kind">
                      {item.kind === 'file' ? text.view.file : text.view.link}
                    </span>
                    <span class="title">{item.title}</span>
                    <span class="sr-only"> {text.view.opensNew}</span>
                  </a>
                </li>
              {/each}
            </ul>
            {#if project.items.some((i) => i.kind === 'file')}
              <p class="note">{text.view.expires}</p>
            {/if}
          {:else}
            <p class="empty">{text.view.noItems}</p>
          {/if}
        </section>

        <section aria-labelledby="contact-title">
          <h3 id="contact-title">{text.view.contact}</h3>
          {#if project.contact}
            <p class="contact">
              <b>{project.contact.name}</b>
              <span class="dim">{project.contact.role}</span>
              {#if project.contact.email}
                <a href={`mailto:${project.contact.email}`}>{project.contact.email}</a>
              {/if}
            </p>
          {:else}
            <p class="empty">{text.view.noContact}</p>
          {/if}
        </section>
      </div>
    </div>
  </article>
{:else}
  <form class="enter" novalidate {onsubmit}>
    <div class="field">
      <label for="track-code">{text.codeLabel}</label>
      <input
        id="track-code"
        bind:this={input}
        bind:value={code}
        name="code"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        placeholder="IND-XXXX-XXXX"
        aria-describedby={error ? 'track-hint track-error' : 'track-hint'}
        aria-invalid={error ? 'true' : undefined}
      />
      <p id="track-hint" class="hint">{text.codeHint}</p>
      {#if error}<p id="track-error" class="error" role="alert">{error}</p>{/if}
    </div>
    <label class="remember">
      <input type="checkbox" bind:checked={remember} />
      {text.remember}
    </label>
    <div class="actions">
      <Button type="submit" size="lg" disabled={status === 'loading'}>
        {status === 'loading' ? text.checking : text.submit}
      </Button>
    </div>
    <p class="dim small">
      {text.noCode} <a href={quoteHref}>{text.noCodeLink}</a>
    </p>
  </form>
{/if}

<style>
  .enter {
    display: grid;
    gap: 1.5rem;
    max-width: 34rem;
  }
  .field {
    display: grid;
    gap: 0.6rem;
  }
  label {
    font-weight: 500;
    font-size: 0.9rem;
  }
  input:not([type='checkbox']) {
    width: 100%;
    padding: 1rem 1.1rem;
    border: 1px solid var(--line-strong);
    border-radius: 0.875rem;
    background: color-mix(in srgb, var(--color-text) 3%, transparent);
    color: var(--color-text);
    font: 600 clamp(1.4rem, 4.5vw, 2rem) / 1.2 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  input::placeholder {
    color: var(--color-text-faint);
  }
  input:focus-visible {
    outline: none;
    border-color: var(--color-text);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-text) 15%, transparent);
  }
  input[aria-invalid='true'] {
    border-color: var(--color-danger);
  }
  .remember {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-weight: 400;
    font-size: 1rem;
    cursor: pointer;
  }
  .remember input {
    appearance: none;
    width: 1.25rem;
    height: 1.25rem;
    margin: 0;
    border: 1.5px solid var(--line-strong);
    border-radius: 0.35rem;
    cursor: pointer;
  }
  .remember input:checked {
    border-color: var(--color-text);
    background: var(--color-text);
    box-shadow: inset 0 0 0 3.5px var(--color-ink);
  }
  .hint,
  .error,
  p {
    margin: 0;
  }
  .hint,
  .dim {
    color: var(--color-text-dim);
  }
  .error {
    color: var(--color-danger);
  }
  .small {
    font-size: 0.9rem;
  }
  a {
    color: var(--color-text);
  }

  .project {
    display: grid;
    gap: clamp(2.5rem, 5vw, 3.5rem);
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: end;
    gap: 1.5rem 3rem;
  }
  .id {
    display: grid;
    gap: 0.6rem;
  }
  .label {
    color: var(--color-text-dim);
    font-size: 0.9rem;
  }
  .name {
    margin: 0;
    font-size: clamp(2.6rem, 7vw, 5rem);
    line-height: 0.9;
    outline: none;
  }
  .code-side {
    display: grid;
    justify-items: start;
    gap: 0.4rem;
  }
  @media (min-width: 640px) {
    .code-side {
      justify-items: end;
    }
  }
  .code {
    font: 600 1.05rem/1 var(--font-mono);
    letter-spacing: 0.06em;
  }
  .link-button {
    padding: 0.4rem 0;
    border: 0;
    background: none;
    color: var(--color-text-dim);
    font: inherit;
    font-size: 0.9rem;
    text-decoration: underline;
    text-underline-offset: 0.25em;
    cursor: pointer;
  }
  .link-button:hover {
    color: var(--color-text);
  }
  .progress {
    display: grid;
    gap: 0.9rem;
  }
  .meter {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    color: var(--color-text-dim);
  }
  .meter b {
    color: var(--color-text);
    font-family: var(--font-display);
    font-size: clamp(2.2rem, 5vw, 3.2rem);
    font-weight: 800;
    line-height: 1;
  }
  .tabular {
    font-variant-numeric: tabular-nums;
  }
  .bar {
    height: 3px;
    background: var(--line);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--color-text);
    transform-origin: left;
    transform: scaleX(var(--v));
    animation: grow 0.9s var(--ease-out) both;
  }
  @keyframes grow {
    from {
      transform: scaleX(0);
    }
  }
  .grid {
    display: grid;
    gap: clamp(2.5rem, 5vw, 4rem);
  }
  section {
    display: grid;
    gap: 1rem;
    align-content: start;
  }
  h3 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
  }
  .side {
    display: grid;
    gap: clamp(2.5rem, 5vw, 3.25rem);
    align-content: start;
  }
  ol,
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .phases {
    border-top: 1px solid var(--line);
  }
  .phases li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 0.2rem 1rem;
    padding: 0.95rem 0;
    border-bottom: 1px solid var(--line);
    color: var(--color-text-dim);
  }
  .phases i {
    grid-row: span 2;
    width: 0.7rem;
    height: 0.7rem;
    border: 1.5px solid var(--line-strong);
    border-radius: 50%;
  }
  .phases .done i {
    border-color: var(--color-text-dim);
    background: var(--color-text-dim);
  }
  .phases .active {
    color: var(--color-text);
  }
  .phases .active i {
    border-color: var(--color-text);
    background: var(--color-text);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-text) 18%, transparent);
  }
  .phases .phase {
    font-size: 1.1rem;
  }
  .phases .active .phase {
    font-weight: 600;
  }
  .phases .state {
    font-size: 0.85rem;
  }
  .updates {
    display: grid;
    border-top: 1px solid var(--line);
  }
  .updates li {
    display: grid;
    gap: 0.4rem;
    padding: 1rem 0;
    border-bottom: 1px solid var(--line);
  }
  .updates time {
    color: var(--color-text-dim);
    font-size: 0.85rem;
  }
  .updates p {
    line-height: 1.55;
  }
  .items {
    border-top: 1px solid var(--line);
  }
  .items a {
    display: flex;
    gap: 1rem;
    align-items: baseline;
    padding: 1rem 0;
    border-bottom: 1px solid var(--line);
    text-decoration: none;
  }
  .items a:hover .title {
    text-decoration: underline;
  }
  .kind {
    flex: none;
    width: 4.5rem;
    color: var(--color-text-dim);
    font-size: 0.85rem;
  }
  .note,
  .empty {
    color: var(--color-text-dim);
    font-size: 0.9rem;
    line-height: 1.55;
  }
  .contact {
    display: grid;
    gap: 0.3rem;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (min-width: 900px) {
    .grid {
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
      column-gap: clamp(3rem, 7vw, 6rem);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bar span {
      animation: none;
    }
  }
</style>
