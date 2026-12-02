import i18n from "i18next";

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";

/** The server answered with an error status. `code` is the API's machine-readable reason, if any. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null,
  ) {
    super(code ?? `HTTP ${status}`);
  }
}

/** The request never reached the server: offline, DNS, CORS or a dropped connection. */
export class NetworkError extends Error {}

let accessToken: string | null = null;
let refresh: (() => Promise<string | null>) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/**
 * Registered by the session layer: called once when a request gets 401, so an expired access
 * token is renewed transparently. Returns the new token, or null if the user is signed out.
 */
export function setTokenRefresher(refresher: () => Promise<string | null>) {
  refresh = refresher;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Send the access token and retry once after refreshing it on 401. */
  auth?: boolean;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true } = options;
  let response = await send(path, options, auth ? accessToken : null);
  if (response.status === 401 && auth && refresh) {
    const renewed = await refresh();
    if (renewed) response = await send(path, options, renewed);
  }
  const text = await response.text();
  const body: unknown = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    const code =
      body && typeof body === "object" && "code" in body && typeof body.code === "string"
        ? body.code
        : null;
    throw new ApiError(response.status, code);
  }
  return body as T;
}

async function send(
  path: string,
  options: RequestOptions,
  token: string | null,
): Promise<Response> {
  const headers: Record<string, string> = { "X-Locale": i18n.language };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    return await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: "include",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new NetworkError(String(error));
  }
}
