import { describe, expect, it, vi } from 'vitest';
import { loadSoundBank } from '../src/audio/bank';

const manifest = {
  version: 1,
  assets: {
    'a.one': { type: 'audio', url: 'a1.ogg' },
    'b.one': { type: 'audio', url: 'b1.ogg' },
    'b.two': { type: 'audio', url: 'b2.ogg' },
    'b.bad': { type: 'audio', url: 'bad.ogg' },
  },
  bundles: { a: ['a.one'], b: ['b.one', 'b.two', 'b.bad'] },
};

function setup() {
  const calls: string[] = [];
  const fetchFn = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('manifest.json')) return new Response(JSON.stringify(manifest));
    calls.push(url.split('/').pop() ?? url);
    if (url.endsWith('bad.ogg')) return new Response('', { status: 404 });
    return new Response(new ArrayBuffer(4));
  }) as unknown as typeof fetch;
  const ctx = {
    decodeAudioData: async () => ({ duration: 1 }) as AudioBuffer,
  } as unknown as BaseAudioContext;
  return { calls, fetchFn, ctx };
}

describe('loadSoundBank', () => {
  it('resolves after the first bundles and leaves the rest until asked', async () => {
    const { calls, fetchFn, ctx } = setup();
    const { bank, loadRest } = await loadSoundBank(
      ctx,
      { first: 'a', rest: ['b'] },
      'http://x/',
      fetchFn,
    );
    expect([...bank.keys()]).toEqual(['a.one']);
    expect(calls).toEqual(['a1.ogg']);
    await loadRest();
    expect(bank.has('b.one') && bank.has('b.two')).toBe(true);
    expect(bank.has('b.bad')).toBe(false);
    expect(bank.size).toBe(3);
  });

  it('fetches a sound that is needed early once, even when polled every frame or failing', async () => {
    const { calls, fetchFn, ctx } = setup();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { bank, loadRest } = await loadSoundBank(
      ctx,
      { first: 'a', rest: ['b'] },
      'http://x/',
      fetchFn,
    );
    expect(bank.get('b.two')).toBeUndefined();
    expect(bank.get('b.two')).toBeUndefined();
    expect(bank.get('b.bad')).toBeUndefined();
    expect(bank.get('b.bad')).toBeUndefined();
    expect(bank.get('nope')).toBeUndefined();
    await loadRest();
    expect(bank.get('b.two')).toBeDefined();
    expect(calls.filter((c) => c === 'b2.ogg')).toHaveLength(1);
    expect(calls.filter((c) => c === 'bad.ogg')).toHaveLength(1);
  });
});

describe('early requests', () => {
  it('holds the background queue while an early request loads, then plays it on arrival', async () => {
    const { calls, fetchFn, ctx } = setup();
    const { bank, loadRest } = await loadSoundBank(
      ctx,
      { first: 'a', rest: ['b'] },
      'http://x/',
      fetchFn,
    );
    const live = bank as import('../src/audio/bank').LiveBank;
    const played = vi.fn();
    live.afterLoad('b.two', played);
    await loadRest();
    expect(played).toHaveBeenCalledTimes(1);
    expect(calls.indexOf('b2.ogg')).toBeLessThan(calls.indexOf('b1.ogg'));
  });

  it('tries a failed sound again later, but not every frame', async () => {
    let now = 0;
    let ok = false;
    const { LiveBank } = await import('../src/audio/bank');
    const fetchSound = vi.fn(async () => {
      if (!ok) throw new Error('boom');
      return { duration: 1 } as AudioBuffer;
    });
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const bank = new LiveBank(fetchSound, () => now);
    bank.allow(['x']);
    bank.get('x');
    await bank.settled();
    bank.get('x');
    expect(fetchSound).toHaveBeenCalledTimes(1);
    now = 4000;
    ok = true;
    bank.get('x');
    await bank.settled();
    expect(bank.get('x')).toBeDefined();
  });
});
