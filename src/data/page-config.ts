/**
 * ============================================================================
 * PAGE CONTENT
 * ============================================================================
 *
 * This file is the CONTENT layer. It holds raw copy, media paths, and links —
 * nothing else.
 *
 *  ALLOWED      Headlines, body copy, labels, prices, alt text, hrefs, image
 *               and video paths, ordered arrays of the above.
 *
 *  PROHIBITED   CSS class strings, Tailwind utilities, colours, spacing,
 *               column counts, alignment, variant names ("dark", "split",
 *               "wide"), or booleans that switch layout on and off.
 *
 * The rule of thumb: editing this file must only ever change WHAT is on the
 * page, never HOW it is arranged. Anything that answers "how should this
 * look?" belongs in `src/components/sections/*.astro`.
 *
 * Sections read from this file directly, so adding an item to an array here is
 * enough to render it — no other wiring required.
 */

/* ---------------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------------- */

/** A text label pointing somewhere. Used for nav items, buttons and footers. */
export interface Link {
  label: string;
  href: string;
}

/** An image reference. Paths are relative to `public/`. */
export interface Media {
  src: string;
  alt: string;
}

export interface Stat {
  value: string;
  label: string;
}

export interface Feature {
  title: string;
  description: string;
}

export interface PricingPlan {
  /** Stable identifier — used for DOM hooks and analytics, never for styling. */
  id: string;
  name: string;
  description: string;
  /** Price shown when monthly billing is selected. */
  priceMonthly: string;
  /** Price shown when annual billing is selected. */
  priceAnnual: string;
  /** Suffix rendered after the price, e.g. "/user / month". */
  priceSuffix: string;
  /** Optional ribbon copy. Its presence marks the plan the page leads with. */
  badge?: string;
  features: string[];
  cta: Link;
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  company: string;
}

export interface FooterColumn {
  title: string;
  links: Link[];
}

/**
 * A question the form asks.
 *
 * `name` is the key the CRM receives, and `type` / `autocomplete` are semantic
 * HTML, not styling — the section still decides how each field is laid out.
 * Anything visual (column spans, widths, ordering rules) stays in
 * `LeadForm.astro`.
 */
export interface FormField {
  name: string;
  label: string;
  placeholder: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select';
  required: boolean;
  /** Browser autofill hint, e.g. `given-name`, `email`, `tel`. */
  autocomplete?: string;
  /** Choices for `select` fields. */
  options?: string[];
}

/* ---------------------------------------------------------------------------
 * Site identity
 * ------------------------------------------------------------------------- */

export const site = {
  name: 'Northstar',
  tagline: 'Product analytics for teams that ship',
  email: 'hello@example.com',
  phone: '+1 (555) 010-4477',
  address: '2100 Market Street, San Francisco, CA',
} as const;

/* ---------------------------------------------------------------------------
 * SEO / social metadata
 * ------------------------------------------------------------------------- */

export const seo = {
  title: 'Northstar — Product analytics for teams that ship',
  description:
    'Northstar turns raw product events into decisions your whole team trusts. Ship faster with funnels, retention and session replay in one place.',
  /** 1200x630. Edit `public/images/og-image.svg` and re-export when rebranding. */
  ogImage: '/images/og-image.png',
  /** Leave empty to omit the Twitter creator tag. */
  twitterHandle: '@northstar',
  locale: 'en_US',
} as const;

/* ---------------------------------------------------------------------------
 * Navigation
 * ------------------------------------------------------------------------- */

export const nav = {
  links: [
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Customers', href: '#testimonials' },
    { label: 'Contact', href: '#lead-form' },
  ] satisfies Link[],
  signIn: { label: 'Sign in', href: '#' } satisfies Link,
  cta: { label: 'Start free', href: '#cta' } satisfies Link,
  /** Accessible label for the mobile menu button. */
  menuLabel: 'Toggle navigation menu',
};

/* ---------------------------------------------------------------------------
 * Hero
 * ------------------------------------------------------------------------- */

export const hero = {
  announcement: {
    label: 'Northstar 3.0 — session replay is here',
    href: '#',
  } satisfies Link,
  headline: 'Every product decision,',
  /** Rendered as the emphasised part of the headline. */
  headlineAccent: 'backed by evidence',
  subheadline:
    'Northstar unifies events, funnels and replays into one workspace, so your team stops arguing about the numbers and starts shipping against them.',
  primaryCta: { label: 'Start free trial', href: '#cta' } satisfies Link,
  secondaryCta: { label: 'Book a demo', href: '#' } satisfies Link,
  note: 'Free for 14 days · No credit card required',
  media: {
    src: '/images/product-preview.svg',
    alt: 'Northstar dashboard showing weekly active users, an activation funnel and a retention curve.',
  } satisfies Media,
  stats: [
    { value: '12B+', label: 'Events processed each month' },
    { value: '<40ms', label: 'Median query response' },
    { value: '4,200', label: 'Product teams onboard' },
  ] satisfies Stat[],
};

