import rumorsJson from '../../../data/rumors.json';
import { rumorsFileSchema, type RumorKind, type RumorsFile } from '../../../data/schemas/rumors';
import {
  CALENDAR_DAYS_PER_GAME_DAY,
  CALENDAR_START_MS,
  calendarDate,
  dayAndHour,
  SECONDS_PER_GAME_DAY,
} from '../../core/time';
import type { ChartGeography } from '../chart/geography';
import { forecastAt } from '../chart/chart-weather';
import type { Contact } from '../chart/traffic';
import { portInfo, seasonAt, type EconomyDefs } from '../economy/defs';
import type { PriceKnowledge } from '../economy/knowledge';
import { unitPrices, type MarketsState } from '../economy/market';
import type { TrafficDefs } from '../traffic/cargo';
import {
  dayWord,
  goodName,
  goodUnit,
  portName,
  upcomingSailings,
  type HailNews,
} from '../traffic/news';
import type { WeatherState } from '../weather/weather';
import type { Background, Rumor } from '../world-state';
import type { EventTalk } from '../events/events';

/**
 * Rumors and price news (plan 05 §4.3, §9; Phase 4 piece K). Talk in a saloon is drawn
 * from the live sim: the timetable's real sailings and manifests (shipment tips), other
 * ports' markets (price tips), the weather sim run forward (the outlook), the island
 * smuggler's anchorage (piece H), and the legends plan 11 builds in Phase 9.
 *
 * Every rumor has a reliability, the chance it's true, which the ledger shows as a word
 * with the teller ("Likely: a deckhand"). Whether it actually is true is rolled when it's
 * told and kept with it, hidden: a false shipment tip names the wrong day or cargo, a
 * false price is a quarter or more off, a false outlook has the wind and weather wrong,
 * and a false smuggler rumor names the wrong anchorage. Rumors also age: a tip for a
 * sailing that's come and gone is stale. The ledger keeps the newest `keep` of them.
 */

export type { RumorKind };

let cached: RumorsFile | undefined;

/** `data/rumors.json`, validated once. */
export function rumorDefs(): RumorsFile {
  cached ??= rumorsFileSchema.parse(rumorsJson);
  return cached;
}

/** What the saloon's talk is drawn from. Missing parts just aren't talked about. */
export interface RumorWorld {
  economy: EconomyDefs;
  markets: MarketsState;
  traffic?: { defs: TrafficDefs; contacts: readonly Contact[] } | undefined;
  weather?: { state: WeatherState; geo: ChartGeography } | undefined;
  /** The island smuggler's anchorage (piece H). */
  smugglerAnchorage?: (() => { id: string; name: string; where: string } | undefined) | undefined;
  /**
   * Hideouts of yours seen this week (Phase 8 piece F): talked of in the saloons of their
   * regions and the next.
   */
  spotted?: (() => readonly SpottedTalk[]) | undefined;
  /** Sandbox events standing now (Phase 9 piece A): talked of in the saloons of their region. */
  eventTalk?: (() => readonly EventTalk[]) | undefined;
  /**
   * Places you haven't found or heard of (Phase 9 piece O), with the ports that talk of
   * them and the lines they use. The rumor's subject is the place's id.
   */
  placeTalk?: (() => readonly PlaceTalk[]) | undefined;
}

/** A place a saloon can tell you of (Phase 9 piece O). */
export interface PlaceTalk {
  id: string;
  ports: readonly string[];
  lines: readonly string[];
}

/** A spotted hideout, as the saloons tell it. */
export interface SpottedTalk {
  hideout: string;
  /** "Presque Isle bay, on Stockton Island". */
  where: string;
  /** Who saw it: "the tug Sophia". */
  by: string;
  /** Your ship's name when seen. */
  ship: string;
  at: number;
  /** Talk stops then. */
  until: number;
  /** The regions whose saloons talk of it. */
  regions: readonly string[];
}

