import { create } from "zustand";

export type SyncPhase = "idle" | "syncing" | "offline" | "error";

interface SyncStatus {
  phase: SyncPhase;
  /** When the last full sync (push and pull) finished. */
  lastSyncedAt: number | null;
}

export const useSyncStatus = create<SyncStatus>(() => ({ phase: "idle", lastSyncedAt: null }));
