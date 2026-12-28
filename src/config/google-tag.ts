/**
 * ============================================================================
 * GOOGLE TAG
 * ============================================================================
 *
 * The client's Google tag ids. Fill these in per client and commit them — they
 * are public by nature (they appear in the page source of every site that uses
 * them), so they live in the repository, not in `.env`.
 *
 * - `gtmContainerId` — Google Tag Manager container, e.g. `GTM-XXXXXXX`.
 *   Optional. When set, GTM is loaded and is expected to fire the GA4
 *   configuration tag.
 * - `ga4MeasurementId` — GA4 Measurement ID, e.g. `G-XXXXXXXXXX`. Always set
 *   it, even when using GTM: `src/lib/tracking.ts` needs it to read the GA4
 *   `client_id` and `session_id` for the `generate_lead` event. When GTM is
 *   not set, gtag.js is loaded directly with this id.
 *
 * Leave a value as `''` if the client does not have it. Forms still submit and
 * `generate_lead` still fires; the GA4 identifiers are reported as `null`.
 */
export const googleTag = {
  gtmContainerId: '',
  ga4MeasurementId: '',
};
