# Setting up a new reverse mortgage client

This is the standard for every reverse mortgage landing page: what each site sends to
GoHighLevel, which fields and tags must exist there, and which accounts, keys and permissions
it needs. Follow it top to bottom for a new client, so every client's contacts and
opportunities look the same and the same workflows and reports work everywhere.

> **Where the code lives.** The GoHighLevel quiz, `/api/lead`, the consent record, Email
> Awesome and the booking page are built in the client sites (`ads-jpg/tunick` is the most
> complete reference; `ads-jpg/elmer` and `ads-jpg/bertsche` match it). This template does not
> have that code yet. Until it does, start a new client from a copy of `tunick` and change the
> values marked **per client** below.

> **Rule: everything collected goes on both records.** Every value the site collects about a
> lead is written to the **contact** and to the **opportunity** (§4). The two records carry
> the same fields, so a report, workflow or conversion upload can read either one. The one
> field everything else depends on is the **Origin URL** (§4.1).

Throughout, `<slug>` is the client's short name in lower case with no spaces (`tunick`,
`elmer`, `bertsche`). It names the repo, the Worker, the subdomain and the tags.

---

## 1. Checklist

| # | Step | Where |
| :--- | :--- | :--- |
| 1 | Gather the client details (§2) | From the client |
| 2 | Create the GoHighLevel custom fields (§4) | GoHighLevel sub-account |
| 3 | Create the pipeline and stage (§5) | GoHighLevel sub-account |
| 4 | Create the Private Integration token (§6.1) | GoHighLevel sub-account |
| 5 | Get the Email Awesome key and Turnstile keys (§6.2, §6.3) | Email Awesome, Cloudflare |
| 6 | Create the repo and fill in `page-config.ts` (§7) | GitHub, code |
| 7 | Set `.env` and the Worker secrets (§8) | Code, Wrangler |
| 8 | Deploy and attach the domain (§9) | Cloudflare |
| 9 | Build the GoHighLevel workflows on the tags (§10) | GoHighLevel |
| 10 | Send a test lead and check every field (§11) | Live site, GoHighLevel |

---

## 2. What to collect from the client

| Item | Used for | Example |
| :--- | :--- | :--- |
| Name, NMLS number, company, phone, email | Header, footer, legal copy | Russell Tunick, Go Rascal Inc. |
| Licensed states | Eligibility check (`site.licensedStates`) | `['CA', 'FL', 'NY']` |
| Headshot and company logo | Header, footer, hero | PNG or SVG |
| GoHighLevel sub-account (location) id | `ghlContact.locationId` | `XaT0goumeyn5Z6elEm1Q` |
| GoHighLevel calendar widget id (optional) | Booking on `/thank-you` | `YrRtMFh8rpPakm2jiwsA` |
| Calendly link (optional) | `/book` page | `https://calendly.com/…` |
| GA4 Measurement ID | `.env` | `G-XXXXXXXXXX` |
| GTM container ID (optional) | `.env` | `GTM-XXXXXXX` |
| Meta Pixel ID (optional) | `.env` | digits only |
| Approved consent / TCPA wording | `leadForm.consentNote`, `/tcpa-policy` | Needs compliance sign-off |

The location id is in GoHighLevel under **Settings → Business Profile** (or the URL:
`app.gohighlevel.com/v2/location/<locationId>/…`).

---

## 3. What a lead sends

A finished quiz makes, in order:

1. **Contact upsert** (`POST /contacts/upsert`), matched on email/phone, so a repeat visitor
   updates their existing contact. Built-in fields: first name, last name, email, phone
   (E.164), postal code, state, source. Custom fields: every field in §4.1. That is the quiz
   answers, quote, consent record, click IDs, UTMs, GA4 IDs, Meta matching signals, user
   agent, IP and origin URL.
2. **Tags** (`POST /contacts/{id}/tags`), added separately so existing tags are never removed
   (§4.3).
