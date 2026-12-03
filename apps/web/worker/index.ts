// Cloudflare Worker for the web app. Static files are served by Workers Assets; this script runs
// only for /api/* (see wrangler.jsonc in the repo root) and forwards it to the API server. The web
// app and the API then share one origin, so the refresh-token cookie (SameSite=Lax, path
// /api/auth) keeps working. Set API_ORIGIN (e.g. https://mindstack-api.onrender.com) in the
// Worker's settings.

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  API_ORIGIN?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!env.API_ORIGIN) return new Response("API_ORIGIN is not set", { status: 503 });

    const proxied = new Request(new URL(url.pathname + url.search, env.API_ORIGIN), request);
    // The API trusts proxy headers; without this it would see the Cloudflare address.
    const clientIp = request.headers.get("CF-Connecting-IP");
    if (clientIp) proxied.headers.set("X-Forwarded-For", clientIp);
    proxied.headers.set("X-Forwarded-Host", url.host);
    proxied.headers.set("X-Forwarded-Proto", "https");
    return fetch(proxied);
  },
};
