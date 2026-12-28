/**
 * ============================================================================
 * STANDARD FORM TRACKING
 * ============================================================================
 *
 * One implementation of the agency's lead-tracking contract, shared by every
 * form on every landing page. Do not fork this per client — only the GA4 /
 * GTM ids change, and those come from `src/config/google-tag.ts`.
 *
 * The contract:
 *
 *  1. `generate_lead` is pushed to `window.dataLayer` ONLY after the server has
 *     accepted the submission.
 *  2. No personal or sensitive answers ever reach the data layer. PII travels
 *     in the private form POST only. `pushTrackingEvent` strips known PII keys
 *     at runtime as a backstop.
 *  3. Advertising click ids are captured and preserved: gclid, gbraid, wbraid,
 *     fbclid, msclkid, ttclid.
 *  4. The GA4 `client_id` and `session_id` are included.
 *  5. Click ids survive navigation via first-party storage (90 days).
 *  6. Property names are identical on every site; anything unavailable is
 *     `null`, never `undefined` and never omitted.
 *
 * Tracking must never prevent a form from working: every failure path here
 * degrades to `null` rather than throwing.
 */

import { googleTag } from '@/config/google-tag';

/** GA4 Measurement ID, e.g. `G-XXXXXXXXXX`. Set per client in `src/config/google-tag.ts`. */
const GA4_MEASUREMENT_ID = googleTag.ga4MeasurementId.trim();

const CLICK_ID_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'ttclid'] as const;

const ATTRIBUTION_STORAGE_KEY = 'cmp_attribution_v1';
const ATTRIBUTION_TTL = 90 * 24 * 60 * 60 * 1000;

/** How long to wait for GA4 to answer a `gtag('get', ...)` call. */
const GOOGLE_VALUE_TIMEOUT = 2000;

/** Click id values are attacker-controlled URL input; cap their length. */
const MAX_CLICK_ID_LENGTH = 500;

export type ClickIdKey = (typeof CLICK_ID_KEYS)[number];

export type ClickIds = { [K in ClickIdKey]: string | null };

export type Attribution = ClickIds & {
  ga_client_id: string | null;
  ga_session_id: string | null;
};

/**
 * The only fields a tracking event may carry alongside the standard envelope.
 * Deliberately narrow: if you find yourself wanting to widen it, check that
 * what you are adding is not a form answer.
 */
export type TrackingEventData = {
  form_id: string;
  form_name: string;
  form_type: string;
};

export type TrackingEvent = TrackingEventData & {
  event: string;
  event_id: string;
  event_timestamp: string;
  page_hostname: string;
  page_path: string;
  attribution: Attribution;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    /**
     * Set to `false` by a consent platform to stop attribution being written to
     * browser storage. Unset is treated as granted — override
     * `hasStorageConsent` below if the client needs opt-in rather than opt-out.
     */
    __cmpTrackingConsent?: boolean;
  }
}

/* ---------------------------------------------------------------------------
 * Consent
 * ------------------------------------------------------------------------- */

/**
 * Gate for first-party storage. Click ids found in the current URL are still
 * used in-memory for that page view; only persistence is withheld.
 *
 * Wire this to the client's CMP — for Google Consent Mode, check that
 * `analytics_storage` is granted — and switch the default to `false` for any
 * site that needs opt-in consent.
 */
function hasStorageConsent(): boolean {
  return window.__cmpTrackingConsent !== false;
}

/* ---------------------------------------------------------------------------
 * PII backstop
 * ------------------------------------------------------------------------- */

/**
 * Keys that must never appear in the data layer. Matching ignores case and
 * separators, so `firstName`, `first_name` and `First-Name` are all caught.
 *
 * For dental and medical clients, form answers can also be protected health
 * information. Google prohibits sending PII to Analytics and warns healthcare
 * organisations against transmitting sensitive health data, so this list is a
 * safety net, not a licence to pass answers through.
 */
const FORBIDDEN_EVENT_KEYS = new Set(
  [
    // From the standard implementation brief.
    'firstName',
    'lastName',
    'email',
    'phone',
    'additionalInformation',
    'smileGoals',
    'interestedIn',
    'missingTeeth',
    'southernCalifornia',
    'language',
    'disclaimerAccepted',
    'promotionalConsent',
    'consentText',
    // Common variants worth guarding against.
    'name',
    'fullName',
    'emailAddress',
    'phoneNumber',
    'tel',
    'mobile',
    'address',
    'street',
    'city',
    'zip',
    'postalCode',
    'message',
    'comments',
    'notes',
    'dob',
    'dateOfBirth',
    'ssn',
    'insurance',
    'symptoms',
    'treatment',
  ].map(normaliseKey),
);

function normaliseKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Removes forbidden keys from event data before it reaches the data layer and
 * warns loudly, because a leak here is a privacy incident rather than a bug.
 */
function stripPii(data: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  const removed: string[] = [];

  for (const [key, value] of Object.entries(data)) {
    if (FORBIDDEN_EVENT_KEYS.has(normaliseKey(key))) {
      removed.push(key);
      continue;
    }
    // Nested objects are the other way PII sneaks in.
    safe[key] = value !== null && typeof value === 'object' && !Array.isArray(value)
      ? stripPii(value as Record<string, unknown>)
      : value;
  }

  if (removed.length > 0) {
    console.warn(
      `[tracking] Blocked PII keys from the data layer: ${removed.join(', ')}. ` +
        'Personal data belongs in the form POST, never in dataLayer.',
    );
  }

  return safe;
}