/* ---------------------------------------------------------------------------
 * Social proof strip
 * ------------------------------------------------------------------------- */

export const logos = {
  label: 'Trusted by product teams at',
  /** Rendered as wordmarks. Swap for image paths when real logos are supplied. */
  names: ['Vantage', 'Helio', 'Basepoint', 'Corvid', 'Lumen Works', 'Fieldnote'],
};

/* ---------------------------------------------------------------------------
 * Features
 * ------------------------------------------------------------------------- */

export const features = {
  eyebrow: 'The platform',
  headline: 'Everything you need to understand your product',
  subheadline:
    'Instrument once, then answer questions in seconds instead of filing a ticket and waiting a week for a dashboard.',
  items: [
    {
      title: 'Live event pipeline',
      description:
        'Stream events from web, mobile and server SDKs. Schema drift is caught before it reaches a report.',
    },
    {
      title: 'Funnels that explain themselves',
      description:
        'Every drop-off links straight to the sessions behind it, so you can watch the failure instead of guessing at it.',
    },
    {
      title: 'Cohort retention',
      description:
        'Slice retention by plan, channel or feature flag and compare any two cohorts side by side.',
    },
    {
      title: 'Session replay',
      description:
        'Privacy-first replays with automatic PII masking, indexed against every event in the timeline.',
    },
    {
      title: 'Warehouse sync',
      description:
        'Two-way sync with Snowflake, BigQuery and Postgres. Your data stays yours, in your own schema.',
    },
    {
      title: 'Alerts where you work',
      description:
        'Threshold and anomaly alerts delivered to Slack, PagerDuty or a webhook, with the chart attached.',
    },
  ] satisfies Feature[],
};

/* ---------------------------------------------------------------------------
 * Pricing
 * ------------------------------------------------------------------------- */

export const pricing = {
  eyebrow: 'Pricing',
  headline: 'Simple plans that scale with your volume',
  subheadline:
    'Start free and upgrade when your team outgrows it. Every plan includes unlimited seats and full data export.',
  billingToggle: {
    monthlyLabel: 'Monthly',
    annualLabel: 'Annual',
    savingsLabel: 'Save 20%',
  },
  plans: [
    {
      id: 'starter',
      name: 'Starter',
      description: 'For small teams validating their first product bets.',
      priceMonthly: '$0',
      priceAnnual: '$0',
      priceSuffix: 'forever',
      features: [
        'Up to 50k events per month',
        '3 months of data retention',
        'Funnels, trends and retention',
        'Community support',
      ],
      cta: { label: 'Start free', href: '#' },
    },
    {
      id: 'growth',
      name: 'Growth',
      description: 'For product teams running experiments every week.',
      priceMonthly: '$89',
      priceAnnual: '$71',
      priceSuffix: '/ month',
      badge: 'Most popular',
      features: [
        'Up to 5M events per month',
        '24 months of data retention',
        'Session replay and alerts',
        'Warehouse sync',
        'Priority email support',
      ],
      cta: { label: 'Start 14-day trial', href: '#' },
    },
    {
      id: 'scale',
      name: 'Scale',
      description: 'For organisations with compliance and volume needs.',
      priceMonthly: 'Custom',
      priceAnnual: 'Custom',
      priceSuffix: 'billed annually',
      features: [
        'Unlimited events',
        'Unlimited retention',
        'SSO, SCIM and audit logs',
        'Self-hosted or regional deployment',
        'Dedicated solutions engineer',
      ],
      cta: { label: 'Talk to sales', href: '#' },
    },
  ] satisfies PricingPlan[],
  footnote: 'All prices in USD. Volume discounts available above 50M events per month.',
};

/* ---------------------------------------------------------------------------
 * Lead form
 *
 * `formId` and `formName` are stable identifiers reported in the
 * `generate_lead` data-layer event. They are analytics identifiers, never
 * styling hooks.
 *
 * Adding a field below adds it to the form and to the CRM payload with no
 * other changes. Never add a field that collects information the client has no
 * lawful basis to hold — and remember that answers never reach analytics.
 * ------------------------------------------------------------------------- */