3. **Consent note** (`POST /contacts/{id}/notes`): time, IP, page URL and disclosure text.
4. **Opportunity**, in the pipeline and stage from §5, named `<Full name> – <Page>`, status
   `open`. If the contact already has an open opportunity in that pipeline it is updated, not
   duplicated. Custom fields: **the same §4.1 list as the contact**, with `opportunity.` keys
   instead of `contact.` keys. Name, email, phone, ZIP and state live on the linked contact;
   the opportunity is named after the lead and linked to it.

The site answers the visitor's browser with success only after the contact is accepted.
Only then does it push `generate_lead` to the data layer (and fire Meta `Lead` if the pixel is
on). Nothing personal ever reaches the data layer.

### Server-side tagging and the origin URL

All client sites send their conversion data to **one shared Google Tag Manager server
container**. That server sends each event on to the correct Meta account (pixel / Conversions
API), and it picks the account **from the source URL of the event**. Nothing else identifies
which client an event belongs to.

So `origin_url` is the critical field. It must be:

- the full URL of the page the lead was submitted from, on the client's own domain
  (`https://<slug>.ad-pages.com/instant-quote?utm_source=…`), the same value Meta calls
  `event_source_url`;
- present on **both** the contact and the opportunity, on every lead and every booking;
- never blank, never the API URL, never the referrer. A lead with no origin URL cannot be
  routed to a Meta account, and its conversion is lost.

Routing is by **subdomain**. Every client site lives at `<slug>.ad-pages.com`, where `<slug>`
is the client's last name in lower case (`elmer.ad-pages.com`, `tunick.ad-pages.com`,
`bertsche.ad-pages.com`). The GTM server reads the hostname from the origin URL and sends the
event to the Meta account mapped to that subdomain. The page path and query string don't
affect routing. Every new client has to be added to the routing table in the GTM server
container before launch (§9).

That makes the subdomain permanent: if a site is ever moved to a different hostname,
its events stop reaching Meta until the routing table is updated.

A booking on `/book` (Calendly) does the same contact upsert, tags and opportunity, without
the quiz answers, quote or consent record.

---

## 4. GoHighLevel custom fields

Create these in the client's sub-account under **Settings → Custom Fields**. The **key** must
match exactly: the site sends fields by key and skips (and logs) any key the sub-account
doesn't have. GoHighLevel builds the key from the field name when you create the field
(`UTM Source` → `contact.utm_source`). After creating each one, check its key and fix the name
if it doesn't match.

Put them in folders so they're easy to find: **Lead Quiz**, **Lead Attribution** and
**Lead Consent**, on both the contact and the opportunity.

**Create every field twice**: once in the Contact object and once in the Opportunity object.
The field names and what goes in them are identical. Only the key prefix differs
(`contact.` or `opportunity.`).

Use **Single Line** for every field unless the table says otherwise. The site sends every value
as text.

### 4.1 Fields on both the contact and the opportunity

Fields marked **Required** must be filled on every lead. The rest are filled when the site
has the value (for example FBP and FBC only exist when the Meta pixel is on). A value the
site doesn't have is left blank, never `undefined` or `null` text.

