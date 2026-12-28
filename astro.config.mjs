// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Update this to the production domain. It is used for canonical URLs,
  // absolute Open Graph image URLs, and sitemap generation.
  site: 'https://example.com',

  // Pages are prerendered to static HTML by default (fastest possible landing
  // page). Any single route can opt into on-demand rendering at the edge with
  // `export const prerender = false;` — e.g. a form handler in src/pages/api/.
  output: 'static',

  // A landing page has no server-side sessions, and leaving them on would make
  // the first deploy require a Cloudflare KV namespace. Delete this line (and
  // run `npx wrangler kv namespace create SESSION`) if a route ever needs
  // `Astro.session`.
  session: false,

  adapter: cloudflare({
    // Optimise images at build time. Cloudflare Workers cannot run sharp at
    // runtime, so this keeps the deployment free of Node native dependencies.
    imageService: 'compile',
  }),

  vite: {
    plugins: [tailwindcss()],
  },

  server: {
    port: 3000,
    open: true, 
  },
});
