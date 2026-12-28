/**
 * ============================================================================
 * LEAD ENDPOINT
 * ============================================================================
 *
 * Runs on demand at the edge. This is the "server accepted it" half of the
 * tracking contract: the browser only pushes `generate_lead` once this route
 * answers with `{ ok: true }`, so an abandoned or rejected submission never
 * counts as a conversion.
 *
 * Personal data arrives here and stops here. It is forwarded to the CRM and is
 * never echoed back into the data layer.
 *
 * Edge constraints: no Node built-ins, no native dependencies.
 */
import type { APIRoute } from 'astro';
// Cloudflare bindings and secrets. `Astro.locals.runtime.env` was removed in
// Astro v6; this is the supported way to reach them at the edge.
import { env } from 'cloudflare:workers';

export const prerender = false;

/** Reject obviously oversized bodies before parsing them. */
const MAX_BODY_BYTES = 32 * 1024;
const MAX_FIELD_LENGTH = 5000;

interface LeadSubmission {
  form_id?: unknown;
  form_name?: unknown;
  fields?: unknown;
  attribution?: unknown;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const asString = (value: unknown): string =>
  typeof value === 'string' ? value.slice(0, MAX_FIELD_LENGTH).trim() : '';

/** Flattens the submitted fields to trimmed strings; drops anything else. */
function normaliseFields(input: unknown): Record<string, string> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};

  const fields: Record<string, string> = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      const normalised = asString(String(value));
      if (normalised) fields[key] = normalised;
    }
  }
  return fields;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** At least one way to contact the lead has to be present and well-formed. */
function validate(fields: Record<string, string>): string | null {
  const email = fields.email ?? '';
  const phone = fields.phone ?? '';

  if (!email && !phone) return 'Please provide an email address or a phone number.';
  if (email && !EMAIL_PATTERN.test(email)) return 'Please enter a valid email address.';
  if (phone && phone.replace(/\D/g, '').length < 7) return 'Please enter a valid phone number.';

  return null;
}

export const POST: APIRoute = async ({ request }) => {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ ok: false, error: 'Expected a JSON body.' }, 415);
  }

  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Submission too large.' }, 413);
  }

  let payload: LeadSubmission;
  try {
    payload = (await request.json()) as LeadSubmission;
  } catch {
    return json({ ok: false, error: 'Could not read the submission.' }, 400);
  }

  const fields = normaliseFields(payload.fields);

  // Honeypot: a field real people never see and never fill. Answer as if the
  // submission succeeded so bots get no signal, but forward nothing.
  if (fields.company_website) {
    return json({ ok: true, delivery: 'discarded' });
  }

  // A2P: no ticked consent box, no lead. The browser enforces this too, but a
  // request that skips the page must not be able to skip consent.
  if (fields.a2p_consent !== 'Yes') {
    return json({ ok: false, error: 'Please agree to be contacted to continue.' }, 400);
  }

  const validationError = validate(fields);
  if (validationError) {
    return json({ ok: false, error: validationError }, 400);
  }

  const lead = {
    form_id: asString(payload.form_id) || 'lead-form',
    form_name: asString(payload.form_name) || 'Lead Form',
    submitted_at: new Date().toISOString(),
    page_url: request.headers.get('referer') ?? null,
    user_agent: request.headers.get('user-agent') ?? null,
    // Click ids and GA4 ids travel with the lead so the CRM can reconcile it
    // with the ad platforms and with offline conversion imports.
    attribution: payload.attribution ?? null,
    fields,
  };

  const endpoint = env.CRM_WEBHOOK_URL || import.meta.env.CRM_WEBHOOK_URL;

  if (!endpoint) {
    // The template stays usable before a CRM is connected, but this must not
    // ship to a client unnoticed.
    console.warn(
      '[lead] CRM_WEBHOOK_URL is not set — the submission was accepted but not delivered. ' +
        'Set it before launch or leads will be silently dropped.',
    );
    return json({ ok: true, delivery: 'unconfigured' });
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(lead),
    });

    if (!response.ok) {
      console.error(`[lead] CRM rejected the submission: ${response.status}`);
      return json({ ok: false, error: 'We could not save your details. Please try again.' }, 502);
    }
  } catch (error) {
    console.error('[lead] CRM request failed', error);
    return json({ ok: false, error: 'We could not save your details. Please try again.' }, 502);
  }

  return json({ ok: true, delivery: 'forwarded' });
};

/** Anything other than POST is a mistake worth surfacing. */
export const ALL: APIRoute = () => json({ ok: false, error: 'Method not allowed.' }, 405);