| Field name | Contact key | Opportunity key | What goes in it |
| :--- | :--- | :--- | :--- |
| **Origin URL** | `contact.origin_url` | `opportunity.origin_url` | **Required.** Full URL of the page the lead was sent from, including the query string. Meta `event_source_url`. The GTM server routes to the Meta account by this value (§3) |
| Do you own your home? | `contact.do_you_own_your_home` | `opportunity.do_you_own_your_home` | `Yes` / `No` |
| How old is the youngest owner on the title? | `contact.how_old_is_the_youngest_owner_on_the_title` | `opportunity.how_old_is_the_youngest_owner_on_the_title` | Age, e.g. `68` |
| What is your home's estimated value? | `contact.what_is_your_homes_estimated_value` | `opportunity.what_is_your_homes_estimated_value` | Dollars, e.g. `500000` |
| What is your current mortgage balance? | `contact.what_is_your_current_mortgage_balance` | `opportunity.what_is_your_current_mortgage_balance` | Dollars, e.g. `100000` |
| Value Quote | `contact.value_quote` | `opportunity.value_quote` | Quoted funds available today, whole dollars. Single Line or Monetary |
| GCLID | `contact.gclid` | `opportunity.gclid` | Google click ID |
| GBRAID | `contact.gbraid` | `opportunity.gbraid` | Google iOS app click ID |
| WBRAID | `contact.wbraid` | `opportunity.wbraid` | Google iOS web click ID |
| FBCLID | `contact.fbclid` | `opportunity.fbclid` | Meta click ID |
| MSCLKID | `contact.msclkid` | `opportunity.msclkid` | Microsoft click ID |
| TTCLID | `contact.ttclid` | `opportunity.ttclid` | TikTok click ID |
| UTM Source | `contact.utm_source` | `opportunity.utm_source` | |
| UTM Medium | `contact.utm_medium` | `opportunity.utm_medium` | |
| UTM Campaign | `contact.utm_campaign` | `opportunity.utm_campaign` | |
| UTM Term | `contact.utm_term` | `opportunity.utm_term` | |
| UTM Content | `contact.utm_content` | `opportunity.utm_content` | |
| GA Client ID | `contact.ga_client_id` | `opportunity.ga_client_id` | GA4 `client_id`, e.g. `123456789.1234567890` |
| GA Session ID | `contact.ga_session_id` | `opportunity.ga_session_id` | GA4 `session_id` |
| FBP | `contact.fbp` | `opportunity.fbp` | Meta `_fbp` cookie |
| FBC | `contact.fbc` | `opportunity.fbc` | Meta `_fbc` cookie, or built from `fbclid` |
| User Agent | `contact.user_agent` | `opportunity.user_agent` | Visitor's browser user agent |
| IP Address | `contact.ip_address` | `opportunity.ip_address` | Visitor's IP |
| A2P Consent | `contact.a2p_consent` | `opportunity.a2p_consent` | **Required.** `Yes` when the visitor ticked the SMS consent box. A lead is rejected without it, so this is always `Yes` |
| A2P Consent Text | `contact.a2p_consent_text` | `opportunity.a2p_consent_text` | **Required.** The exact SMS opt-in wording shown next to the box. **Multi Line** |
| Consent Timestamp | `contact.consent_timestamp` | `opportunity.consent_timestamp` | ISO 8601 UTC, e.g. `2026-12-17T15:04:05Z` |
| Consent IP | `contact.consent_ip` | `opportunity.consent_ip` | Visitor's IP when they consented |
| Consent Page URL | `contact.consent_page_url` | `opportunity.consent_page_url` | Full URL the quiz was sent from |
| Consent Text | `contact.consent_text` | `opportunity.consent_text` | The exact disclosure shown, plus the policy link. **Multi Line** |

Every key follows the same pattern: `contact.<name>` and `opportunity.<name>`. There are no
exceptions.

Older client sites (`tunick`, `elmer`, `bertsche`) were built with `contact.gclid_id`. Those
sites' code (`attributionFieldKeys`) and their sub-accounts have to be moved to
`contact.gclid` together, or Google click IDs stop reaching the contact.

Use **Single Line** for every field except Consent Text and A2P Consent Text (**Multi Line**) and, optionally,
Value Quote (**Monetary**).

**A2P consent.** The SMS opt-in box on the form (`name="a2p_consent"`) must start **unticked**
and be required. Carriers reject a pre-ticked box, and consent only counts if the visitor ticks
it themselves. The site (`/api/lead`) rejects any lead without it. The wording lives in
`leadForm.a2pConsentText` in `page-config.ts`; use the wording compliance approved for the
client, naming the client's business, and use the same text in the A2P campaign registration.
`A2P Consent Text` stores what was shown at the moment of consent, so it stays correct even
if the wording changes later. It is separate from Consent Text above, which holds the general
disclosure.

**Origin URL and Consent Page URL are different fields.** Origin URL is where the lead came
from and is what Meta and the GTM server use. Consent Page URL is the page that showed the
consent wording, kept as the compliance record. They are usually the same page, but fill in
both.

