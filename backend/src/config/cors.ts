import type { CorsOptions } from 'cors';

// Turns the CORS_ORIGIN setting ("https://a.com, https://b.com/") into a clean list.
// Browsers send origins without a trailing slash, so those are removed.
export function parseOrigins(value: string | undefined): string[] {
  if (!value) {
    return [];
  }
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin !== '');
}

export function buildCorsOptions(allowedOrigins: string[]): CorsOptions {
  // With no list configured, every origin is allowed. This keeps local development simple.
  if (allowedOrigins.length === 0) {
    return { origin: true };
  }
  // Otherwise only the listed origins get permission. Other browsers' requests are not
  // blocked by the server, but the browser will refuse to hand the response to their page.
  return { origin: allowedOrigins };
}