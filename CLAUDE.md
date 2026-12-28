# System Context: Dynamic Astro Landing Page Template

## Mission & Principles

- **Purpose**: Use this template repository to build custom, high-converting landing pages.
- **Rule of Customization**: The template code is only a baseline scaffold. You are fully
  expected to write custom HTML, layout structures, and Tailwind utility classes for each
  distinct landing page request. The shipped design is a starting point, not a constraint.
- **Stack Constraints**:
  - **Framework**: Astro (SSG/SSR optimized)
  - **Hosting Target**: Cloudflare Workers (`@astrojs/cloudflare` adapter)
  - **Styling**: Tailwind CSS v4 + custom CSS variables in `src/styles/global.css`
  - **Interactivity**: Vanilla JavaScript only via native `<script>` tags
    (NO React/Vue/Svelte runtime libraries)
  - **Edge Compatibility**: Zero runtime Node.js native dependencies (`fs`, `path`, `crypto`, …)
  - **Lead Tracking**: Every form follows the standard tracking contract below. This is a
    client deliverable, not an optional extra.

---

## Architecture: Strict Separation of Content and Layout

### 1. Content Layer (`src/data/page-config.ts`)

Holds **ONLY** raw copy, primitive text strings, media paths, links, and structured arrays.

**STRICT PROHIBITION**: Do not put layout properties, variant switches, CSS class strings,
or styling toggles in `page-config.ts`.

Modifying this file should only affect **what** text/data is rendered, never **how** it is
laid out.

```ts
// ✅ Correct — content primitives
export const hero = {
  headline: 'Every product decision,',
  primaryCta: { label: 'Start free trial', href: '#cta' },
  stats: [{ value: '12B+', label: 'Events processed each month' }],
};

// ❌ Wrong — layout, variants and classes do not belong here
export const hero = {
  layout: 'split-right',
  columns: 2,
  headingClass: 'text-6xl font-bold',
  ctaVariant: 'primary',
  showStats: true,
};
```

### 2. Layout & Presentation Layer (`src/components/sections/*.astro`)

Holds **ALL** HTML elements, DOM tree structures, grid/flex layouts, Tailwind CSS classes,
and Vanilla JS hooks. Pulls raw strings from `page-config.ts` and renders them into custom
UI layouts.

You have 100% freedom to modify, overhaul, or rewrite structural HTML and Tailwind classes
inside these component files to achieve the user's target layout and visual design.

### Where the line falls

Sections iterate over config arrays, so adding an item to `page-config.ts` renders it with
no further wiring. Anything the section must *decide* stays in the section:

- Feature icons live in `Features.astro` (SVG path data is presentation).
- Testimonial avatars are derived from the name in `Testimonials.astro`.
- A pricing plan's `badge` string is content; what "the highlighted plan" *looks* like is
  decided by `Pricing.astro`.

---

## Lead Capture & Tracking (non-negotiable)

Every landing page ships ready to measure conversions. The contract is implemented once in
`src/lib/` and must not be re-implemented, bypassed, or weakened per client.

### The rules

1. `generate_lead` is pushed to `window.dataLayer` **only after the server has accepted the
   submission**. Never on click, never on validation, never optimistically.
2. **No personal or sensitive data ever reaches the data layer.** Names, emails, phone
   numbers, messages and form answers travel in the private POST to `/api/lead` only. For
   dental and medical clients those answers may also be protected health information; Google
   prohibits sending PII to Analytics and warns healthcare organisations against transmitting
   sensitive health data.
3. Advertising click IDs are captured and preserved: `gclid`, `gbraid`, `wbraid` (Google),
   `fbclid` (Meta), `msclkid` (Microsoft), `ttclid` (TikTok).
4. The GA4 `client_id` and `session_id` are included.
5. Click IDs survive navigation via first-party storage (90-day TTL).
6. **Property names are identical on every site.** Anything unavailable is `null` — never
   `undefined`, never omitted.

### The event

```json
{
  "event": "generate_lead",
  "event_id": "5cab07ed-0cb0-4dc2-8f93-1f97d0cddcab",
  "event_timestamp": "2026-09-11T16:30:00.000Z",
  "form_id": "consultation-form",
  "form_name": "Consultation Form",
  "form_type": "lead",
  "page_hostname": "vidadentistry.ad-pages.com",
  "page_path": "/",
  "attribution": {
    "gclid": null, "gbraid": null, "wbraid": null,
    "fbclid": null, "msclkid": null, "ttclid": null,
    "ga_client_id": "123456789.1234567890",
    "ga_session_id": "1234567890"
  }
}
```