### 4.2 Built-in fields (no custom field needed)

| Information | Where it lives |
| :--- | :--- |
| First name, last name, email, phone (E.164), ZIP, state | Built-in fields on the **contact** |
| Source | Contact source (§4.4) |
| Opportunity name | `<Full name> – <Page>` |
| Pipeline, stage, status | `Creekside Leads` / `New Lead` / `open` (§5) |
| Linked contact | The opportunity is attached to the contact |

The opportunity doesn't get its own copy of name, email or phone: it is linked to the
contact, which has them. Everything else the site collects is in §4.1 on both records.

These fields are what offline-conversion uploads (Google Ads, Meta Conversions API) and the
GTM server read, so keep every one of them on every client even if the client doesn't run
those ads yet.

### 4.3 Tags

Tags are created automatically the first time they're added; you don't need to make them
first.

| Tag | Added when |
| :--- | :--- |
| `<slug>-landing-page` | Every quiz lead and every booking |
| `<slug>-lp-<page>` | Every quiz lead: the page it came from (`/` → `<slug>-lp-home`, `/instant-quote` → `<slug>-lp-instant-quote`) |
| `<slug>-booked-call` | Bookings on `/book` |

### 4.4 Contact source

| Path | Source |
| :--- | :--- |
| Quiz | `<Client> Landing Page` (e.g. `Tunick Landing Page`) |
| `/book` | `<Client> Landing Page – Booked Call` |

---

## 5. Pipeline and stage

| Setting | Standard value | In code |
| :--- | :--- | :--- |
| Pipeline | `Creekside Leads` | `ghlOpportunity.pipelineName` |
| Stage new leads start in | `New Lead` | `ghlOpportunity.stageName` |
| Stage bookings start in | `New Lead` | `ghlBooking.stageName` |

Create the pipeline under **Opportunities → Pipelines** if the sub-account doesn't have it.
Names are matched without regard to case, but otherwise exactly. If either is missing the
contact is still created, but the opportunity isn't, and the Worker logs
`No pipeline named …` (or `No stage named …`).

Bertsche uses an existing `Equity Wealth Pipeline` instead. Use the standard name for new
clients unless the client already works from another pipeline.

---

## 6. Accounts, API keys and permissions

### 6.1 GoHighLevel Private Integration token (required)

In the client's sub-account: **Settings → Private Integrations → Create new integration**.
Name it `<slug> landing page`. Give it these scopes and nothing more:

| Scope | Shown as | Why the site needs it |
| :--- | :--- | :--- |
| `contacts.write` | Edit Contacts | Upsert the contact, add tags, add the consent note |
| `contacts.readonly` | View Contacts | Contact lookups during upsert |
| `opportunities.write` | Edit Opportunities | Create or update the opportunity |
| `opportunities.readonly` | View Opportunities | Find the pipeline/stage by name, find an existing open opportunity |
| `locations/customFields.readonly` | View Custom Fields | Turn field keys into field ids |

Copy the token when it's shown (GoHighLevel shows it once) and store it only as the
`GHL_API_TOKEN` Worker secret (§8). It is tied to that one sub-account: each client needs
their own. Never put it in `page-config.ts`, `.env`, a `PUBLIC_` variable or a commit.

The comments in the client repos' `src/env.d.ts` and `.dev.vars.example` list only two scopes.
That list is out of date; the table above is what the code calls.

If a lead fails with `401` or `403` in the Worker logs, a scope is missing or the token was
rotated.

### 6.2 Email Awesome API key (recommended)

From the Email Awesome dashboard, create an API key and store it as the
`EMAIL_AWESOME_API_KEY` secret. One key can be shared across clients; the usage is billed to
that account.

Nothing needs to be configured in Email Awesome itself: the site passes its own callback URL
(`https://<domain>/api/email-validation-callback`) with each check, and the Worker
creates the `EMAIL_CHECKS` D1 database on first deploy.

Without the key, email checking is skipped and every lead goes through.

### 6.3 Cloudflare Turnstile (optional bot check)