/* ---------------------------------------------------------------------------
 * Click id capture
 * ------------------------------------------------------------------------- */

function emptyClickIds(): ClickIds {
  return Object.fromEntries(CLICK_ID_KEYS.map((key) => [key, null])) as ClickIds;
}

/**
 * Reads click ids from the current URL, merges them over anything already
 * stored, and persists the result so later pages in the session keep them.
 */
function captureClickIds(): ClickIds {
  const ids = emptyClickIds();
  const consented = hasStorageConsent();

  if (consented) {
    try {
      const stored = JSON.parse(localStorage.getItem(ATTRIBUTION_STORAGE_KEY) || '{}');
      if (stored.expires_at > Date.now()) {
        for (const key of CLICK_ID_KEYS) {
          ids[key] = stored[key] || null;
        }
      }
    } catch {
      // Continue with empty values if storage is unavailable.
    }
  }

  const params = new URLSearchParams(window.location.search);
  let foundNewId = false;

  for (const key of CLICK_ID_KEYS) {
    const value = params.get(key);
    if (value) {
      ids[key] = value.slice(0, MAX_CLICK_ID_LENGTH);
      foundNewId = true;
    }
  }

  if (foundNewId && consented) {
    try {
      localStorage.setItem(
        ATTRIBUTION_STORAGE_KEY,
        JSON.stringify({ ...ids, expires_at: Date.now() + ATTRIBUTION_TTL }),
      );
    } catch {
      // Tracking should never prevent the form from working.
    }
  }

  return ids;
}

/* ---------------------------------------------------------------------------
 * GA4 identifiers
 * ------------------------------------------------------------------------- */

/**
 * Retrieves a GA4 field through the officially supported `gtag('get', ...)`
 * API. Resolves to `null` if the tag is absent or slow, so a missing GA4
 * container can never block a submission.
 */
function getGoogleValue(fieldName: string): Promise<string | null> {
  return new Promise((resolve) => {
    let finished = false;

    const finish = (value: unknown) => {
      if (finished) return;
      finished = true;
      resolve(value ? String(value) : null);
    };

    if (!GA4_MEASUREMENT_ID) {
      finish(null);
      return;
    }

    const timeout = window.setTimeout(() => finish(null), GOOGLE_VALUE_TIMEOUT);

    try {
      window.dataLayer = window.dataLayer || [];
      window.gtag =
        window.gtag ||
        function (...args: unknown[]) {
          window.dataLayer!.push(args);
        };

      window.gtag('get', GA4_MEASUREMENT_ID, fieldName, (value: unknown) => {
        window.clearTimeout(timeout);
        finish(value);
      });
    } catch {
      window.clearTimeout(timeout);
      finish(null);
    }
  });
}

/* ---------------------------------------------------------------------------
 * Public API
 * ------------------------------------------------------------------------- */

let capturedClickIds: ClickIds | null = null;
let googleIdsPromise: Promise<[string | null, string | null]> | null = null;

/**
 * Starts attribution collection. Call once, as early as possible — click ids
 * must be read before any in-page navigation can drop the query string, and
 * starting the GA4 lookups now means form submission never waits on them.
 *
 * Safe to call repeatedly; only the first call does work.
 */
export function initTracking(): void {
  if (typeof window === 'undefined') return;

  capturedClickIds ??= captureClickIds();
  googleIdsPromise ??= Promise.all([getGoogleValue('client_id'), getGoogleValue('session_id')]);
}

/**
 * The attribution block, with every property always present.
 *
 * Use this for the CRM payload too — the identifiers belong with the lead, and
 * sending them in the private POST keeps them out of analytics.
 */
export async function collectAttribution(): Promise<Attribution> {
  initTracking();

  const [gaClientId, gaSessionId] = (await googleIdsPromise) ?? [null, null];

  return {
    ...(capturedClickIds ?? emptyClickIds()),
    ga_client_id: gaClientId,
    ga_session_id: gaSessionId,
  };
}

function createEventId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    // Non-secure contexts have no randomUUID; any unique string will do.
    return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
  }
}

/**
 * Pushes a tracking event with the standard envelope.
 *
 * Call this ONLY after the server has confirmed the submission — a push before
 * the response makes every abandoned or rejected attempt look like a lead.
 */
export async function pushTrackingEvent(
  eventName: string,
  eventData: TrackingEventData,
): Promise<void> {
  try {
    const attribution = await collectAttribution();

    const event: TrackingEvent = {
      event: eventName,
      event_id: createEventId(),
      event_timestamp: new Date().toISOString(),
      ...eventData,
      page_hostname: window.location.hostname,
      page_path: window.location.pathname,
      attribution,
    };

    window.dataLayer = window.dataLayer || [];
    // Filtered on the way out so a plain-JS caller cannot bypass the guard.
    window.dataLayer.push(stripPii(event));
  } catch (error) {
    // A tracking failure must never surface as a form failure.
    console.warn('[tracking] Failed to push event', error);
  }
}
