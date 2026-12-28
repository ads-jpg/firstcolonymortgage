/// <reference types="astro/client" />

interface ImportMetaEnv {
  /**
   * Build-time fallback for the CRM destination. Prefer a Wrangler secret,
   * which arrives on `Astro.locals.runtime.env` and is never bundled.
   */
  readonly CRM_WEBHOOK_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/**
 * Cloudflare bindings and secrets, reached with
 * `import { env } from 'cloudflare:workers'`.
 *
 * Running `npm run cf-typegen` generates a richer `worker-configuration.d.ts`
 * from `wrangler.jsonc`; this declaration covers the values the template uses
 * so the project type-checks before that file exists.
 */
declare module 'cloudflare:workers' {
  export const env: {
    /** Destination the lead endpoint forwards submissions to. Set as a secret. */
    CRM_WEBHOOK_URL?: string;
    [key: string]: unknown;
  };
}
