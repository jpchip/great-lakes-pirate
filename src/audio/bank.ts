import { AssetLoader, fetchManifest } from '../core/assets';

/**
 * Decoded sounds from the audio manifest that `npm run audio` writes (plan 15 §9). A
 * bundle is acquired as a whole; a sound that fails to load is left out, and whatever
 * plays it just stays quiet.
 */

/** The audio manifest, next to index.html like the asset manifest. */
export const AUDIO_MANIFEST_URL = 'assets/audio/manifest.json';

export type SoundBank = ReadonlyMap<string, AudioBuffer>;

/** How many background sounds are fetched at once, so an urgent one is never queued behind a crowd. */
const BACKGROUND_PARALLEL = 4;

/**
 * A bank that fills in as sounds arrive. `get` on a sound that is in the manifest but not
 * here yet starts fetching it at once (ahead of the background queue) and answers
 * undefined this time; the caller stays quiet until a later call finds it. Each id is
 * requested once, so a sound polled every frame, or one that 404s, costs one fetch.
 */
export class LiveBank extends Map<string, AudioBuffer> {
  private readonly known = new Set<string>();
  private readonly attempted = new Set<string>();
  private readonly pending = new Set<Promise<void>>();

  constructor(private readonly fetchSound: (id: string) => Promise<AudioBuffer>) {
    super();
  }

  /** Ids a miss may fetch: the sounds of the requested bundles. */
  allow(ids: Iterable<string>): void {
    for (const id of ids) this.known.add(id);
  }

  override get(id: string): AudioBuffer | undefined {
    const have = super.get(id);
    if (have === undefined && this.known.has(id)) void this.request(id);
    return have;
  }

  /** Fetch `id` now unless it was already tried; settles when it has loaded or failed. */
  request(id: string): Promise<void> {
    if (this.attempted.has(id)) return Promise.resolve();
    this.attempted.add(id);
    const job = this.fetchSound(id).then(
      (buffer) => {
        this.set(id, buffer);
      },
      (err: unknown) => {
        console.warn(`Sound ${id} unavailable`, err);
      },
    );
    this.pending.add(job);
    void job.then(() => this.pending.delete(job));
    return job;
  }

  /** Resolves once everything requested so far, on demand ones too, has settled. */
  async settled(): Promise<void> {
    while (this.pending.size > 0) await Promise.all([...this.pending]);
  }
}

export interface SoundBankLoad {
  bank: SoundBank;
  /** Start loading the later bundles (once); resolves when all have settled. Never rejects. */
  loadRest(): Promise<void>;
}

/**
 * Loads the `first` bundles and resolves with a bank that is already usable; the `rest`
 * load only when `loadRest()` is called, a few at a time.
 */
export async function loadSoundBank(
  ctx: BaseAudioContext,
  bundles: { first: string | readonly string[]; rest?: readonly string[] },
  baseUrl: string,
  fetchFn: typeof fetch = fetch,
): Promise<SoundBankLoad> {
  const manifestUrl = new URL(AUDIO_MANIFEST_URL, baseUrl).href;
  const manifest = await fetchManifest(manifestUrl, fetchFn);
  const loader = new AssetLoader({
    manifest,
    baseUrl: manifestUrl,
    decoders: {
      audio: async (url) => {
        const response = await fetchFn(url);
        if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
        return ctx.decodeAudioData(await response.arrayBuffer());
      },
    },
  });
  const idsOf = (names: string | readonly string[]): string[] =>
    (typeof names === 'string' ? [names] : names).flatMap((b) => manifest.bundles[b] ?? []);
  const first = idsOf(bundles.first);
  const rest = idsOf(bundles.rest ?? []).filter((id) => !first.includes(id));
  const bank = new LiveBank((id) => loader.acquire<AudioBuffer>(id));
  bank.allow(first);
  bank.allow(rest);
  await Promise.all(first.map((id) => bank.request(id)));

  let started: Promise<void> | undefined;
  const loadRest = (): Promise<void> => {
    started ??= (async () => {
      const queue = [...rest];
      const worker = async (): Promise<void> => {
        for (let id = queue.shift(); id !== undefined; id = queue.shift()) await bank.request(id);
      };
      await Promise.all(Array.from({ length: BACKGROUND_PARALLEL }, worker));
      await bank.settled();
    })();
    return started;
  };
  return { bank, loadRest };
}

/**
 * URLs of the sounds in `bundle` without decoding them: music streams from media
 * elements instead of sitting decoded in memory (plan 15 §8).
 */
export async function soundUrls(
  bundle: string,
  baseUrl: string,
  fetchFn: typeof fetch = fetch,
): Promise<ReadonlyMap<string, string>> {
  const manifestUrl = new URL(AUDIO_MANIFEST_URL, baseUrl).href;
  const manifest = await fetchManifest(manifestUrl, fetchFn);
  const urls = new Map<string, string>();
  for (const id of manifest.bundles[bundle] ?? []) {
    const entry = manifest.assets[id];
    if (entry) urls.set(id, new URL(entry.url, manifestUrl).href);
  }
  return urls;
}
