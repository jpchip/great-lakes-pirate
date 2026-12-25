import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  openSaveDb,
  readRunSlot,
  writeCurrent,
  writeDanger,
  type GlpDatabase,
} from '../src/core/save/db';
import { encodeSave, type SaveHeader } from '../src/core/save/envelope';
import { loadRun } from '../src/core/save/load';
import {
  adoptPending,
  clearPending,
  PENDING_SAVE_KEY,
  writePending,
  type PendingStorage,
} from '../src/core/save/pending';
import { encodeInline } from '../src/core/save/encoder';
import { RunSaver } from '../src/core/save/run-saver';
import { createWorldState, parseWorldState } from '../src/sim/world-state';

const header = (savedAt: string, runId = 'run-1'): SaveHeader => ({
  gameVersion: '0.10.50',
  runId,
  seed: 's',
  createdAt: '2026-12-01T00:00:00.000Z',
  savedAt,
  playTimeMs: 1000,
  kind: 'current',
});

const T1 = '2026-12-01T10:00:00.000Z';
const T2 = '2026-12-01T10:01:00.000Z';

function memoryStorage(): PendingStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe('the pending save (a reload loses nothing)', () => {
  let db: GlpDatabase;
  beforeEach(async () => {
    globalThis.indexedDB = new IDBFactory();
    db = await openSaveDb();
  });

  const stateWith = (gold: number) => {
    const s = createWorldState('s');
    s.player.cash = gold;
    return s;
  };

  it('takes up a newer pending save, writes it through and clears it', async () => {
    await writeCurrent(db, encodeSave(stateWith(1), header(T1)));
    const storage = memoryStorage();
    expect(writePending(storage, encodeSave(stateWith(99), header(T2)))).toBe(true);
    const loaded = await loadRun(db, parseWorldState);
    const got = await adoptPending(db, storage, loaded, parseWorldState);
    expect(got?.state.player.cash).toBe(99);
    expect(storage.map.has(PENDING_SAVE_KEY)).toBe(false);
    const again = await loadRun(db, parseWorldState);
    expect(again?.state.player.cash).toBe(99);
    expect(await readRunSlot(db, 'backup')).toBeDefined();
  });

  it.each([
    ['an older one', header(T1), header('2026-12-01T09:00:00.000Z')],
    ['an equal one', header(T1), header(T1)],
    ['another run', header(T1), header(T2, 'run-2')],
  ])('discards %s', async (_name, saved, pending) => {
    await writeCurrent(db, encodeSave(stateWith(1), saved));
    const storage = memoryStorage();
    writePending(storage, encodeSave(stateWith(99), pending));
    const loaded = await loadRun(db, parseWorldState);
    const got = await adoptPending(db, storage, loaded, parseWorldState);
    expect(got?.state.player.cash).toBe(1);
    expect(storage.map.has(PENDING_SAVE_KEY)).toBe(false);
  });

  it('discards corrupt text and a pending save with no run', async () => {
    await writeCurrent(db, encodeSave(stateWith(1), header(T1)));
    const storage = memoryStorage();
    storage.setItem(PENDING_SAVE_KEY, '{nope');
    const loaded = await loadRun(db, parseWorldState);
    expect((await adoptPending(db, storage, loaded, parseWorldState))?.state.player.cash).toBe(1);
    expect(storage.map.size).toBe(0);
    writePending(storage, encodeSave(stateWith(99), header(T2)));
    expect(await adoptPending(db, storage, undefined, parseWorldState)).toBeUndefined();
    expect(storage.map.size).toBe(0);
  });

  it('prefers a pending save newer than the danger snapshot, and clears the snapshot', async () => {
    await writeCurrent(db, encodeSave(stateWith(1), header(T1)));
    await writeDanger(db, encodeSave(stateWith(2), { ...header(T1), kind: 'danger' }));
    const storage = memoryStorage();
    writePending(storage, encodeSave(stateWith(99), header(T2)));
    const loaded = await loadRun(db, parseWorldState);
    const got = await adoptPending(db, storage, loaded, parseWorldState);
    expect(got?.state.player.cash).toBe(99);
    expect(await readRunSlot(db, 'danger')).toBeUndefined();
  });

  it('keeps a danger snapshot newer than the pending save', async () => {
    await writeCurrent(db, encodeSave(stateWith(1), header(T1)));
    await writeDanger(db, encodeSave(stateWith(2), { ...header(T2), kind: 'danger' }));
    const storage = memoryStorage();
    writePending(storage, encodeSave(stateWith(99), header(T1)));
    const loaded = await loadRun(db, parseWorldState);
    const got = await adoptPending(db, storage, loaded, parseWorldState);
    expect(got?.state.player.cash).toBe(2);
    expect(await readRunSlot(db, 'danger')).toBeDefined();
  });

  it('never throws on blocked or full storage', async () => {
    const full: PendingStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    const envelope = encodeSave(stateWith(1), header(T1));
    expect(writePending(full, envelope)).toBe(false);
    expect(writePending(undefined, envelope)).toBe(false);
    expect(() => clearPending(full)).not.toThrow();
    expect(() => clearPending(undefined, T1)).not.toThrow();
    expect(await adoptPending(db, full, undefined, parseWorldState)).toBeUndefined();
  });

  it('clears up to a time but keeps a newer pending save', () => {
    const storage = memoryStorage();
    writePending(storage, encodeSave(stateWith(1), header(T2)));
    clearPending(storage, T1);
    expect(storage.map.has(PENDING_SAVE_KEY)).toBe(true);
    clearPending(storage, T2);
    expect(storage.map.has(PENDING_SAVE_KEY)).toBe(false);
  });

  it('snapshots synchronously, with the play time so far', () => {
    const saver = new RunSaver(
      db,
      encodeInline,
      { runId: 'run-1', seed: 's', createdAt: T1, gameVersion: '0.10.50' },
      5000,
    );
    const envelope = saver.snapshot(stateWith(7));
    expect(envelope.kind).toBe('current');
    expect(envelope.playTimeMs).toBeGreaterThanOrEqual(5000);
  });
});