Cloudflare dashboard → **Turnstile → Add widget**. Add the site's hostname(s), mode
**Managed**. You get two keys:

| Key | Goes in |
| :--- | :--- |
| Site key | `PUBLIC_TURNSTILE_SITE_KEY` in `.env` (public, built into the page) |
| Secret key | `TURNSTILE_SECRET_KEY` Worker secret |

Set both or neither. The secret without the site key rejects every lead.

### 6.4 Cloudflare account (required)

You deploy with `npx wrangler login` as a user who can edit Workers and D1 on the Creekside
Cloudflare account. If deploys ever run from CI, use a Cloudflare API token with **Workers
Scripts: Edit**, **D1: Edit** and **Account Settings: Read**, scoped to that account.

### 6.5 Analytics IDs (public, not secret)

| Value | Goes in | Notes |
| :--- | :--- | :--- |
| GA4 Measurement ID | `PUBLIC_GA4_MEASUREMENT_ID` | Set it even with GTM: it's how `ga_client_id` / `ga_session_id` are read |
| GTM container ID | `PUBLIC_GTM_CONTAINER_ID` | Optional. If set, GTM must fire the GA4 config tag |
| Meta Pixel ID | `PUBLIC_META_PIXEL_ID` | Optional. Loads the pixel and fires a PII-free `Lead` |

### 6.6 Summary

| Name | Kind | Required | Set with |
| :--- | :--- | :--- | :--- |
| `GHL_API_TOKEN` | Secret | Yes | `npx wrangler secret put GHL_API_TOKEN` |
| `EMAIL_AWESOME_API_KEY` | Secret | Recommended | `npx wrangler secret put EMAIL_AWESOME_API_KEY` |
| `TURNSTILE_SECRET_KEY` | Secret | Optional (with site key) | `npx wrangler secret put TURNSTILE_SECRET_KEY` |
| `PUBLIC_GA4_MEASUREMENT_ID` | Public, `.env` | Yes | `.env` |
| `PUBLIC_GTM_CONTAINER_ID` | Public, `.env` | Optional | `.env` |
| `PUBLIC_META_PIXEL_ID` | Public, `.env` | Optional | `.env` |
| `PUBLIC_TURNSTILE_SITE_KEY` | Public, `.env` | Optional (with secret) | `.env` |
| `EMAIL_CHECKS` | D1 binding | Yes | `wrangler.jsonc`, created on deploy |

For local development the three secrets go in `.dev.vars` (git-ignored), copied from
`.dev.vars.example`.

---

## 7. The code: what to change per client

Create the repo `ads-jpg/<slug>` from the reference site. In `src/data/page-config.ts`:

| Setting | Value |
| :--- | :--- |
| `site` | Client name, NMLS, company, phone, email, headshot, logo, `licensedStates` |
| `ghlContact.locationId` | Client's sub-account id |
| `ghlContact.source` | `<Client> Landing Page` |
| `ghlContact.tags` | `['<slug>-landing-page']` |
| `ghlContact.pageTagPrefix` | `'<slug>-lp-'` |
| `ghlOpportunity.pipelineName` / `stageName` | `Creekside Leads` / `New Lead` (§5) |
| `ghlBooking.source` / `tags` | `<Client> Landing Page – Booked Call` / `['<slug>-landing-page', '<slug>-booked-call']` |
| `booking.calendlyUrl` | Client's Calendly link, or `''` |
| Thank-you `booking.widgetUrl` / `widgetId` | Client's GoHighLevel calendar widget, if used |
| All page copy | Client's name, photos, testimonials, FAQ |

**Do not change** per client: `customFieldKeys`, `attributionFieldKeys`, `visitorFieldKeys`,
`quoteFieldKey`, `consentFieldKeys`, the quiz field `name`s, or `eligibility` (55+,
$150,000+ home value). These are the standard. If one has to change, change it on every client
and in this file.

In `wrangler.jsonc`, set `"name": "<slug>"` and `"database_name": "<slug>-email-checks"`. Remove
any `database_id` copied from the reference site, so the deploy creates a new database.

