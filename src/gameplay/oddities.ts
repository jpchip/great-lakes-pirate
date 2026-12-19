import { calendarDate } from '../core/time';
import type { GameContext } from '../modes/context';
import { log } from '../sim/run/record';
import {
  countVisit,
  funkEffects,
  funkNow,
  GRIGG,
  grantFunk,
  FULL_MOON_RULES,
  ODDITIES,
  recordMeeting,
  whyNot,
} from '../sim/oddities/grigg';
import type { OdditiesState } from '../sim/oddities/state';
import { fullMoonNight, lunation } from '../sim/weather/celestial';
import type { GameEvents } from './events';

/**
 * Old Grigg and the funk in play. Anchor in the quiet cove on Cat Island, go over the side
 * into the rowboat on a full-moon night, and sit still on the oars; after a while something
 * hums under the boat, a scene plays, and a nip from his boot gives you the funk: a stronger
 * pull on the oars, more gulls, and a smell the saloon notices. The rules are pure, in
 * `sim/oddities/grigg.ts`; this wires them to the boat, the events and the HUD.
 */

export interface OdditiesDeps {
  ctx: GameContext;
  /** The sandbox events: the scene is one of them, played in place. */
  events: Pick<GameEvents, 'fire' | 'scene'>;
  /** The cove's middle in zone meters, when this zone has it. */
  spot(): { x: number; z: number } | undefined;
  /** Something else has your attention: the tutorial, danger, the law, a jail cell. */
  blocked(): boolean;
  notice(text: string): void;
}

export interface Oddities {
  /** Called each tick the boat is on the water ashore. */
  tick(
    boat: { x: number; z: number; speed: number },
    here: { from: string | undefined; anchor: { x: number; z: number } | undefined },
    dt: number,
  ): void;
  /** The funk on you, for the HUD: "The funk 7/10". */
  chip(): string | undefined;
  /** Multipliers the funk gives now (1 when you have none). */
  rowMul(): number;
  gullMul(): number;
  /** How many gulls circle you now (0 with no funk). */
  gulls(): number;
  /** Dev: skip the wait and the sky. */
  summon(): string | undefined;
  /** Dev: force a full-moon sky (true), a plain one (false) or the sky's own (undefined). */
  moon(on: boolean | undefined): void;
  /** Dev: put the funk on you at a level for some game days. */
  giveFunk(level: number, days: number): void;
  clear(): void;
  readonly state: OdditiesState;
}

export function attachOddities(deps: OdditiesDeps): Oddities {
  const { ctx } = deps;
  const now = (): number => ctx.state.environment.clock.gameSeconds;
  const st = (): OdditiesState => (ctx.state.oddities ??= {});
  let waitedS = 0;
  let hinted = false;
  let moonOverride: boolean | undefined;
  /** The scene is up and nothing has come of it yet. */
  let pending = false;

  const cue = (c: 'hum' | 'surface' | 'nip' | 'kiss' | 'sigh' | 'sink'): void => {
    const at = deps.spot();
    if (at) ctx.events.emit('GriggCue', { cue: c, at: { x: at.x, z: at.z } });
  };

  const lunationNow = (): number => lunation(calendarDate(now()));

  const meet = (): string | undefined => {
    const g = st().grigg;
    const id = g && g.visits > 0 ? GRIGG.againEvent : GRIGG.event;
    const r = deps.events.fire(id, undefined, { here: '' });
    if (typeof r === 'string') return r;
    countVisit(st());
    pending = true;
    cue('surface');
    return undefined;
  };

  const offResolved = ctx.events.on('EventResolved', (e) => {
    if (e.id !== GRIGG.event && e.id !== GRIGG.againEvent) return;
    pending = false;
    const first = (st().grigg?.visits ?? 0) <= 1;
    if (e.choice === 'nip' || e.choice === 'flatter') {
      cue(e.choice === 'nip' ? 'nip' : 'kiss');
      const { level } = grantFunk(st(), now(), lunationNow(), e.choice === 'flatter');
      const label = ODDITIES.rules.labels[level - 1] ?? 'The funk';
      deps.notice(`${label}. It will wear off in a day or two.`);
      if (first) deps.events.fire(GRIGG.paperEvent, undefined, { quiet: true });
    } else {
      recordMeeting(st(), lunationNow());
      log(ctx.state, now(), 'Rowed away from something humming in the cove.');
    }
  });
  void offResolved;

  // He goes when the dialog is put away: sinking back down with the funk given, or a sigh
  // behind you if you rowed away.
  const offClosed = ctx.events.on('EventSceneClosed', (e) => {
    if (e.id !== GRIGG.event && e.id !== GRIGG.againEvent) return;
    cue(e.choice === 'nip' || e.choice === 'flatter' ? 'sink' : 'sigh');
  });
  void offClosed;

  return {
    tick(boat, here, dt) {
      const spot = deps.spot();
      if (!spot) return;
      const t = now();
      const sky = moonOverride ?? fullMoonNight(t, FULL_MOON_RULES);
      const anchorDistM = here.anchor
        ? Math.hypot(here.anchor.x - spot.x, here.anchor.z - spot.z)
        : Infinity;
      const why = whyNot({
        fromAnchor: here.from === 'anchor',
        anchorDistM,
        boatDistM: Math.hypot(boat.x - spot.x, boat.z - spot.z),
        speed: boat.speed,
        fullMoon: sky,
        cloud01: moonOverride ? 0 : ctx.weather.cloudAt(t),
        rain01: moonOverride ? 0 : ctx.weather.rainAt(t),
        lunation: lunationNow(),
        lastLunation: st().grigg?.lastLunation,
        blocked: deps.blocked() || pending || !!deps.events.scene(),
      });
      if (why) {
        waitedS = 0;
        hinted = false;
        return;
      }
      waitedS += dt;
      if (!hinted && waitedS >= ODDITIES.rules.waitS / 2) {
        hinted = true;
        deps.notice('Something hums under the boat. Low. Wobbly.');
        cue('hum');
      }
      if (waitedS >= ODDITIES.rules.waitS) {
        waitedS = 0;
        hinted = false;
        meet();
      }
    },
    chip() {
      const f = funkNow(ctx.state.oddities, now());
      return f ? `${f.label} ${f.stat}/10` : undefined;
    },
    rowMul() {
      const f = funkNow(ctx.state.oddities, now());
      return f ? funkEffects(f.level).rowMul : 1;
    },
    gulls() {
      const f = funkNow(ctx.state.oddities, now());
      return f ? funkEffects(f.level).gulls : 0;
    },
    gullMul() {
      const f = funkNow(ctx.state.oddities, now());
      return f ? funkEffects(f.level).gullMul : 1;
    },
    summon: meet,
    moon(on) {
      moonOverride = on;
    },
    giveFunk(level, days) {
      const g = (st().grigg ??= { visits: 0 });
      g.funk = { level, since: now(), until: now() + days * 86_400 };
    },
    clear() {
      delete ctx.state.oddities;
      pending = false;
    },
    get state() {
      return st();
    },
  };
}
