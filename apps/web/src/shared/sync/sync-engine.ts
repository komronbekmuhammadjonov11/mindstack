import {
  type PullResponse,
  type PushResponse,
  rowVersion,
  SYNC_TABLES,
  type SyncChange,
  type SyncTable,
} from "@flashcard/shared";
import type { Table } from "dexie";
import { ApiError, apiRequest, NetworkError } from "@/shared/api";
import { clearLocalData, db } from "@/shared/db";
import { forgetMediaUrls } from "@/shared/media";
import { useSyncStatus } from "./sync-status";

/*
 * Local-first sync. The device database is the source of truth for the UI; this engine copies
 * local changes up and other devices' changes down, in the background.
 *
 * Push: rows changed since the last push (by their updatedAt, or reviewedAt for review logs)
 * go up in batches. The "last push" mark is the local time the push started, not the newest
 * row it sent, so local edits are never skipped even when another device's clock is ahead.
 *
 * Pull: changes after the server cursor come down and are kept only when newer than the local
 * copy (last write wins, the same rule the server applies).
 */

/** Media is added once images can be uploaded; until then image files stay on each device. */
const TABLES: readonly SyncTable[] = SYNC_TABLES.filter((table) => table !== "media");
/** Below the server's limit of 500 per request. */
const BATCH_SIZE = 400;
/** Re-send a little before the mark, for edits that landed in the same millisecond as it. */
const OVERLAP_MS = 2_000;
const INTERVAL_MS = 45_000;
const META_KEY = "sync";

interface SyncMeta {
  /** The account this device's data belongs to; null while it is guest data. */
  userId: string | null;
  pushedAt: Partial<Record<SyncTable, number>>;
  cursor: string;
}

async function readMeta(): Promise<SyncMeta> {
  const record = await db.meta.get(META_KEY);
  return (record?.value as SyncMeta | undefined) ?? { userId: null, pushedAt: {}, cursor: "0" };
}

async function writeMeta(meta: SyncMeta): Promise<void> {
  await db.meta.put({ key: META_KEY, value: meta });
}

function table(name: SyncTable): Table<Record<string, unknown>, string> {
  return db.table(name);
}

const versionIndex = (name: SyncTable) => (name === "reviewLogs" ? "reviewedAt" : "updatedAt");

async function push(meta: SyncMeta): Promise<void> {
  for (const name of TABLES) {
    const startedAt = Date.now();
    const since = (meta.pushedAt[name] ?? 0) - OVERLAP_MS;
    const rows = await table(name).where(versionIndex(name)).above(since).toArray();
    for (let index = 0; index < rows.length; index += BATCH_SIZE) {
      const changes: SyncChange[] = rows
        .slice(index, index + BATCH_SIZE)
        .map((row) => ({ table: name, row }));
      const result = await apiRequest<PushResponse>("/sync/push", {
        method: "POST",
        body: { changes },
      });
      // A row the server refuses is kept locally and tried again after its next edit.
      if (result.rejected.length > 0)
        console.warn("Sync: rows rejected by the server", result.rejected);
    }
    meta.pushedAt[name] = startedAt;
    await writeMeta(meta);
  }
}

async function applyChanges(changes: SyncChange[]): Promise<void> {
  const byTable = new Map<SyncTable, Record<string, unknown>[]>();
  for (const change of changes) {
    if (!TABLES.includes(change.table)) continue;
    byTable.set(change.table, [...(byTable.get(change.table) ?? []), change.row]);
  }
  if (byTable.size === 0) return;
  await db.transaction(
    "rw",
    [...byTable.keys()].map((name) => table(name)),
    async () => {
      for (const [name, rows] of byTable) {
        const existing = await table(name).bulkGet(rows.map((row) => String(row.id)));
        const newer = rows.filter((row, index) => {
          const local = existing[index];
          return !local || rowVersion(name, row) > rowVersion(name, local);
        });
        await table(name).bulkPut(newer);
      }
    },
  );
}

async function pull(meta: SyncMeta): Promise<void> {
  let more = true;
  while (more) {
    const page = await apiRequest<PullResponse>(`/sync/pull?cursor=${meta.cursor}`);
    await applyChanges(page.changes);
    meta.cursor = page.cursor;
    await writeMeta(meta);
    more = page.hasMore;
  }
}

let currentUser: string | null = null;
let running: Promise<void> | null = null;
let pauses = 0;
let pendingAfterPause = false;

/**
 * Pushes local changes, then pulls remote ones. Concurrent calls share one run. Throws when it
 * could not finish (offline, server error), so callers that must know, like sign-out, can tell.
 */
export function syncNow(): Promise<void> {
  if (!currentUser) return Promise.resolve();
  running ??= (async () => {
    const userId = currentUser;
    useSyncStatus.setState({ phase: "syncing" });
    try {
      let meta = await readMeta();
      if (meta.userId && meta.userId !== userId) {
        // Data from another account, left behind somehow: it is on the server already.
        await clearLocalData();
        forgetMediaUrls();
        meta = { userId: null, pushedAt: {}, cursor: "0" };
      }
      // Guest data (no owner yet) is pushed in full and so joins this account.
      meta.userId = userId;
      await push(meta);
      await pull(meta);
      useSyncStatus.setState({ phase: "idle", lastSyncedAt: Date.now() });
    } catch (error) {
      useSyncStatus.setState({ phase: error instanceof NetworkError ? "offline" : "error" });
      throw error;
    } finally {
      running = null;
    }
  })();
  return running;
}

/** A sync whose failure is shown in the status rather than thrown. */
function syncInBackground() {
  if (pauses > 0) {
    pendingAfterPause = true;
    return;
  }
  syncNow().catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) stopSync();
  });
}

/**
 * Holds background syncs, e.g. during a study session, so undoing an answer never races with
 * an upload of it. Returns the function that releases the hold.
 */
export function pauseSync(): () => void {
  pauses++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    pauses--;
    if (pauses === 0 && pendingAfterPause) {
      pendingAfterPause = false;
      syncInBackground();
    }
  };
}

let stopListeners: (() => void) | null = null;

/** Starts syncing for a signed-in user: now, every 45 s, and whenever the app comes back online or into view. */
export function startSync(userId: string) {
  if (currentUser === userId) return;
  stopSync();
  currentUser = userId;
  const onVisible = () => document.visibilityState === "visible" && syncInBackground();
  const timer = setInterval(
    () => document.visibilityState === "visible" && syncInBackground(),
    INTERVAL_MS,
  );
  window.addEventListener("online", syncInBackground);
  document.addEventListener("visibilitychange", onVisible);
  stopListeners = () => {
    clearInterval(timer);
    window.removeEventListener("online", syncInBackground);
    document.removeEventListener("visibilitychange", onVisible);
  };
  syncInBackground();
}

export function stopSync() {
  stopListeners?.();
  stopListeners = null;
  currentUser = null;
  useSyncStatus.setState({ phase: "idle" });
}

/** For sign-out: forget everything on this device once it is safely on the server. */
export async function wipeLocalData(): Promise<void> {
  stopSync();
  await clearLocalData();
  forgetMediaUrls();
}
