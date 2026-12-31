import type { UpgradeCategory } from '../../../data/schemas/upgrades';
import { UPGRADE_CATEGORIES } from '../../../data/schemas/upgrades';
import type { EconomyDefs } from '../../sim/economy/defs';
import { formatCents } from '../../sim/economy/knowledge';
import type { MarketsState } from '../../sim/economy/market';
import { sailShipRecord } from '../../sim/sailing/ships';
import { fitShip, slotsOf, slotsUsed, upgradeDefs } from '../../sim/shipyard/fit';
import {
  COSMETIC_KINDS,
  cosmeticOptions,
  cosmeticWork,
  currentCosmetic,
  hasTannedSails,
  type CosmeticKind,
} from '../../sim/shipyard/cosmetics';
import { defaultHazardRules } from '../../sim/sailing/hazard-rules';
import {
  fitRefusal,
  hullQuote,
  hullsForSale,
  REMOVAL_REFUND,
  repairQuote,
  soldAt,
  refitMultiplier,
  upgradeListCents,
  upgradePriceCents,
  type FitSource,
  type Owner,
  type ShipState,
} from '../../sim/shipyard/shipyard';

/**
 * What the shipyard tab and the chandlery's fittings show (plan 10 §12, plan 13 §5; Phase
 * 4 piece G): her condition and repairs, hulls for sale with the trade-in worked out, and
 * the upgrades the place fits, with the slots they take.
 */

export const CATEGORY_NAMES: Record<UpgradeCategory, string> = {
  hull: 'Hull',
  rigging: 'Rigging and sails',
  cargo: 'Cargo',
  instruments: 'Instruments',
  utility: 'Utility',
  weaponMods: 'Gun work',
};

/** A class's sailing numbers as fitted, for comparing hulls (plan 10 §12). */
export interface HullStats {
  speedKn: number;
  cargoCu: number;
  draftM: string;
  hullHp: number;
  riggingHp: number;
  sailChangeS: number;
}

export interface HullOffer {
  classId: string;
  name: string;
  tier: number;
  current: boolean;
  priceCents: number;
  tradeInCents: number;
  /** Positive, you pay; negative, the yard pays you. */
  netCents: number;
  stats: HullStats;
  /** Gear that comes across, and cargo sold off because it won't fit. */
  movingNames: string[];
  overflowText: string | undefined;
  /** Why not, or undefined when you can buy her now. */
  refusal: string | undefined;
}

export interface UpgradeRow {
  id: string;
  name: string;
  category: UpgradeCategory;
  blurb: string;
  priceCents: number;
  /** Game hours the yard takes; 0 at a chandlery. */
  hours: number;
  fitted: boolean;
  transferable: boolean;
  /** 1, or 2 / 4 for gear built into a T2 / T3 hull (plan 10 §6). */
  multiplier: number;
  /** What taking it out gives back. */
  refundCents: number;
  /** Why it can't go in, or undefined. */
  refusal: string | undefined;
}

export interface SlotRow {
  category: UpgradeCategory;
  label: string;
  used: number;
  total: number;
}

/** One swatch of paint, canvas or pennant (plan 10 §7). */
export interface LooksOption {
  id: string;
  name: string;
  /** CSS colors: the swatch, and a two-color pennant's fly. */
  color: string;
  fly: string | undefined;
  current: boolean;
}

export interface LooksRow {
  kind: CosmeticKind;
  label: string;
  priceCents: number;
  hours: number;
  affordable: boolean;
  /** Why none of it can be changed, or undefined. */
  refusal: string | undefined;
  options: LooksOption[];
}

/** Paint, canvas, pennant and her name, at a shipyard or a hideout slipway. */
export interface LooksSnapshot {
  rows: LooksRow[];
  rename: { priceCents: number; hours: number; affordable: boolean };
}

const LOOKS_LABELS: Record<CosmeticKind, string> = {
  hull: 'Topsides',
  trim: 'Rail and trim',
  sails: 'Canvas',
  pennant: 'Pennant',
};

/** What she can be painted, and what it costs: `timed` false at a slipway, your own hands. */
export function looksSnapshot(ship: ShipState, purse: number, timed = true): LooksSnapshot {
  const rename = cosmeticWork('name');
  return {
    rows: COSMETIC_KINDS.map((kind) => {
      const work = cosmeticWork(kind);
      const current = currentCosmetic(ship, kind);
      return {
        kind,
        label: LOOKS_LABELS[kind],
        priceCents: work.priceCents,
        hours: timed ? work.hours : 0,
        affordable: work.priceCents <= purse,
        refusal: kind === 'sails' && hasTannedSails(ship) ? 'Her canvas is tanned dark' : undefined,
        options: cosmeticOptions(kind).map((o) => ({
          id: o.id,
          name: o.name,
          color: o.color,
          fly: o.fly,
          current: o.id === current,
        })),
      };
    }),
    rename: {
      priceCents: rename.priceCents,
      hours: timed ? rename.hours : 0,
      affordable: rename.priceCents <= purse,
    },
  };
}

export interface YardSnapshot {
  place: FitSource;
  shipName: string;
  className: string;
  hull01: number;
  rigging01: number;
  stats: HullStats;
  slots: SlotRow[];
  /** What making her sound costs here; undefined when she needs nothing this place does. */
  repair: { totalCents: number; hours: number; affordable: boolean; hull: boolean } | undefined;
  /** At a shipyard only. */
  hulls: HullOffer[];
  upgrades: UpgradeRow[];
  /** Paint, canvas, pennant and name: at a shipyard only. */
  looks: LooksSnapshot | undefined;
}

