// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Public site URL - used for canonical links, sitemap and Open Graph tags.
const site = process.env.SITE_URL ?? 'https://sign-extract.dev';

export default defineConfig({
  site,
  // Pure static output (SSG).
  output: 'static',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
    worker: {
      // sign-extract spawns a module worker; keep that format in the build.
      format: 'es',
    },
  },
});
