import DOMPurify from "dompurify";

/**
 * DOMPurify's default list of allowed URL schemes, plus `media:` for our own image references.
 * Anything else that could run code (javascript:, vbscript:, ...) is still removed.
 */
const ALLOWED_URI = /^(?:(?:https?|mailto|tel|media):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;

/** Removes scripts, event handlers and anything else that could run code from an HTML string. */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ALLOWED_URI_REGEXP: ALLOWED_URI,
  });
}
