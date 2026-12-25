import { clearDanger, writeCurrent, type GlpDatabase } from './db';
import type { SaveEnvelope } from './envelope';
import type { LoadedRun } from './load';
import type { SavePayload } from './migrations';
import { parseRunFile, serializeRunFile } from './transfer';

/**
 * The pending save: a synchronous copy of the run written when the page is going away.
 * An IndexedDB write started in `pagehide` doesn't finish (the page is gone first; Firefox
 * aborts it outright), so everything since the last autosave was lost on a reload. A
 * `localStorage` write is synchronous and lands. On the next load the pending save is taken
 * up if it is newer than what IndexedDB holds, written through to IndexedDB, and cleared.
 */

export const PENDING_SAVE_KEY = 'glp.pendingSave';

/** The slice of `Storage` used here; `undefined` where storage is blocked. */
export type PendingStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The browser's storage, or `undefined` if it is blocked (private modes, policy). */
export function pendingBrowserStorage(): PendingStorage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Keeps `envelope` as the pending save. False if it couldn't be kept (e.g. over quota). */
export function writePending(storage: PendingStorage | undefined, envelope: SaveEnvelope): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PENDING_SAVE_KEY, serializeRunFile(envelope));
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes the pending save; with `upTo`, only if it is no newer than that `savedAt`, so a
 * save that finished doesn't throw away a pending one written after it started.
 */
export function clearPending(storage: PendingStorage | undefined, upTo?: string): void {
  if (!storage) return;
  try {
    if (upTo !== undefined) {
      const text = storage.getItem(PENDING_SAVE_KEY);
      if (text === null) return;
      const at = /"savedAt":"([^"]+)"/.exec(text)?.[1];
      if (at && Date.parse(at) > Date.parse(upTo)) return;
    }
    storage.removeItem(PENDING_SAVE_KEY);
  } catch {
    // Nothing to do: it is only a stale copy.
  }
}

/**
 * The pending save as a loaded run, if it is the same run as `loaded` and strictly newer;
 * undefined for anything else, including text that doesn't read.
 */
export function choosePending<S>(
  text: string | null,
  loaded: LoadedRun<S> | undefined,
  validate: (state: SavePayload) => S,
): LoadedRun<S> | undefined {
  if (text === null || !loaded) return undefined;
  try {
    const { envelope, state } = parseRunFile(text, validate);
    if (envelope.runId !== loaded.envelope.runId) return undefined;
    if (!(Date.parse(envelope.savedAt) > Date.parse(loaded.envelope.savedAt))) return undefined;
    return { state, envelope, source: 'current', recovered: false };
  } catch {
    return undefined;
  }
}

/**
 * Called after `loadRun`: takes up a newer pending save (writing it through to IndexedDB and
 * dropping a stale danger snapshot, which it is newer than) or discards it.
 */
export async function adoptPending<S>(
  db: GlpDatabase,
  storage: PendingStorage | undefined,
  loaded: LoadedRun<S> | undefined,
  validate: (state: SavePayload) => S,
): Promise<LoadedRun<S> | undefined> {
  if (!storage) return loaded;
  let text: string | null;
  try {
    text = storage.getItem(PENDING_SAVE_KEY);
  } catch {
    return loaded;
  }
  const chosen = choosePending(text, loaded, validate);
  if (!chosen) {
    clearPending(storage);
    return loaded;
  }
  try {
    await writeCurrent(db, chosen.envelope);
    // Pending is never written in danger, so a newer one means that hunt is over.
    await clearDanger(db);
    clearPending(storage);
  } catch (err) {
    // Keep it for the next load; this session still plays from it.
    console.warn('Could not write the pending save through', err);
  }
  return chosen;
}
