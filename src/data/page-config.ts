/**
 * ============================================================================
 * PAGE CONTENT
 * ============================================================================
 *
 * This file is the CONTENT layer. It holds raw copy, media paths, and links —
 * nothing else. No class strings, colours, variant names or layout switches;
 * those belong in `src/components/sections/*.astro`.
 */

export interface Link {
  label: string;
  href: string;
}

/** An image reference. Paths are relative to `public/`. */
export interface Media {
  src: string;
  alt: string;
}

/**
 * A question the form asks. `name` is the key the CRM receives; `type` and
 * `autocomplete` are semantic HTML, not styling.
 */
export interface FormField {
  name: string;
  label: string;
  placeholder: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select';
  required: boolean;
  autocomplete?: string;
  options?: string[];
}

export const site = {
  name: 'First Colony Mortgage',
  phone: '385.438.4283',
  phoneHref: 'tel:+13854384283',
  logo: { src: '/images/logo.png', alt: 'First Colony Mortgage' } satisfies Media,
  logoLight: { src: '/images/logo-white.webp', alt: 'First Colony Mortgage' } satisfies Media,
} as const;

export const seo = {
  title: 'First Colony Mortgage — Putting Customers First',
  description:
    'Buying or refinancing a home? Request a mortgage quote from First Colony Mortgage.',
  ogImage: '/images/og-image.jpg',
  locale: 'en_US',
} as const;

/** The fixed tab that leads to the quote form. */
export const quoteTab = { label: 'Request a quote', href: '/instant-quote' } satisfies Link;

export const hero = {
  headline: 'Putting customers',
  /** Rendered as the emphasised part of the headline. */
  headlineAccent: 'first',
  cta: { label: 'See how', href: '/instant-quote' } satisfies Link,
  media: {
    src: '/images/hero-family.webp',
    alt: 'Two parents and their baby lying together on a knitted blanket.',
  } satisfies Media,
  mobileSrc: '/images/hero-family-mobile.webp',
};

/* `formId` and `formName` are analytics identifiers reported in `generate_lead`. */
export const leadForm = {
  formId: 'instant-quote-form',
  formName: 'Instant Quote Form',
  pageTitle: 'Instant Quote — First Colony Mortgage',
  headline: 'Get your instant quote',
  subheadline: 'Tell us a little about your plans and a loan officer will follow up with your quote.',
  fields: [
    {
      name: 'loanPurpose',
      label: 'I am looking to',
      placeholder: 'Select one',
      type: 'select',
      required: true,
      options: ['Purchase a home', 'Refinance my home'],
    },
    {
      name: 'firstName',
      label: 'First name',
      placeholder: 'First name',
      type: 'text',
      required: true,
      autocomplete: 'given-name',
    },
    {
      name: 'lastName',
      label: 'Last name',
      placeholder: 'Last name',
      type: 'text',
      required: true,
      autocomplete: 'family-name',
    },
    {
      name: 'email',
      label: 'Email',
      placeholder: 'you@example.com',
      type: 'email',
      required: true,
      autocomplete: 'email',
    },
    {
      name: 'phone',
      label: 'Phone',
      placeholder: '(801) 555-0100',
      type: 'tel',
      required: true,
      autocomplete: 'tel',
    },
    {
      name: 'zip',
      label: 'Property ZIP code',
      placeholder: 'ZIP code',
      type: 'text',
      required: false,
      autocomplete: 'postal-code',
    },
  ] satisfies FormField[],
  // A2P 10DLC SMS opt-in disclosure, saved with the lead exactly as written.
  // Replace with the wording compliance approves.
  a2pConsentText:
    'By checking this box, I agree to receive text messages from First Colony Mortgage at the phone number I provided, including replies to this request and follow-up messages. Consent is not a condition of any purchase. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help.',
  privacyNote: 'We will only use these details to respond to your request.',
  submitLabel: 'Get my quote',
  submittingLabel: 'Sending…',
  successHeadline: 'Thanks — your request is in.',
  successMessage: 'A loan officer will be in touch soon.',
  successHref: '/thank-you',
  errorMessage: 'Something went wrong on our end. Please try again, or give us a call.',
  requiredFieldMessage: 'Please complete the required fields.',
};

export const thankYou = {
  pageTitle: 'Thank You — First Colony Mortgage',
  headline: 'Thank you',
  message: 'We received your quote request. A loan officer will be in touch soon.',
  callPrompt: 'Want to talk now?',
  homeLink: { label: 'Back to home', href: '/' } satisfies Link,
  background: '/images/house-faded.webp',
};

export const footer = {
  copyright: 'First Colony Mortgage. All rights reserved.',
  /** Licensing lines (NMLS ID, Equal Housing and so on), one string per line. */
  disclosures: ['NMLS #3112', 'Licensed in all states except New York.'],
};
