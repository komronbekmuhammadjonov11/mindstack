import DOMPurify from "dompurify";

/** Removes scripts, event handlers and anything else that could run code from an HTML string. */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
}
