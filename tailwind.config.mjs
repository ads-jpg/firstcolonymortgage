/**
 * Tailwind CSS v4 uses a CSS-first configuration.
 *
 *   Design tokens (colours, fonts, radii, shadows, easing) live in the
 *   `@theme` block of `src/styles/global.css` — that is the single source of
 *   truth for the theme. Do not duplicate them here.
 *
 * This file is loaded by `@config` in global.css and is the escape hatch for
 * the handful of things that still need JavaScript: extra content sources,
 * plugins, and any generated (programmatic) utilities.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  // Tailwind v4 auto-detects source files. These globs are declared explicitly
  // so class names composed outside of `src/` (e.g. in markdown or a CMS
  // payload) are still picked up.
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,ts,tsx}', './public/**/*.html'],
  theme: {
    extend: {},
  },
  plugins: [],
};