/** A rumor as told, with the price it carries for the ledger (price tips only). */
export interface ToldRumor {
  rumor: Rumor;
  price?: { port: string; good: string; buyCents: number; sellCents: number; seenAt: number };
}

/** Draws 0–1; the saloon passes the run's saved RNG, the tests a fixed sequence. */
export type Rand = () => number;

/** A price as a hand says it: to the nickel, whole dollars bare ("$8", "$7.65"). */
export function talkPrice(cents: number): string {
  const nickel = Math.max(5, Math.round(cents / 5) * 5);
  const dollars = Math.floor(nickel / 100);
  const rest = nickel % 100;
  if (dollars === 0) return `${rest} cents`;
  return rest === 0 ? `$${dollars}` : `$${dollars}.${String(rest).padStart(2, '0')}`;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const pick = <T>(rand: Rand, list: readonly T[]): T => {
  const v = list[Math.floor(rand() * list.length) % list.length];
  if (v === undefined) throw new Error('pick from an empty list');
  return v;
};

function fill(template: string, values: Record<string, string>): string {
  const text = template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The teller's band for a reliability: its word and a name. */
function teller(defs: RumorsFile, reliability: number): { word: string; names: string[] } {
  const band = defs.tellers.find((b) => reliability >= b.minReliability) ?? defs.tellers.at(-1);
  if (!band) throw new Error('rumors.json has no tellers');
  return band;
}

/** "Reliable", "Likely", "Doubtful" or "Tall tale". */
export function reliabilityWord(reliability: number, defs = rumorDefs()): string {
  return teller(defs, reliability).word;
}

/** Sixteen-point names, as an old hand says them. */
const COMPASS = [
  'north',
  'north-northeast',
  'northeast',
  'east-northeast',
  'east',
  'east-southeast',
  'southeast',
  'south-southeast',
  'south',
  'south-southwest',
  'southwest',
  'west-southwest',
  'west',
  'west-northwest',
  'northwest',
  'north-northwest',
];

function compass(rad: number): string {
  const i = Math.round((((rad / (2 * Math.PI)) * 16) % 16) + 16) % 16;
  return COMPASS[i] ?? 'north';
}

/** "this afternoon", "tonight", "tomorrow morning". */
export function partOfDay(at: number, now: number): string {
  const a = dayAndHour(at);
  const n = dayAndHour(now);
  const h = a.hour;
  const part =
    h >= 5 && h < 12
      ? 'morning'
      : h < 17 && h >= 12
        ? 'afternoon'
        : h >= 17 && h < 21
          ? 'evening'
          : 'night';
  if (a.day === n.day)
    return part === 'night' ? (h < 5 ? 'before dawn' : 'tonight') : `this ${part}`;
  if (a.day === n.day + 1 && h < 5) return 'tonight';
  if (a.day === n.day + 1) return part === 'night' ? 'tomorrow night' : `tomorrow ${part}`;
  return 'in a day or two';
}

// ---------------------------------------------------------------------------------
// Each kind: what's true now, a false version, and the words.

interface Draft {
  kind: RumorKind;
  /** What it's about, for the ledger and so the same talk isn't told twice. */
  subject: string;
  /** Renders the text; `truth` false gives the false version. */
  render(
    truth: boolean,
    rand: Rand,
  ): {
    text: string;
    expiresAt?: number;
    price?: ToldRumor['price'];
    subject?: string;
  };
  /** Legends are told as tall tales but are true (plan 11 builds them). */
  alwaysTrue?: boolean;
}

function shipmentDrafts(defs: RumorsFile, world: RumorWorld, port: string, now: number): Draft[] {
  const t = world.traffic;
  if (!t) return [];
  const zone = portInfo(port)?.zone;
  const sailings = upcomingSailings(
    t.defs,
    world.economy,
    t.contacts,
    now,
    defs.shipmentHorizonDays,
  ).filter((s) => s.fromPort === port || portInfo(s.fromPort)?.zone === zone);
  // From this port first, then its neighbors; soonest first in each.
  sailings.sort((a, b) => Number(b.fromPort === port) - Number(a.fromPort === port) || a.at - b.at);
  return sailings.slice(0, 5).map((s) => {
    const ship = t.contacts.find((c) => c.id === s.shipId)?.name ?? 'A boat';
    return {
      kind: 'shipment',
      subject: `${s.shipId}@${Math.round(s.at)}`,
      render(truth, rand) {
        let at = s.at;
        let good = s.good;
        if (!truth) {
          const others = [...(world.economy.markets.get(s.fromPort)?.goods.entries() ?? [])]
            .filter(([id, g]) => id !== s.good && g.role === 'export')
            .map(([id]) => id);
          // Wrong cargo, or the wrong day.
          if (others.length && rand() < 0.5) good = pick(rand, others);
          else
            at =
              s.at +
              (rand() < 0.5 && s.at - SECONDS_PER_GAME_DAY > now ? -1 : 1) * SECONDS_PER_GAME_DAY;
        }
        return {
          text: fill(pick(rand, defs.kinds.shipment.templates), {
            ship,
            good: goodName(world.economy, good),
            port: portName(s.fromPort),
            to: s.toPort ? ` for ${portName(s.toPort)}` : ' down the lake',
            when: dayWord(at, now),
          }),
          expiresAt: at + SECONDS_PER_GAME_DAY / 4,
        };
      },
    };
  });
}

function priceDraft(
  defs: RumorsFile,
  world: RumorWorld,
  port: string,
  now: number,
  rand: Rand,
): Draft[] {
  const others = [...world.economy.markets.keys()].filter((p) => p !== port);
  if (others.length === 0) return [];
  const there = pick(rand, others);
  const pm = world.economy.markets.get(there);
  if (!pm) return [];
  const dear = rand() < 0.5;
  const scored: { good: string; score: number; buy: number; sell: number }[] = [];
  for (const [good, mg] of pm.goods) {
    const p = unitPrices(world.economy, world.markets, there, good, now);
    if (!p) continue;
    const base = mg.good.basePriceCents;
    scored.push({
      good,
      score: dear ? p.sellCents / base : base / p.buyCents,
      buy: p.buyCents,
      sell: p.sellCents,
    });
  }
  scored.sort((a, b) => b.score - a.score || a.good.localeCompare(b.good));
  const top = scored.slice(0, 3);
  if (top.length === 0) return [];
  const g = pick(rand, top);
  return [
    {
      kind: 'price',
      subject: `${there}:${g.good}`,
      render(truth, r) {
        // The teller saw it up to a day and a half ago.
        const seenAt = Math.max(0, now - r() * 1.5 * SECONDS_PER_GAME_DAY);
        const k = truth ? 1 : r() < 0.5 ? 0.6 + r() * 0.15 : 1.3 + r() * 0.25;
        const buy = Math.max(1, Math.round(g.buy * k));
        const sell = Math.max(1, Math.round(g.sell * k));
        const cents = dear ? sell : buy;
        return {
          text: fill(pick(r, defs.kinds.price.templates), {
            good: goodName(world.economy, g.good),
            unit: goodUnit(world.economy, g.good),
            deal: pick(r, dear ? defs.priceTalk.dear : defs.priceTalk.cheap),
            port: portName(there),
            price: talkPrice(cents),
          }),
          price: { port: there, good: g.good, buyCents: buy, sellCents: sell, seenAt },
        };
      },
    },
  ];
}

/** The wind that goes with each kind of weather talk, knots: a false outlook keeps them together. */
const WEATHER_WIND_KN: Record<string, [number, number]> = {
  'fair weather': [8, 15],
  rain: [10, 18],
  squalls: [15, 25],
  fog: [3, 9],
  'a stiff blow': [22, 30],
  'a gale': [34, 45],
  'a flat calm': [0, 4],
};

const WEATHER_WORDS = [
  'fair weather',
  'rain',
  'squalls',
  'fog',
  'a stiff blow',
  'a gale',
  'a flat calm',
];

function weatherDraft(defs: RumorsFile, world: RumorWorld, port: string, now: number): Draft[] {
  const w = world.weather;
  const at = w?.geo.ports.find((p) => p.id === port)?.pos;
  if (!w || !at) return [];
  const lead = defs.weatherLeadHours;
  const f = forecastAt(w.state, w.geo, at, now, lead);
  const hi = f.windHighKn;
  const word = f.squall
    ? 'squalls'
    : hi >= 34
      ? 'a gale'
      : hi >= 22
        ? 'a stiff blow'
        : f.rain
          ? 'rain'
          : f.visibilityM < 1000
            ? 'fog'
            : hi < 6
              ? 'a flat calm'
              : 'fair weather';
  const target = now + lead * 3600;
  return [
    {
      kind: 'weather',
      subject: `${port}@${dayAndHour(target).day}`,
      render(truth, rand) {
        let from = f.windFrom;
        let lo = f.windLowKn;
        let top = f.windHighKn;
        let what = word;
        if (!truth) {
          // The wrong weather, with a wind to match it, from the wrong quarter.
          from += (Math.PI / 2 + rand() * (Math.PI / 2)) * (rand() < 0.5 ? -1 : 1);
          what = pick(
            rand,
            WEATHER_WORDS.filter((x) => x !== word),
          );
          const [bandLo, bandHi] = WEATHER_WIND_KN[what] ?? [8, 16];
          lo = bandLo + rand() * 3;
          top = Math.max(lo + 4, bandHi - rand() * 3);
        }
        const l = Math.round(lo / 5) * 5;
        const h = Math.max(l + 5, Math.round(top / 5) * 5);
        return {
          text: fill(pick(rand, defs.kinds.weather.templates), {
            weather: what,
            when: partOfDay(target, now),
            wind: h <= 5 ? 'light and variable' : `from the ${compass(from)}, ${l} to ${h} knots`,
          }),
          expiresAt: target + 6 * 3600,
        };
      },
    },
  ];
}

function smugglerDraft(defs: RumorsFile, world: RumorWorld, port: string): Draft[] {
  const region = portInfo(port)?.wantedRegion;
  const spot = world.smugglerAnchorage?.();
  if (!spot || !region || !defs.smugglerRegions.includes(region)) return [];
  return [
    {
      kind: 'smuggler',
      subject: spot.id,
      render(truth, rand) {
        const decoy = pick(rand, defs.smugglerDecoys);
        const where = truth ? spot.where : decoy.where;
        return {
          text: fill(pick(rand, defs.kinds.smuggler.templates), { where }),
          subject: truth ? spot.id : decoy.id,
        };
      },
    },
  ];
}

function legendDrafts(defs: RumorsFile, port: string): Draft[] {
  return defs.legends
    .filter((l) => l.ports.includes(port))
    .map((l) => ({
      kind: 'legend' as const,
      subject: l.id,
      alwaysTrue: true,
      render: (_truth: boolean, rand: Rand) => ({
        text: fill(pick(rand, defs.kinds.legend.templates), { line: pick(rand, l.lines) }),
      }),
    }));
}

/** Talk of your hideouts, where they were seen this week (plan 09 §8; Phase 8 piece F). */
function spottedDrafts(defs: RumorsFile, world: RumorWorld, port: string, now: number): Draft[] {
  const region = portInfo(port)?.wantedRegion;
  if (!region || !world.spotted) return [];
  return world
    .spotted()
    .filter((s) => s.regions.includes(region) && now >= s.at && now < s.until)
    .map((s) => ({
      kind: 'spotted' as const,
      // One telling per sighting.
      subject: `${s.hideout}@${Math.round(s.at)}`,
      alwaysTrue: true,
      render: (_truth: boolean, rand: Rand) => ({
        text: fill(pick(rand, defs.kinds.spotted.templates), {
          where: s.where,
          by: s.by,
          ship: s.ship,
        }),
        expiresAt: s.until,
      }),
    }));
}

/** Talk of a sandbox event standing in the port's region (Phase 9 piece A); true. */
function eventDrafts(defs: RumorsFile, world: RumorWorld, port: string, now: number): Draft[] {
  const region = portInfo(port)?.wantedRegion;
  if (!region || !world.eventTalk) return [];
  return world
    .eventTalk()
    .filter(
      (t) =>
        t.region === region && (!t.port || t.port === port) && now < t.until && t.lines.length > 0,
    )
    .map((t) => ({
      kind: 'event' as const,
      subject: t.key,
      alwaysTrue: true,
      render: (_truth: boolean, rand: Rand) => ({
        text: fill(pick(rand, defs.kinds.event.templates), { line: pick(rand, t.lines) }),
        expiresAt: t.until,
      }),
    }));
}

/** Talk of a place you haven't found (Phase 9 piece O); true, it's on the water to see. */
function placeDrafts(defs: RumorsFile, world: RumorWorld, port: string): Draft[] {
  const kind = defs.kinds.place;
  if (!world.placeTalk) return [];
  return world
    .placeTalk()
    .filter((t) => t.ports.includes(port) && t.lines.length > 0)
    .map((t) => ({
      kind: 'place' as const,
      subject: t.id,
      alwaysTrue: true,
      render: (_truth: boolean, rand: Rand) => ({
        text: fill(pick(rand, kind.templates), { line: pick(rand, t.lines) }),
      }),
    }));
}

function seasonCalendarKey(gameSeconds: number): string {
  const d = calendarDate(gameSeconds);
  return `${d.getUTCFullYear()}-${seasonAt(gameSeconds)}`;
}

function gameSecondsAtUtc(year: number, month: number, day = 1): number {
  const ms = Date.UTC(year, month, day) - CALENDAR_START_MS;
  return (ms / (CALENDAR_DAYS_PER_GAME_DAY * 86_400_000)) * SECONDS_PER_GAME_DAY;
}

/** First instant of the next season on the calendar (plan 04 §3.3). */
function seasonEndSeconds(gameSeconds: number): number {
  const d = calendarDate(gameSeconds);
  const y = d.getUTCFullYear();
  const season = seasonAt(gameSeconds);
  const month = d.getUTCMonth();
  if (season === 'spring') return gameSecondsAtUtc(y, 5);
  if (season === 'summer') return gameSecondsAtUtc(y, 8);
  if (season === 'fall') return gameSecondsAtUtc(y, 11);
  // Winter: December–March; spring begins in April.
  return gameSecondsAtUtc(month <= 2 ? y : y + 1, 3);
}

function seasonalDrafts(defs: RumorsFile, world: RumorWorld, port: string, now: number): Draft[] {
  const region = portInfo(port)?.wantedRegion;
  if (!region) return [];
  const season = seasonAt(now);
  const key = seasonCalendarKey(now);
  const expiresAt = seasonEndSeconds(now);
  const out: Draft[] = [];
  for (const entry of defs.seasonal) {
    if (!entry.regions.includes(region)) continue;
    const good = world.economy.goods.get(entry.good);
    if (!good?.seasons.includes(season)) continue;
    const decoys = defs.seasonal.filter(
      (o) =>
        o.port === entry.port &&
        o.good !== entry.good &&
        !world.economy.goods.get(o.good)?.seasons.includes(season),
    );
    out.push({
      kind: 'seasonal',
      subject: `${entry.port}:${entry.good}:${key}`,
      render(truth, rand) {
        const tell = truth ? entry : pick(rand, decoys.length ? decoys : [entry]);
        const tellGood = tell.good;
        const p = unitPrices(world.economy, world.markets, tell.port, tellGood, now);
        const buy = p?.buyCents ?? (tellGood === entry.good ? 1 : 999_999);
        const sell = p?.sellCents ?? buy;
        const seenAt = Math.max(0, now - rand() * SECONDS_PER_GAME_DAY);
        const line = pick(rand, tell.lines);
        const text = fill(pick(rand, defs.kinds.seasonal.templates), {
          line: fill(line, {
            good: goodName(world.economy, tellGood),
            port: portName(tell.port),
            unit: goodUnit(world.economy, tellGood),
            price: talkPrice(buy),
            deal: pick(rand, defs.priceTalk.cheap),
          }),
        });
        return {
          text,
          expiresAt,
          subject: `${tell.port}:${tellGood}:${key}`,
          price:
            truth && p
              ? { port: tell.port, good: tellGood, buyCents: buy, sellCents: sell, seenAt }
              : undefined,
        };
      },
    });
  }
  return out;
}

/**
 * Talk up the lake (plan 05 §27): what Duluth, Superior and Two Harbors are paying, told at
 * Bayfield. Told only while it holds at the live price, so it follows the real stock.
 */
function westernDrafts(defs: RumorsFile, world: RumorWorld, port: string, now: number): Draft[] {
  const day = dayAndHour(now).day;
  const out: Draft[] = [];
  for (const entry of defs.western) {
    if (!entry.tellAt.includes(port)) continue;
    const mg = world.economy.markets.get(entry.port)?.goods.get(entry.good);
    const p = unitPrices(world.economy, world.markets, entry.port, entry.good, now);
    if (!mg || !p) continue;
    const base = mg.good.basePriceCents;
    const holds = entry.side === 'dear' ? p.sellCents >= base : p.buyCents <= base;
    if (!holds) continue;
    out.push({
      kind: 'western',
      subject: `${entry.id}@${day}`,
      render(truth, rand) {
        const seenAt = Math.max(0, now - rand() * 1.5 * SECONDS_PER_GAME_DAY);
        const k = truth ? 1 : rand() < 0.5 ? 0.6 + rand() * 0.15 : 1.3 + rand() * 0.25;
        const buy = Math.max(1, Math.round(p.buyCents * k));
        const sell = Math.max(1, Math.round(p.sellCents * k));
        const line = fill(pick(rand, entry.lines), {
          good: goodName(world.economy, entry.good),
          port: portName(entry.port),
          unit: goodUnit(world.economy, entry.good),
          price: talkPrice(entry.side === 'dear' ? sell : buy),
        });
        return {
          text: fill(pick(rand, defs.kinds.western.templates), { line }),
          expiresAt: now + 2 * SECONDS_PER_GAME_DAY,
          price: { port: entry.port, good: entry.good, buyCents: buy, sellCents: sell, seenAt },
        };
      },
    });
  }
  return out;
}

/** True when the captain has heard this kind of talk and it was true (the smuggler's spot). */
export function knowsRumor(rumors: readonly Rumor[], kind: RumorKind, subject?: string): boolean {
  return rumors.some(
    (r) => r.kind === kind && r.truth && (subject === undefined || r.subject === subject),
  );
}

/** Has this talk been heard (true or not) and not gone stale? */
function heard(rumors: readonly Rumor[], d: Draft, now: number): boolean {
  return rumors.some((r) => {
    if (r.kind !== d.kind) return false;
    switch (d.kind) {
      case 'shipment':
      case 'weather':
        return r.draft === d.subject;
      case 'price':
        // The same port and good again the same day is no news.
        return r.draft === d.subject && dayAndHour(r.heardAt).day === dayAndHour(now).day;
      case 'smuggler':
        // Once you know the spot for true, nobody tells you twice; a false lead can be put right.
        return (
          r.truth || (r.draft === d.subject && dayAndHour(r.heardAt).day === dayAndHour(now).day)
        );
      case 'legend':
        return r.draft === d.subject;
      case 'seasonal':
      case 'western':
        return r.draft === d.subject;
      case 'spotted':
      case 'event':
      case 'place':
        return r.draft === d.subject;
    }
  });
}

/** Everything the saloon at `port` could tell now that hasn't been heard. */
export function rumorDrafts(
  world: RumorWorld,
  rumors: readonly Rumor[],
  port: string,
  now: number,
  rand: Rand,
  defs = rumorDefs(),
): Draft[] {
  return [
    ...shipmentDrafts(defs, world, port, now),
    ...priceDraft(defs, world, port, now, rand),
    ...weatherDraft(defs, world, port, now),
    ...smugglerDraft(defs, world, port),
    ...legendDrafts(defs, port),
    ...seasonalDrafts(defs, world, port, now),
    ...westernDrafts(defs, world, port, now),
    ...spottedDrafts(defs, world, port, now),
    ...eventDrafts(defs, world, port, now),
    ...placeDrafts(defs, world, port),
  ].filter((d) => !heard(rumors, d, now));
}

/**
 * One rumor from the saloon at `port`: a kind by weight among what there's to tell, a
 * teller, its reliability, and whether it's true. Undefined when the bar has nothing new.
 */
export function tellRumor(
  world: RumorWorld,
  rumors: readonly Rumor[],
  port: string,
  now: number,
  rand: Rand,
  opts: { reliabilityBonus?: number } = {},
  defs = rumorDefs(),
): ToldRumor | undefined {
  const drafts = rumorDrafts(world, rumors, port, now, rand, defs);
  const byKind = new Map<RumorKind, Draft[]>();
  for (const d of drafts) byKind.set(d.kind, [...(byKind.get(d.kind) ?? []), d]);
  const kinds = [...byKind.keys()].filter((k) => defs.kinds[k].weight > 0);
  const total = kinds.reduce((s, k) => s + defs.kinds[k].weight, 0);
  if (total <= 0) return undefined;
  let u = rand() * total;
  let kind = kinds[kinds.length - 1];
  for (const k of kinds) {
    u -= defs.kinds[k].weight;
    if (u < 0) {
      kind = k;
      break;
    }
  }
  const options = kind ? byKind.get(kind) : undefined;
  if (!kind || !options?.length) return undefined;
  // Shipments: the soonest few are the talk of the bar.
  const draft = pick(rand, options);
  const reliability = clamp(
    defs.kinds[kind].reliability + (rand() - 0.5) * 0.3 + (opts.reliabilityBonus ?? 0),
    0.05,
    0.98,
  );
  const truth = draft.alwaysTrue ? true : rand() < reliability;
  const out = draft.render(truth, rand);
  const band = teller(defs, reliability);
  const rumor: Rumor = {
    id: `rumor.${Math.round(now)}.${Math.floor(rand() * 1e6)}`,
    kind,
    source: 'saloon',
    port,
    heardAt: now,
    text: out.text,
    teller: pick(rand, band.names),
    reliability: Math.round(reliability * 100) / 100,
    truth,
    draft: draft.subject,
    subject: out.subject ?? draft.subject,
    ...(out.expiresAt !== undefined ? { expiresAt: out.expiresAt } : {}),
  };
  return out.price ? { rumor, price: out.price } : { rumor };
}

/**
 * A shipping schedule read off a desk at night (plan 08 §7 documents; Phase 7 piece E): the
 * next sailing out of the port or its neighbors that you haven't heard of, in print, so true.
 * Undefined when there's nothing new on it.
 */
export function scheduleRumor(
  world: RumorWorld,
  rumors: readonly Rumor[],
  port: string,
  now: number,
  rand: Rand,
  defs = rumorDefs(),
): Rumor | undefined {
  const draft = shipmentDrafts(defs, world, port, now).find((d) => !heard(rumors, d, now));
  if (!draft) return undefined;
  const out = draft.render(true, rand);
  return {
    id: `rumor.${Math.round(now)}.papers.${Math.floor(rand() * 1e6)}`,
    kind: 'shipment',
    source: 'papers',
    port,
    heardAt: now,
    text: out.text,
    teller: 'a shipping schedule',
    reliability: 0.95,
    truth: true,
    draft: draft.subject,
    subject: out.subject ?? draft.subject,
    ...(out.expiresAt !== undefined ? { expiresAt: out.expiresAt } : {}),
  };
}

/** The shipment tip a hailed ship gave, as a rumor for the ledger: what she's seen herself. */
export function hailRumor(
  news: HailNews,
  shipName: string,
  now: number,
  defs = rumorDefs(),
): Rumor | undefined {
  if (!news.rumor || !news.tip) return undefined;
  const tip = news.tip;
  return {
    id: `rumor.${Math.round(now)}.${news.shipId}`,
    kind: 'shipment',
    source: 'hail',
    heardAt: now,
    text: news.rumor.replace(/^"|"$/g, ''),
    teller: `the ${shipName}`,
    reliability: defs.hailReliability,
    truth: true,
    draft: `${tip.shipId}@${Math.round(tip.at)}`,
    subject: `${tip.shipId}@${Math.round(tip.at)}`,
    expiresAt: tip.at + SECONDS_PER_GAME_DAY / 4,
  };
}

/** Puts a rumor at the top of the ledger and drops the oldest past `keep`. */
export function addRumor(rumors: Rumor[], rumor: Rumor, defs = rumorDefs()): void {
  rumors.unshift(rumor);
  if (rumors.length > defs.keep) rumors.length = defs.keep;
}

/** A rumor whose time has passed: the ship's sailed, the weather's come. */
export function isStale(r: Rumor, now: number): boolean {
  return r.expiresAt !== undefined && now > r.expiresAt;
}

/**
 * Writes heard prices into the ledger where they're newer than what's there (plan 05
 * §4.3), marked as heard: a market visit writes over them with what you see yourself.
 */
export function noteHeardPrices(
  knowledge: PriceKnowledge,
  port: string,
  prices: readonly { good: string; buyCents: number; sellCents: number }[],
  seenAt: number,
  heardFrom: 'rumor' | 'hail',
): number {
  let n = 0;
  const book = (knowledge[port] ??= {});
  for (const p of prices) {
    const old = book[p.good];
    if (old && old.seenAt >= seenAt) continue;
    book[p.good] = { buyCents: p.buyCents, sellCents: p.sellCents, seenAt, heard: heardFrom };
    n++;
  }
  return n;
}

// ---------------------------------------------------------------------------------
// The saloon

export interface SaloonTerms {
  /** What a round costs here, cents; 0 when it's on the house. */
  roundCents: number;
  /** The usual price, for the screen. */
  listCents: number;
  /** Rounds left that buy talk today. */
  roundsLeft: number;
  free: boolean;
}

/** A round's price here and how much talk is left today (plan 05 §9; 12 §2.2's Saloon Keeper). */
export function saloonTerms(
  economy: EconomyDefs,
  rumors: readonly Rumor[],
  port: string,
  now: number,
  background: Background,
  defs = rumorDefs(),
): SaloonTerms {
  const size = economy.markets.get(port)?.def.size ?? 'small';
  const listCents = defs.roundCents[size];
  const today = dayAndHour(now).day;
  const rounds = rumors.filter(
    (r) => r.source === 'saloon' && r.port === port && dayAndHour(r.heardAt).day === today,
  ).length;
  const free = background === 'saloon_keeper' && rounds < defs.saloonKeeper.freeRounds;
  return {
    listCents,
    roundCents: free ? 0 : listCents,
    roundsLeft: Math.max(0, defs.roundsPerDay - rounds),
    free,
  };
}

/** The Saloon Keeper hears better talk (plan 12 §2.2). */
export function reliabilityBonus(background: Background, defs = rumorDefs()): number {
  return background === 'saloon_keeper' ? defs.saloonKeeper.reliabilityBonus : 0;
}
