import { sessionApi, signedOut } from "@/entities/session";
import { syncNow, wipeLocalData } from "@/shared/sync";

/**
 * Signs out and removes this account's data from the device. Everything is synced first;
 * if that fails (offline), nothing happens and it returns false, because the unsynced changes
 * would otherwise be lost.
 */
export function useSignOut() {
  return async (): Promise<boolean> => {
    try {
      await syncNow();
    } catch {
      return false;
    }
    try {
      await sessionApi.logout();
    } catch {
      // The server session simply expires; locally the user is signed out regardless.
    }
    await wipeLocalData();
    signedOut();
    return true;
  };
}