export const leadForm = {
  formId: 'demo-request-form',
  formName: 'Demo Request Form',
  eyebrow: 'Talk to us',
  headline: 'See Northstar on your own data',
  subheadline:
    'Tell us a little about your team and we will set up a walkthrough using a sample of your own events.',
  fields: [
    {
      name: 'firstName',
      label: 'First name',
      placeholder: 'Sam',
      type: 'text',
      required: true,
      autocomplete: 'given-name',
    },
    {
      name: 'lastName',
      label: 'Last name',
      placeholder: 'Okafor',
      type: 'text',
      required: true,
      autocomplete: 'family-name',
    },
    {
      name: 'email',
      label: 'Work email',
      placeholder: 'sam@company.com',
      type: 'email',
      required: true,
      autocomplete: 'email',
    },
    {
      name: 'phone',
      label: 'Phone',
      placeholder: '(555) 010-4477',
      type: 'tel',
      required: false,
      autocomplete: 'tel',
    },
    {
      name: 'company',
      label: 'Company',
      placeholder: 'Acme Inc.',
      type: 'text',
      required: false,
      autocomplete: 'organization',
    },
    {
      name: 'teamSize',
      label: 'Team size',
      placeholder: 'Select a range',
      type: 'select',
      required: false,
      options: ['1-10', '11-50', '51-200', '201-1,000', '1,000+'],
    },
    {
      name: 'message',
      label: 'What would you like to measure?',
      placeholder: 'We want to understand where trial users drop off before activation.',
      type: 'textarea',
      required: false,
    },
  ] satisfies FormField[],
  // A2P 10DLC SMS opt-in disclosure. Shown beside the checkbox and saved with the lead
  // exactly as written, so edit the wording here and nowhere else. Per client: use the
  // business name and the wording compliance approved.
  a2pConsentText:
    'By checking this box, I agree to receive text messages from Northstar at the phone number I provided, including replies to this request and follow-up messages. Consent is not a condition of any purchase. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help.',
  privacyNote: 'We will only use these details to respond to your request.',
  submitLabel: 'Request a walkthrough',
  submittingLabel: 'Sending…',
  successHeadline: 'Thanks — your request is in.',
  successMessage: 'A product specialist will email you within one business day.',
  errorMessage: 'Something went wrong on our end. Please try again, or email us directly.',
  requiredFieldMessage: 'Please complete the required fields.',
  highlights: [
    'A 30-minute walkthrough, not a sales pitch',
    'We load a sample of your own events',
    'Leave with a working funnel you can share',
  ],
};

/* ---------------------------------------------------------------------------
 * Testimonials
 * ------------------------------------------------------------------------- */

export const testimonials = {
  eyebrow: 'Customers',
  headline: 'Teams stopped debating the data and started shipping',
  items: [
    {
      quote:
        'We replaced three tools and a weekly analytics meeting with Northstar. Our activation rate moved 14 points in a quarter because we could finally see where people stalled.',
      name: 'Priya Raman',
      role: 'VP Product',
      company: 'Vantage',
    },
    {
      quote:
        'The warehouse sync sold it for us. Analysts keep working in SQL, PMs get self-serve funnels, and nobody maintains a second copy of the data.',
      name: 'Marcus Feld',
      role: 'Head of Data',
      company: 'Basepoint',
    },
    {
      quote:
        'Onboarding took an afternoon. The replay-to-event linking is the part the team actually uses every day — bug reports now come with the session attached.',
      name: 'Dana Whitfield',
      role: 'Staff Engineer',
      company: 'Corvid',
    },
  ] satisfies Testimonial[],
};

/* ---------------------------------------------------------------------------
 * Closing call to action
 * ------------------------------------------------------------------------- */

export const cta = {
  /** Analytics identifiers for the inline email capture, as above. */
  formId: 'cta-email-capture',
  formName: 'CTA Email Capture',
  headline: 'Find your north star metric this week',
  subheadline:
    'Connect a data source, pick the events that matter, and share your first funnel before the end of the day.',
  primaryCta: { label: 'Start free trial', href: '#' } satisfies Link,
  secondaryCta: { label: 'Talk to sales', href: '#' } satisfies Link,
  emailPlaceholder: 'you@company.com',
  emailButtonLabel: 'Get started',
  emailSubmittingLabel: 'Sending…',
  /** Shown by the client-side script after a successful submission. */
  emailSuccessMessage: "Thanks — check your inbox for a confirmation link.",
  emailErrorMessage: 'Please enter a valid work email address.',
  note: 'Free for 14 days · Cancel anytime',
};

/* ---------------------------------------------------------------------------
 * Footer
 * ------------------------------------------------------------------------- */

export const footer = {
  description:
    'Northstar is the product analytics workspace for teams who would rather ship than argue about dashboards.',
  columns: [
    {
      title: 'Product',
      links: [
        { label: 'Features', href: '#features' },
        { label: 'Pricing', href: '#pricing' },
        { label: 'Changelog', href: '#' },
        { label: 'Status', href: '#' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About', href: '#' },
        { label: 'Careers', href: '#' },
        { label: 'Blog', href: '#' },
        { label: 'Contact', href: '#' },
      ],
    },
    {
      title: 'Legal',
      links: [
        { label: 'Privacy', href: '#' },
        { label: 'Terms', href: '#' },
        { label: 'Security', href: '#' },
        { label: 'DPA', href: '#' },
      ],
    },
  ] satisfies FooterColumn[],
  social: [
    { label: 'X', href: '#' },
    { label: 'LinkedIn', href: '#' },
    { label: 'GitHub', href: '#' },
  ] satisfies Link[],
  copyright: 'Northstar Analytics, Inc. All rights reserved.',
};