export interface YardSources {
  defs: EconomyDefs;
  markets: MarketsState;
  owner: Owner;
  ship: ShipState;
  shipName: string;
  port: string;
  place: FitSource;
  gameSeconds: number;
  /** The captain's Fame tier, for the shady shipwright's gated gear (Phase 6 piece E). */
  fameTier?: number | undefined;
  /** The Fame tiers' names, to say what a gated item needs ("Known"). */
  fameName?: ((tier: number) => string) | undefined;
  /** A standing discount here, 0 to 0.25 (a favor owed): off hulls and gear. */
  discount?: number | undefined;
}

const REFUSAL_TEXT: Partial<Record<string, string>> = {
  noMoney: "You haven't the money.",
  noSlot: 'No free slot',
  fitted: 'Fitted',
  noGun: 'Needs a gun aboard',
};

function statsOf(classId: string, upgrades: readonly string[]): HullStats {
  const f = fitShip(sailShipRecord(classId), defaultHazardRules(), upgrades).record;
  return {
    speedKn: Math.round(f.hullMaxSpeedKn * 10) / 10,
    cargoCu: f.cargoCapacity,
    draftM: `${f.draftEmptyM.toFixed(1)}–${f.draftFullM.toFixed(1)} m`,
    hullHp: Math.round(f.hullHP),
    riggingHp: Math.round(f.riggingHP),
    sailChangeS: Math.round(f.sailChangeTimeS * 10) / 10,
  };
}

export function yardSnapshot(src: YardSources): YardSnapshot {
  const { defs, markets, owner, ship, port, place } = src;
  const record = sailShipRecord(ship.classId);
  const slots: SlotRow[] = UPGRADE_CATEGORIES.map((category) => ({
    category,
    label: CATEGORY_NAMES[category],
    used: slotsUsed(ship.upgrades, category),
    total: slotsOf(record, category),
  })).filter((s) => s.total > 0);

  const q = place === 'backRoom' ? undefined : repairQuote(defs, port, ship, place, owner);
  const repair =
    q && q.totalCents > 0
      ? {
          totalCents: q.totalCents,
          hours: q.hours,
          affordable: q.totalCents <= owner.purse,
          hull: q.hullCents > 0,
        }
      : undefined;

  const hulls: HullOffer[] =
    place === 'shipyard'
      ? hullsForSale(port).map((r) => {
          const current = r.id === ship.classId;
          const hq = hullQuote(
            defs,
            markets,
            owner,
            ship,
            port,
            r.id,
            src.gameSeconds,
            src.discount ?? 0,
          );
          const due = hq.netCents - hq.overflowCents;
          const sold = hq.overflow.map(
            (l) => `${l.qty} CU ${defs.goods.get(l.good)?.name ?? l.good}`,
          );
          return {
            classId: r.id,
            name: r.name,
            tier: r.tier ?? 0,
            current,
            priceCents: hq.priceCents,
            tradeInCents: hq.tradeIn.totalCents,
            netCents: hq.netCents,
            stats: statsOf(r.id, current ? ship.upgrades : hq.tradeIn.moving),
            movingNames: hq.tradeIn.moving.map((id) => upgradeDefs().get(id)?.name ?? id),
            overflowText: sold.length
              ? `Won't fit: ${sold.join(', ')}, sold here for ${formatCents(hq.overflowCents)}`
              : undefined,
            refusal: current
              ? 'You sail her now'
              : hq.stuck
                ? "Contract or hot cargo won't fit her hold"
                : due > owner.purse
                  ? "You haven't the money."
                  : undefined,
          };
        })
      : [];

  const upgrades: UpgradeRow[] = [...upgradeDefs().values()]
    .filter((u) => u.sources.includes(place) && soldAt(u, port))
    .map((u) => {
      const price = upgradePriceCents(defs, port, u, ship.classId, src.discount ?? 0);
      const fitted = ship.upgrades.includes(u.id);
      const why = fitted ? undefined : fitRefusal(owner, ship, u, place, price, src.fameTier);
      return {
        id: u.id,
        name: u.name,
        category: u.category,
        blurb: u.blurb,
        priceCents: price,
        hours: place === 'chandlery' ? 0 : u.installHours,
        fitted,
        transferable: u.transferable,
        refundCents: Math.floor(upgradeListCents(ship.classId, u) * REMOVAL_REFUND),
        multiplier: refitMultiplier(ship.classId, u),
        refusal:
          why === 'fame'
            ? `Needs ${src.fameName?.(u.fameTier ?? 0) ?? `Fame tier ${u.fameTier ?? 0}`} Fame`
            : why
              ? (REFUSAL_TEXT[why] ?? why)
              : undefined,
      };
    })
    // Group by category (stable) so each table heading appears once.
    .sort(
      (a, b) => UPGRADE_CATEGORIES.indexOf(a.category) - UPGRADE_CATEGORIES.indexOf(b.category),
    );

  return {
    place,
    shipName: src.shipName,
    className: record.name,
    hull01: ship.hull01,
    rigging01: ship.rigging01,
    stats: statsOf(ship.classId, ship.upgrades),
    slots,
    repair,
    hulls,
    upgrades,
    looks: place === 'shipyard' ? looksSnapshot(ship, owner.purse) : undefined,
  };
}
