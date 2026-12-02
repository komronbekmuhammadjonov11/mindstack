import { sessionApi, signedOut } from "@/entities/session";

/** Ends the session on the server (best effort) and locally. */
export function useSignOut() {
  return async () => {
    try {
      await sessionApi.logout();
    } catch {
      // Offline: the server session simply expires; locally the user is signed out regardless.
    }
    signedOut();
  };
}
