import type { AuthResponse, AuthUser } from "@flashcard/shared";
import { create } from "zustand";
import { ApiError, setAccessToken, setTokenRefresher } from "@/shared/api";
import { sessionApi } from "../api/session-api";

// The last known user, so the app shows the account (and keeps syncing) after an offline start.
const USER_KEY = "fc-user";

function readCachedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function cacheUser(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    // Without storage the session just isn't remembered offline.
  }
}

interface SessionState {
  /** Null for guests, whose data stays on this device. */
  user: AuthUser | null;
}

export const useSession = create<SessionState>(() => ({ user: readCachedUser() }));

/** Stores the result of any sign-in call. */
export function signedIn(response: AuthResponse) {
  setAccessToken(response.accessToken);
  cacheUser(response.user);
  useSession.setState({ user: response.user });
}

export function setUser(user: AuthUser) {
  cacheUser(user);
  useSession.setState({ user });
}

/** Forgets the session locally. The caller tells the server (or it already knows). */
export function signedOut() {
  setAccessToken(null);
  cacheUser(null);
  useSession.setState({ user: null });
}

let refreshing: Promise<string | null> | null = null;

/**
 * Renews the access token from the refresh cookie. Concurrent callers share one request, since
 * the server rotates the refresh token and a second parallel refresh would look like reuse.
 */
function refreshAccessToken(): Promise<string | null> {
  refreshing ??= sessionApi
    .refresh()
    .then((response) => {
      signedIn(response);
      return response.accessToken;
    })
    .catch((error: unknown) => {
      // Only a definite "no" from the server signs the user out; being offline keeps the session.
      if (error instanceof ApiError && error.status === 401) signedOut();
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** Called once at start-up. Guests make no request at all. */
export function initSession() {
  setTokenRefresher(refreshAccessToken);
  if (useSession.getState().user) void refreshAccessToken();
}

/** A fresh access token for callers that need one up front (the sync engine), or null. */
export function ensureAccessToken(): Promise<string | null> {
  return refreshAccessToken();
}
