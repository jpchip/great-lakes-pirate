import type { PlacedResident } from './on-foot';

/**
 * What the island's people say once the world has changed: a resident's `after` entries swap
 * a line of his talk for another while an event flag is set (Ole Johnson's schooner, once you
 * have met her). Pure; the first entry whose flag is set wins.
 */
export function talkFor(r: PlacedResident, flags: readonly string[]): readonly string[] {
  const hit = r.after?.find((a) => flags.includes(a.flag) && a.replaces < r.talk.length);
  if (!hit) return r.talk;
  return r.talk.map((line, i) => (i === hit.replaces ? hit.line : line));
}

/** The residents with their talk as the flags have it; the same array when nothing changed. */
export function withTalkAfter<T extends { residents: readonly PlacedResident[] }>(
  island: T,
  flags: readonly string[],
): T {
  if (!island.residents.some((r) => r.after?.length)) return island;
  return { ...island, residents: island.residents.map((r) => ({ ...r, talk: talkFor(r, flags) })) };
}