### How to add a form

Mark the `<form>` and the shared handler does the rest — do **not** write a bespoke submit
script:

```html
<form
  id="consultation-form"
  data-js="lead-form"
  data-form-name="Consultation Form"
  data-endpoint="/api/lead"
>
  <input name="firstName" … />          <!-- `name` becomes the CRM field key -->
  <input name="company_website" … />    <!-- honeypot, hidden from people -->
  <p data-js="form-status"></p>         <!-- validation and error messages -->
  <button type="submit" data-submitting-label="Sending…">Send</button>
</form>
<div data-js="form-success" hidden>…</div>
```

`initLeadForms()` in `Layout.astro` wires every `form[data-js="lead-form"]` on the page, so a
new form is tracked correctly the moment it renders. `LeadForm.astro` and the email capture in
`CTA.astro` both use it — copy either as a starting point.

### The moving parts

| File | Responsibility |
| :--- | :--- |
| `src/lib/tracking.ts` | Click ID capture and storage, GA4 lookups, the `generate_lead` push, the runtime PII filter |
| `src/lib/lead-form.ts` | The one submit handler every form shares: POST, check the response, then track |
| `src/pages/api/lead.ts` | Edge endpoint — validates, forwards to the CRM, answers `{ ok: true }` |
| `src/config/google-tag.ts` | The client's GTM container ID and GA4 Measurement ID (committed, not `.env`) |
| `src/layouts/Layout.astro` | Loads GTM or gtag.js, calls `initTracking()` then `initLeadForms()` |

### Things that will break the contract

- **Pushing `generate_lead` yourself.** Use `pushTrackingEvent` — it builds the envelope and
  strips PII. A raw `dataLayer.push` has neither safeguard.
- **Widening `TrackingEventData`.** It carries `form_id`, `form_name`, `form_type` and nothing
  else, on purpose. If you want to add a field, first prove it is not a form answer.
- **Tracking before the response.** The push belongs after
  `if (!response.ok || result.ok !== true) throw …`, never before it.
- **Letting a tracking failure fail the form.** Everything in `tracking.ts` degrades to `null`
  and swallows its own errors. Keep it that way.
- **Shipping without `CRM_WEBHOOK_URL`.** Until it is set, `/api/lead` accepts submissions and
  logs a warning without delivering them anywhere. Set it before launch.

### Consent

`hasStorageConsent()` in `src/lib/tracking.ts` gates first-party storage. It treats consent as
granted unless a CMP sets `window.__cmpTrackingConsent = false`. For any client that needs
opt-in consent, wire it to their platform (for Google Consent Mode, check `analytics_storage`)
and switch the default to `false`.

---

## File Modification Rules

| User Intent | Primary Action | Target File(s) |
| :--- | :--- | :--- |
| **Copy / Text Updates** | Edit text primitives | `src/data/page-config.ts` |
| **Layout / Design Changes** | Edit HTML structure & Tailwind classes | `src/components/sections/*.astro` |
| **Add/Remove Sections** | Update section list in `index.astro` and construct section component | `src/pages/index.astro` & `src/components/sections/*.astro` |
| **Global Shell / Head Tags** | Update main frame, meta tags, header, footer, and global fonts | `src/layouts/Layout.astro` |
| **Global Styling & Theme** | Edit design tokens & font families | `src/styles/global.css` |
| **Reusable UI Primitives** | Edit button/card/container variants | `src/components/base/*.astro` |
| **Form Fields / Form Copy** | Edit the field list and labels | `src/data/page-config.ts` (`leadForm`) |
| **Form Layout** | Edit the grid, spacing and field rendering | `src/components/sections/LeadForm.astro` |
| **CRM Delivery / Validation** | Edit the endpoint | `src/pages/api/lead.ts` |
| **Tracking Behaviour** | Edit the shared contract — rarely, and never per client | `src/lib/tracking.ts`, `src/lib/lead-form.ts` |
| **Google Tag (GA4 / GTM IDs)** | Set the client's tag IDs | `src/config/google-tag.ts` |
| **CRM Credentials** | Edit environment variables / Wrangler secrets | `.env` (see `.env.example`) |

