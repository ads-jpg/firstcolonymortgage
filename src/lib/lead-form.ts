/**
 * ============================================================================
 * LEAD FORM SUBMISSION
 * ============================================================================
 *
 * One submit handler for every lead form on the site. Any `<form>` marked
 * `data-js="lead-form"` is wired automatically — including forms added later
 * for a new client — so no section has to re-implement the tracking contract
 * and none of them can get it subtly wrong.
 *
 * Markup contract:
 *
 *   <form id="consultation-form"
 *         data-js="lead-form"
 *         data-form-name="Consultation Form"
 *         data-endpoint="/api/lead">        <!-- optional, defaults to /api/lead -->
 *     …inputs…                              <!-- `name` becomes the CRM key -->
 *     <input name="company_website" … >     <!-- honeypot, hidden from people -->
 *     <p data-js="form-status"></p>         <!-- validation + error messages -->
 *     <div data-js="form-success" hidden>…</div>
 *     <button type="submit"
 *             data-submitting-label="Sending…">Send</button>
 *   </form>
 *
 * The order of operations is the whole point: the server answers first, and
 * only a genuine `{ ok: true }` produces a `generate_lead` event.
 */
import { collectAttribution, pushTrackingEvent } from './tracking';

const DEFAULT_ENDPOINT = '/api/lead';
const DEFAULT_ERROR = 'Something went wrong. Please try again.';

interface LeadResponse {
  ok?: boolean;
  error?: string;
}

type StatusTone = 'error' | 'success' | 'neutral';

function setStatus(form: HTMLFormElement, text: string, tone: StatusTone): void {
  const status = form.querySelector<HTMLElement>('[data-js="form-status"]');
  if (!status) return;

  const resolved: StatusTone = text === '' ? 'neutral' : tone;

  status.textContent = text;
  status.classList.toggle('text-danger', resolved === 'error');
  status.classList.toggle('text-success', resolved === 'success');
  status.classList.toggle('text-subtle', resolved === 'neutral');
}

function setBusy(form: HTMLFormElement, busy: boolean): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!button) return;

  button.disabled = busy;

  const busyLabel = button.dataset.submittingLabel;
  if (!busyLabel) return;

  if (busy) {
    button.dataset.idleLabel ??= button.textContent ?? '';
    button.textContent = busyLabel;
  } else if (button.dataset.idleLabel) {
    button.textContent = button.dataset.idleLabel;
  }
}

/** Every named input becomes a CRM field. Unchecked checkboxes are omitted. */
function collectFields(form: HTMLFormElement): Record<string, string> {
  const fields: Record<string, string> = {};

  for (const [key, value] of new FormData(form).entries()) {
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed) fields[key] = trimmed;
  }

  return fields;
}

function showSuccess(form: HTMLFormElement): void {
  const success = form.parentElement?.querySelector<HTMLElement>('[data-js="form-success"]');

  form.reset();

  if (!success) {
    // No dedicated success panel — fall back to the status line.
    setStatus(form, form.dataset.successMessage ?? 'Thanks — we will be in touch.', 'success');
    return;
  }

  form.hidden = true;
  success.hidden = false;
  // Move focus so screen readers announce the outcome.
  success.setAttribute('tabindex', '-1');
  success.focus();
}

function wire(form: HTMLFormElement): void {
  let submitting = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;

    // `novalidate` on the form keeps the browser from showing native bubbles,
    // but the constraints themselves are still worth checking.
    if (!form.checkValidity()) {
      setStatus(form, form.dataset.invalidMessage ?? 'Please complete the required fields.', 'error');
      form.querySelector<HTMLInputElement>(':invalid')?.focus();
      return;
    }

    submitting = true;
    setBusy(form, true);
    setStatus(form, '', 'neutral');

    try {
      const submission = {
        form_id: form.id || form.dataset.formName || 'lead-form',
        form_name: form.dataset.formName || 'Lead Form',
        // Personal answers go to the server only. The same identifiers are
        // attached here so the CRM can reconcile the lead with ad platforms.
        fields: collectFields(form),
        attribution: await collectAttribution(),
      };

      const response = await fetch(form.dataset.endpoint || DEFAULT_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(submission),
      });

      const result = (await response.json().catch(() => ({}))) as LeadResponse;

      if (!response.ok || result.ok !== true) {
        throw new Error(result.error || String(response.status));
      }

      // Only now is this a lead.
      await pushTrackingEvent('generate_lead', {
        form_id: form.id || form.dataset.formName || 'lead-form',
        form_name: form.dataset.formName || 'Lead Form',
        form_type: 'lead',
      });

      showSuccess(form);
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : DEFAULT_ERROR;
      // Surface the server's own wording when it gave one, otherwise stay generic.
      setStatus(form, /^\d+$/.test(message) ? (form.dataset.errorMessage ?? DEFAULT_ERROR) : message, 'error');
    } finally {
      submitting = false;
      setBusy(form, false);
    }
  });
}

/** Wires every lead form on the page. Safe to call once per page load. */
export function initLeadForms(): void {
  document.querySelectorAll<HTMLFormElement>('form[data-js="lead-form"]').forEach(wire);
}
