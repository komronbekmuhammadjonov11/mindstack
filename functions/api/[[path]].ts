// Cloudflare Pages Function. It forwards every /api/* request to the API server, so the web
// app and the API share one origin and the refresh-token cookie (SameSite=Lax, path /api/auth)
// keeps working. Set API_ORIGIN in the Pages project, e.g. https://mindstack-api.onrender.com.

interface Env {
  API_ORIGIN?: string;
}

interface Context {
  request: Request;
  env: Env;
}

export async function onRequest({ request, env }: Context): Promise<Response> {
  if (!env.API_ORIGIN) {
    return new Response("API_ORIGIN is not set", { status: 503 });
  }
  const url = new URL(request.url);
  const proxied = new Request(new URL(url.pathname + url.search, env.API_ORIGIN), request);
  // The API trusts proxy headers; without this it would see the Cloudflare address.
  const clientIp = request.headers.get("CF-Connecting-IP");
  if (clientIp) proxied.headers.set("X-Forwarded-For", clientIp);
  proxied.headers.set("X-Forwarded-Host", url.host);
  proxied.headers.set("X-Forwarded-Proto", "https");
  return fetch(proxied);
}
