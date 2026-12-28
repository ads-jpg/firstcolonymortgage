# Astro Landing Page Template

A production-ready starting point for building fast, custom landing pages with Astro,
Tailwind CSS v4 and Cloudflare Workers.

Use this repository as a GitHub template: each new landing page starts as a copy, then gets
rewritten to match the brief. The shipped design is a real, complete page — not a wireframe —
so you can see the result of every change immediately.

## Stack

| | |
| :--- | :--- |
| Framework | [Astro](https://astro.build) (static by default, per-route SSR available) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) with CSS-first design tokens |
| Hosting | [Cloudflare Workers](https://developers.cloudflare.com/workers/) via `@astrojs/cloudflare` |
| Interactivity | Vanilla JavaScript — no client framework runtime |
| Lead tracking | GA4 / GTM `generate_lead` with full ad-click attribution, built in |

## Quick start

```bash
nvm use                # or fnm/volta — picks up Node 22 from .nvmrc
npm ci                 # installs exactly what package-lock.json lists
cp .env.example .env   # add the client's CRM value
npm run dev
```

Use `npm ci`, not `npm install`, when setting up a fresh copy. See
[Dependencies](#dependencies) for why.

The dev server opens <http://localhost:3000> automatically (configured in
`astro.config.mjs`).

Set the client's Google tag (GA4 Measurement ID and optional GTM container ID) in
`src/config/google-tag.ts` and commit it — it is not read from `.env`.

The page works without any of those values filled in — forms still submit and
`generate_lead` still fires, with the GA4 identifiers reported as `null`.

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production into `./dist` |
| `npm run preview` | Preview the built worker with Wrangler |
| `npm run check` | Type-check `.astro` and `.ts` files |
| `npm run deploy` | Build and deploy to Cloudflare Workers |
| `npm run cf-typegen` | Regenerate types for your Cloudflare bindings |
| `npm run doctor` | Print Node/npm versions and confirm there is one Wrangler in the tree |

## The one rule

Content and layout are kept strictly apart.

- **`src/data/page-config.ts`** holds copy, links and media paths — and nothing else. No CSS
  classes, no variant names, no layout switches. Editing it changes *what* the page says.
- **`src/components/sections/*.astro`** holds every element, grid, Tailwind class and script.
  Editing these changes *how* the page looks.

Following this split means copy edits never risk the design, and redesigns never risk the
copy. [`CLAUDE.md`](./CLAUDE.md) documents the full convention — it is also the instruction
file agents read when working in this repository.

## Lead capture is wired up already

Every form on the page posts to `/api/lead` and reports a `generate_lead` conversion. The rules
are implemented once, in `src/lib/`, and shared by every form:

- The conversion fires **only after the server accepts the submission** — not on click, not on
  validation.
- **No personal data reaches the data layer.** Names, emails, phone numbers and answers go to
  the CRM in the private POST; the analytics event carries identifiers only. A runtime filter
  strips known PII keys as a backstop.
- Ad click IDs are captured and kept for 90 days in first-party storage, so a lead submitted
  three pages later is still attributed: `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`,
  `ttclid`.
- The GA4 `client_id` and `session_id` ride along, so conversions reconcile with GA4 and with
  offline conversion imports.
- Property names are identical on every site; anything unavailable is `null`.

Adding a form to a new page needs no JavaScript — mark it up and it is tracked:

```html
<form id="consultation-form" data-js="lead-form" data-form-name="Consultation Form">
  <input name="firstName" … />
  <p data-js="form-status"></p>
  <button type="submit" data-submitting-label="Sending…">Send</button>
</form>
```

Before launch, point the endpoint at the client's CRM:

```bash
npx wrangler secret put CRM_WEBHOOK_URL
```

Until that is set, `/api/lead` accepts submissions and logs a warning **without delivering them
anywhere**. See `CLAUDE.md` for the full contract.

## Layout of the project

```
src/
├── components/
│   ├── base/          Button, Card, Container — shared UI primitives
│   └── sections/      Hero, Features, Pricing, Testimonials, LeadForm, CTA
├── data/
│   └── page-config.ts All page copy
├── layouts/
│   └── Layout.astro   Document shell: head/SEO, fonts, header, footer, analytics tags
├── lib/
│   ├── tracking.ts    Attribution capture + generate_lead
│   └── lead-form.ts   The submit handler every form shares
├── pages/
│   ├── api/lead.ts    Edge endpoint: validate, forward to CRM
│   └── index.astro    Section ordering
└── styles/
    └── global.css     Tailwind entry + design tokens
```

## Theming

Every colour, font, radius, shadow and easing curve is a token in the `@theme` block of
`src/styles/global.css`. Tailwind turns each one into both a utility and a CSS variable, so
`--color-brand` gives you `bg-brand` *and* `var(--color-brand)`.

Sections only ever use semantic names — `bg`, `surface`, `border`, `muted`, `brand`,
`accent` — so a full rebrand is an edit to that one block.

## Deploying

```bash
npx wrangler login
npm run deploy
```

Set the Worker name in `wrangler.jsonc` first. The Astro adapter injects the worker
entrypoint and asset binding at build time, so that file only needs your own configuration:
the name, compatibility settings, and any bindings (KV, D1, R2) the site uses.

## Dependencies

Every version is pinned, so each new copy of the template installs the same, tested tree:

- **`package.json` uses exact versions** (no `^`), and `.npmrc` sets `save-exact=true` so
  anything you add is pinned too.
- **`package-lock.json` is committed.** `npm ci` installs it exactly and never rewrites it.
  `npm install` may upgrade packages within their ranges and edit the lockfile.
- **`.nvmrc` / `.node-version` pin Node 22.** Astro raises its minimum Node version even in
  patch releases, and `.npmrc` sets `engine-strict=true`, so an unsupported Node fails at
  install instead of breaking later.
- **One Wrangler.** `@cloudflare/vite-plugin` (pulled in by `@astrojs/cloudflare`) depends
  on one exact Wrangler build. If it doesn't match the project's Wrangler, npm installs two
  copies with two Miniflare runtimes, and `dev`, `preview` and `deploy` stop agreeing. The
  `overrides` block in `package.json` pins the plugin and forces every package onto the
  project's Wrangler.

Don't install Wrangler globally. Always run it through the project (`npx wrangler …` or the
npm scripts) so it is the pinned version.

### If an install breaks

```bash
nvm use
rm -rf node_modules
npm ci
npm run doctor
```

`npm run doctor` should show one `wrangler@…` version, with every other copy marked
`deduped` or `overridden`.

### Upgrading on purpose

Upgrade in the template repository, not in each client copy, and keep the Astro and
Cloudflare packages in step:

1. `npx @astrojs/upgrade` updates `astro` and `@astrojs/*` together.
2. Check which plugin version the adapter now wants:
   `npm view @astrojs/cloudflare@<version> dependencies`. Then find the Wrangler version that
   plugin is built for: `npm view @cloudflare/vite-plugin@<version> dependencies.wrangler`.
3. Set `overrides["@cloudflare/vite-plugin"]` and `devDependencies.wrangler` to those two
   versions, then run `npm install`.
4. Run `npm run doctor`, `npm run check` and `npm run build`, then commit `package.json` and
   `package-lock.json` together.

Choose releases that are at least a few days old. Wrangler ships almost daily, and a new
release sometimes needs a newer Node.

## Replacing the placeholder assets

- `public/favicon.svg` — site icon
- `public/images/og-image.svg` — source for the social share card; re-export to
  `og-image.png` at 1200×630 after editing, since most social networks do not render SVG
- `public/images/product-preview.svg` — the hero screenshot mock
