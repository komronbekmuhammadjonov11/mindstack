import { LOCALES } from "@flashcard/shared";
import type { APIRoute } from "astro";
import { localePath } from "../i18n";

/** One entry per language, each listing the others as alternates. Empty until `site` is set. */
export const GET: APIRoute = ({ site }) => {
  const urls = site
    ? LOCALES.map((locale) => {
        const alternates = LOCALES.map(
          (code) =>
            `<xhtml:link rel="alternate" hreflang="${code}" href="${new URL(localePath(code), site).href}"/>`,
        ).join("");
        return `<url><loc>${new URL(localePath(locale), site).href}</loc>${alternates}</url>`;
      })
    : [];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
