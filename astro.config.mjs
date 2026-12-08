// @ts-check
import svelte from '@astrojs/svelte';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { resolveSiteUrl } from './src/lib/siteUrl.ts';

export default defineConfig({
  site: resolveSiteUrl(process.env),
  adapter: vercel(),
  integrations: [svelte()],
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