---

## Workflow Guide

### 1. Receiving Design Requests

- Infer or ask for the overall design direction (e.g. modern dark SaaS, bold consumer
  product, minimalist tech stack).
- If the request asks to move or re-align elements ("put the text on the right", "make it a
  4-column grid"), update the corresponding `.astro` section file.
- If the request asks to update titles, subtext, or feature points, update `page-config.ts`.
- Re-theming the whole page is usually a `global.css` token change, not a sweep of every
  section. Change `--color-brand` once rather than editing 40 class names.

### 2. Vanilla JS Behavior

- Write standard client scripts inside `<script>` tags in `.astro` files. Astro bundles
  them as ES modules; no `is:inline` is needed unless the code must run before paint.
- Attach event listeners to scoped IDs or data attributes (`data-js="..."`).
- Use standard Web APIs (`IntersectionObserver`, `fetch`, DOM events).
- Anything hidden by JS must be visible without it. The reveal-on-scroll styles are scoped
  to the `.js` class that `Layout.astro` sets before first paint, so content still renders
  when scripts fail.

### 3. Adding a Section

1. Add its copy to `src/data/page-config.ts` as a new named export.
2. Create `src/components/sections/YourSection.astro`, importing that export.
3. Import and place the component in `src/pages/index.astro`.
4. Add a nav link in `page-config.ts` if it should be reachable from the header.
5. If the section contains a form, follow the markup contract in **Lead Capture &
   Tracking** — never write a bespoke submit handler.

---

## Theming

`src/styles/global.css` is the single source of truth. Its `@theme` block defines every
design token, and Tailwind generates both the utilities and matching CSS variables:

| Token | Utilities | Also available as |
| :--- | :--- | :--- |
| `--color-brand` | `bg-brand`, `text-brand`, `border-brand` | `var(--color-brand)` |
| `--radius-card` | `rounded-card` | `var(--radius-card)` |
| `--shadow-lift` | `shadow-lift` | `var(--shadow-lift)` |
| `--ease-out-soft` | `ease-out-soft` | `var(--ease-out-soft)` |
| `--spacing-header` | `h-header`, `pt-header`, `top-header` | `var(--spacing-header)` |

Semantic names (`bg`, `surface`, `border`, `muted`, `brand`, `accent`) are used everywhere
instead of raw palette values, so a rebrand is an edit to the `@theme` block alone.

Font families are requested in `src/layouts/Layout.astro` and named in `--font-sans` /
`--font-display`. Change both together.

`tailwind.config.mjs` is loaded via `@config` and is only for content globs and plugins —
do not duplicate design tokens there.

---

## Commands

```bash
nvm use            # Node 22, from .nvmrc
npm ci             # install exactly what package-lock.json lists
cp .env.example .env   # then fill in the client's CRM value
                       # (GA4 / GTM IDs go in src/config/google-tag.ts)
npm run dev        # local dev server
npm run build      # production build to ./dist
npm run preview    # preview the built worker with Wrangler
npm run check      # astro check — type-checks .astro and .ts files
npm run deploy     # build, then wrangler deploy
npm run doctor     # Node/npm versions + confirm a single Wrangler in the tree
```

Run `npm run check` and `npm run build` before considering a change finished.

### Dependency rules

- Versions are exact and the lockfile is committed. Use `npm ci` to install. Don't run
  `npm update`, `npm audit fix`, or add `^` ranges in a client copy.
- `overrides` in `package.json` pins `@cloudflare/vite-plugin` and forces one Wrangler.
  `devDependencies.wrangler` must equal the Wrangler version that plugin version depends
  on. Change them together, following the upgrade steps in `README.md`.
- Run Wrangler only through the project (`npx wrangler`, npm scripts), never a global
  install.

---

## Cloudflare Notes

- `output: 'static'` prerenders every page. Opt a single route into on-demand rendering at
  the edge with `export const prerender = false;` — useful for a form handler in
  `src/pages/api/`.
- `wrangler.jsonc` deliberately omits `main`, `assets`, and the image/session bindings; the
  Astro adapter injects them. Add your own bindings (KV, D1, R2) there, then run
  `npm run cf-typegen` to type `Astro.locals.runtime.env`.
- Sessions are disabled in `astro.config.mjs` so the first deploy needs no KV namespace.
  Re-enable them (and create the `SESSION` namespace) if a route needs `Astro.session`.
- Images use the `compile` service: optimization happens at build time, because Cloudflare
  Workers cannot run `sharp` at runtime.
- Do not import Node built-ins in code that runs at request time.
- Read bindings and secrets with `import { env } from 'cloudflare:workers'`.
  `Astro.locals.runtime.env` was removed in Astro v6 and throws if used.
- Set the CRM destination as a secret rather than committing it:
  `npx wrangler secret put CRM_WEBHOOK_URL`.
- Adding any route with `export const prerender = false;` turns the build into a real Worker
  (`dist/server`), while every other page stays prerendered. That is why `/api/lead` exists.

---

## Gotchas

- **`backdrop-filter` creates a containing block.** A `position: fixed` descendant of an
  element with `backdrop-blur` is positioned against that element, not the viewport. The
  mobile menu in `Layout.astro` is `absolute` for exactly this reason.
- **Buttons need `shrink-0`.** Inside a flex column (pricing cards), a fixed-height button
  will otherwise be squashed when a sibling overflows.
- **Class-prop overrides.** `Button`, `Card` and `Container` merge a `class` prop onto their
  base classes without conflict resolution. To override a base utility, remove it from the
  component rather than relying on the prop winning.
- **`PUBLIC_` env vars are public.** They are inlined into the browser bundle at build time.
  Never use the prefix for anything secret.
- **The Google tag is not an env var.** GA4 and GTM IDs live in `src/config/google-tag.ts`
  and are committed with the client's site. Set `ga4MeasurementId` even when using GTM —
  `tracking.ts` needs it to read the GA4 `client_id` and `session_id`.
- **Astro blocks cross-origin POSTs.** Form-style content types from another origin get a 403
  before reaching the route. Same-origin `fetch` with `content-type: application/json` — what
  the shared handler sends — is unaffected.

---

## Project Structure

```
├── public/
│   ├── favicon.svg
│   └── images/                     # Static media assets
├── src/
│   ├── components/
│   │   ├── base/                   # Universal UI primitives
│   │   │   ├── Button.astro        # Basic visual button element
│   │   │   ├── Card.astro          # Frame wrapper element
│   │   │   └── Container.astro     # Width/padding wrapper element
│   │   │
│   │   └── sections/               # Layout & structure components
│   │       ├── Hero.astro          # Custom HTML/Tailwind hero layout
│   │       ├── Features.astro      # Custom HTML/Tailwind feature grid/flex
│   │       ├── Pricing.astro       # Custom HTML/Tailwind pricing table
│   │       ├── Testimonials.astro  # Custom HTML/Tailwind social proof
│   │       ├── LeadForm.astro      # Custom HTML/Tailwind lead capture form
│   │       └── CTA.astro           # Custom HTML/Tailwind bottom banner
│   │
│   ├── config/
│   │   └── google-tag.ts           # Client's GA4 Measurement ID & GTM container ID
│   │
│   ├── data/
│   │   └── page-config.ts          # Pure content primitives ONLY (strings & links)
│   │
│   ├── layouts/
│   │   └── Layout.astro            # Global shell, head/SEO, fonts, analytics tags
│   │
│   ├── lib/
│   │   ├── tracking.ts             # Attribution capture + generate_lead (shared contract)
│   │   └── lead-form.ts            # The submit handler every lead form uses
│   │
│   ├── pages/
│   │   ├── api/
│   │   │   └── lead.ts             # Edge endpoint: validate, forward to CRM, answer ok
│   │   └── index.astro             # Page wrapper defining section ordering
│   │
│   ├── styles/
│   │   └── global.css              # Tailwind entry, design tokens & base styles
│   │
│   └── env.d.ts                    # Types for env vars and Cloudflare bindings
│
├── .env.example                    # Per-client CRM configuration
├── .npmrc                          # save-exact + engine-strict
├── .nvmrc / .node-version          # Pins Node 22
├── .gitignore
├── CLAUDE.md                       # This file
├── astro.config.mjs                # Astro config set up with @astrojs/cloudflare
├── package.json
├── tailwind.config.mjs             # Tailwind JS config (content globs & plugins)
├── tsconfig.json
└── wrangler.jsonc                  # Cloudflare Workers deployment config
```

The `@/*` path alias maps to `src/*`.