Consent wording (`leadForm.consentNote`) and the TCPA policy (`tcpaPolicy`) are legal copy.
Use the wording compliance approved for this client, with the client's name and company, and
keep the two in step.

---

## 8. Environment and secrets

```bash
npm ci
```

```bash
cp .env.example .env
```

Fill in `.env` (§6.5, §6.3). Then set the secrets on the Worker:

```bash
npx wrangler secret put GHL_API_TOKEN
```

```bash
npx wrangler secret put EMAIL_AWESOME_API_KEY
```

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY
```

Secrets can only be set once the Worker exists. On a brand-new client, deploy once (§9), then
set them, then deploy again.

---

## 9. Build, deploy and domain

```bash
npm run check
```

```bash
npm run build
```

```bash
npm run deploy
```

Then in Cloudflare: **Workers & Pages → `<slug>` → Settings → Domains & Routes → Add custom
domain** → `<slug>.ad-pages.com`. Add the same hostname to the Turnstile widget if you use
Turnstile.

Then add the client to the routing in the shared GTM server container: the subdomain
`<slug>.ad-pages.com` mapped to the client's Meta account (pixel ID and Conversions API
access) (§3). Until that is done the client's events have nowhere to go.

---

## 10. GoHighLevel workflows

Trigger workflows on tags, not on form submissions (there is no GoHighLevel form):

| Trigger | Filter | Typical use |
| :--- | :--- | :--- |
| Contact Tag Added | `<slug>-landing-page` | New-lead follow-up (texts, emails, assign owner) |
| Contact Tag Added | `<slug>-booked-call` | Booked-call confirmation, skip the "please book" sequence |
| Contact Tag Added | `<slug>-lp-instant-quote` | Ad-landing-page variants, if they need their own sequence |

Only text or call leads the consent record covers. Leads from `/book` have no consent record
and no phone number.

---

## 11. Test before launch

Open `https://<domain>/?utm_source=test&utm_medium=test&utm_campaign=setup&gclid=TEST123`
and complete the quiz with a real email you control and an eligible age, ZIP and home value.

In GoHighLevel, check:

- [ ] The contact exists with name, email, phone (`+1…`), ZIP, state and the right Source
- [ ] All four quiz answers and Value Quote are filled in
- [ ] `contact.utm_*` = `test` / `test` / `setup`, `contact.gclid` = `TEST123`
- [ ] `contact.origin_url` is the full page URL, including `?utm_source=test&…&gclid=TEST123`
- [ ] GA client/session IDs, user agent and IP are filled in (FBP/FBC only if the Meta pixel is on)
- [ ] The four consent fields are filled in, and a consent note was added
- [ ] `contact.a2p_consent` = `Yes` and `contact.a2p_consent_text` is the exact wording on the page
- [ ] Submitting with the SMS box unticked is blocked on the page (and the box starts unticked)
- [ ] Tags `<slug>-landing-page` and `<slug>-lp-home` are on the contact
- [ ] One open opportunity in `Creekside Leads` → `New Lead`, named `<name> – Home Page`
- [ ] The opportunity has **every field the contact has** (§4.1): quiz answers, Value Quote,
  UTMs, `gclid` = `TEST123`, GA client/session IDs, user agent, IP, consent fields and
  `opportunity.origin_url`, `a2p_consent` and `a2p_consent_text` (FBP/FBC only appear if the Meta pixel is on)
- [ ] `contact.origin_url` and `opportunity.origin_url` are identical
- [ ] The tag workflows fired

In GTM preview or GA4 DebugView, check that `generate_lead` fired once, after the success
screen, with no name, email, phone or answers in it.

In the GTM server container's preview, check the incoming event carries the origin URL and
that it was sent to this client's Meta account and no other.

Then run `npx wrangler tail <slug>` while sending a second test: any
`No custom field "…"` or `No opportunity custom field "…"` line means a field from §4 is missing or its key is wrong.

Delete the test contacts and opportunities when you're done.
