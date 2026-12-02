import { useSession } from "@/entities/session";
import { startSync, stopSync } from "@/shared/sync";

/** Keeps the sync engine running exactly while someone is signed in. */
export function initSync() {
  const apply = (userId: string | null) => (userId ? startSync(userId) : stopSync());
  apply(useSession.getState().user?.id ?? null);
  useSession.subscribe((state, previous) => {
    if (state.user?.id !== previous.user?.id) apply(state.user?.id ?? null);
  });
}
