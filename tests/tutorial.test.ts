import { describe, expect, it } from 'vitest';
import {
  advance,
  compassWord,
  hearEvent,
  lessonComplete,
  lessonDef,
  lessonFailure,
  lessonParams,
  LESSONS,
  markLine,
  nextLesson,
  startProgress,
  tutorialExitParams,
  tutorialSnapshot,
  TUTORIAL_ZONE,
  type TutorialProbe,
} from '../src/sim/tutorial/lessons';
import { categoryAllowed, pieceAllowed } from '../src/sim/hideouts/build-tools';
import { tutorialWorld } from '../src/sim/tutorial/world';
import { gameCombat } from '../src/sim/combat/defs';
import { findStructure } from '../src/sim/hideouts/structures';
import { siteDef } from '../src/sim/hideouts/stash';
import { TUTORIAL_SITE } from '../src/sim/tutorial/lessons';

function probe(over: Partial<TutorialProbe> = {}): TutorialProbe {
  return {
    mode: 'sailing',
    overlay: false,
    ship: {
      x: 650,
      z: -930,
      heading: -Math.PI / 2,
      speedKn: 0,
      sailLevel: 0,
      sweepsOut: false,
      anchored: false,
      foundering: false,
    },
    ashore: 'aboard',
    boatBeached: false,
    you: undefined,
    aiming: false,
    build: { open: false, planned: 0, built: 0, storage: false },
    marks: { 'buoy.west': { x: 250, z: -950 }, 'buoy.anchorage': { x: 100, z: -715 } },
    foot: {
      gait: undefined,
      gem: undefined,
      tool: undefined,
      carryingBody: false,
      carryingCrate: false,
    },
    ...over,
  };
}

describe('tutorial lessons (plan 13 §5.1)', () => {
  it('has the five lessons, each with steps, in the menu order', () => {
    expect(LESSONS.map((l) => l.id)).toEqual([
      'sailing',
      'rowboat',
      'combat',
      'hideout',
      'stealth',
    ]);
    for (const l of LESSONS) {
      expect(l.steps.length).toBeGreaterThan(3);
      expect(new Set(l.steps.map((s) => s.id)).size).toBe(l.steps.length);
      // Every step is ticked by something.
      for (const s of l.steps) expect(!!s.event || !!s.check).toBe(true);
      // A step's mark is one the lesson lays.
      const marks = new Set((l.setup.marks ?? []).map((m) => m.id));
      for (const s of l.steps) if (s.mark) expect(marks.has(s.mark)).toBe(true);
    }
    expect(nextLesson('sailing')?.id).toBe('rowboat');
    expect(nextLesson('hideout')?.id).toBe('stealth');
    expect(nextLesson('stealth')).toBeUndefined();
  });

  it('uses a site that is nobody’s start, so it is unclaimed in every new world', () => {
    const site = siteDef(TUTORIAL_SITE);
    expect(site?.zone).toBe(TUTORIAL_ZONE);
    expect(site?.startFor ?? []).toEqual([]);
  });

  it('ticks the sailing lesson off from the probe and the events', () => {
    const p = startProgress('sailing');
    expect(advance(p, probe())).toEqual([]);
    // Sail set but not yet moving: not done.
    expect(advance(p, probe({ ship: { ...probe().ship, sailLevel: 3, speedKn: 1 } }))).toEqual([]);
    const sailing = { ...probe().ship, sailLevel: 3, speedKn: 4 };
    expect(advance(p, probe({ ship: sailing })).map((s) => s.id)).toEqual(['sail']);
    // Within reach of the first buoy.
    expect(advance(p, probe({ ship: { ...sailing, x: 270, z: -940 } })).map((s) => s.id)).toEqual([
      'buoy',
    ]);
    // A jibe is not a tack; a tack is.
    hearEvent(p, 'ShipJibed', { shipId: undefined, uncontrolled: false });
    expect(advance(p, probe({ ship: sailing }))).toEqual([]);
    hearEvent(p, 'ShipTacked', { shipId: undefined });
    expect(advance(p, probe({ ship: sailing })).map((s) => s.id)).toEqual(['tack']);
    expect(advance(p, probe({ ship: { ...sailing, x: 110, z: -700 } })).map((s) => s.id)).toEqual([
      'run',
    ]);
    const stopped = { ...sailing, x: 90, z: -680, sailLevel: 0, speedKn: 0.4 };
    expect(advance(p, probe({ ship: stopped })).map((s) => s.id)).toEqual(['furl']);
    // The sweeps out, but not yet up to the buoy; then rowed up to it.
    const sweeping = { ...stopped, sweepsOut: true, speedKn: 1.5 };
    expect(advance(p, probe({ ship: sweeping })).map((s) => s.id)).toEqual(['sweeps']);
    expect(advance(p, probe({ ship: { ...stopped, x: 100, z: -705 } }))).toEqual([]);
    const there = { ...sweeping, x: 100, z: -705 };
    expect(advance(p, probe({ ship: there })).map((s) => s.id)).toEqual(['row']);
    expect(lessonComplete(p)).toBe(false);
    hearEvent(p, 'AnchorDropped', { shipId: undefined });
    expect(advance(p, probe({ ship: there })).map((s) => s.id)).toEqual(['anchor']);
    expect(lessonComplete(p)).toBe(true);
  });

  it('an event heard for a later step does not count for it', () => {
    const p = startProgress('sailing');
    hearEvent(p, 'AnchorDropped', {});
    hearEvent(p, 'ShipTacked', {});
    expect(p.heard).toBe(false);
  });

  it('tests an event’s payload: only the player’s warning shot counts', () => {
    const p = startProgress('combat');
    advance(p, probe({ aiming: true }));
    expect(p.step).toBe(1);
    hearEvent(p, 'WeaponFired', { by: 'dev.tug', warning: true });
    hearEvent(p, 'WeaponFired', { by: 'ship.player', warning: false });
    expect(p.heard).toBe(false);
    hearEvent(p, 'WeaponFired', { by: 'ship.player', warning: true });
    expect(advance(p, probe()).map((s) => s.id)).toEqual(['warning']);
  });

  it('a check held from the step before ticks only once each', () => {
    // The rowboat: in the boat and beached at once ticks "boat" and "row" together, then
    // waits on foot.
    const p = startProgress('rowboat');
    const beached = probe({ ashore: 'boat', boatBeached: true, you: { x: 160, z: -700 } });
    expect(advance(p, beached).map((s) => s.id)).toEqual(['boat', 'row']);
    expect(advance(p, beached)).toEqual([]);
  });

  it('the hideout lesson counts what is built against the start of the step', () => {
    const p = startProgress('hideout');
    const b = (build: Partial<TutorialProbe['build']>, mode = 'build') =>
      probe({
        mode,
        ashore: 'foot',
        build: { open: mode === 'build', planned: 0, built: 0, storage: false, ...build },
      });
    expect(advance(p, b({})).map((s) => s.id)).toEqual(['open']);
    expect(advance(p, b({ planned: 4 })).map((s) => s.id)).toEqual(['foundation']);
    expect(advance(p, b({ planned: 5, storage: true })).map((s) => s.id)).toEqual(['storage']);
    expect(advance(p, b({ planned: 5, storage: true }))).toEqual([]);
    expect(advance(p, b({ built: 5, storage: true })).map((s) => s.id)).toEqual(['build']);
    expect(advance(p, b({ built: 5, storage: true }, 'onFoot')).map((s) => s.id)).toEqual([
      'close',
    ]);
    hearEvent(p, 'StorageChanged', { hideout: 'hideout.hermit', direction: 'out', cents: 100 });
    expect(advance(p, b({ built: 5 }, 'onFoot'))).toEqual([]);
    hearEvent(p, 'StorageChanged', { hideout: 'hideout.hermit', direction: 'in', good: 'x' });
    expect(advance(p, b({ built: 5 }, 'onFoot')).map((s) => s.id)).toEqual(['stash']);
    expect(lessonComplete(p)).toBe(true);
  });

  it('the burglary: crouched in the dark, the cosh, the watchman, the lock, the crate aboard', () => {
    const p = startProgress('stealth');
    const foot = (f: Partial<TutorialProbe['foot']>) =>
      probe({
        mode: 'onFoot',
        ashore: 'foot',
        you: { x: 0, z: 0 },
        foot: { ...probe().foot, ...f },
      });
    // Crouched under a lamp is not hidden; crouched in the dark is.
    expect(advance(p, foot({ gait: 'sneak', gem: 'lit' }))).toEqual([]);
    expect(advance(p, foot({ gait: 'walk', gem: 'hidden' }))).toEqual([]);
    expect(advance(p, foot({ gait: 'sneak', gem: 'hidden' })).map((s) => s.id)).toEqual(['crouch']);
    expect(advance(p, foot({ tool: 'tool.cosh' })).map((s) => s.id)).toEqual(['cosh']);
    // The watch's own events, heard from off the bus.
    for (const [type, id] of [
      ['KnockedOut', 'knock'],
      ['BodyDropped', 'body'],
      ['LockPicked', 'lock'],
      ['CrateLifted', 'crate'],
      ['CrateStowed', 'stow'],
    ] as const) {
      expect(advance(p, foot({}))).toEqual([]);
      hearEvent(p, type, {});
      expect(advance(p, foot({})).map((s) => s.id)).toEqual([id]);
    }
    expect(lessonComplete(p)).toBe(true);
  });

  it('the card names the step, the mark’s distance and compass point, and what is done', () => {
    const p = startProgress('sailing');
    const pr = probe();
    advance(p, probe({ ship: { ...pr.ship, sailLevel: 3, speedKn: 4 } }));
    const snap = tutorialSnapshot(p, pr);
    expect(snap?.number).toBe(2);
    expect(snap?.total).toBe(8);
    expect(snap?.done).toEqual(['Make sail and get her moving']);
    expect(snap?.step?.mark).toBe('400 m, W');
    expect(markLine(pr, 'nowhere')).toBeUndefined();
    expect(compassWord(0)).toBe('N');
    expect(compassWord(Math.PI / 2)).toBe('E');
    expect(compassWord(-Math.PI / 4)).toBe('NW');
    p.step = 8;
    const done = tutorialSnapshot(p, pr);
    expect(done?.complete).toBe(true);
    expect(done?.step).toBeUndefined();
    expect(done?.next?.id).toBe('rowboat');
  });

  it('opens a lesson with its own switches over the address bar’s', () => {
    const lesson = lessonDef('sailing');
    if (!lesson) throw new Error('no sailing lesson');
    const q = lessonParams(lesson, new URLSearchParams('debug&quality=low&harbor=bayfield&hour=3'));
    expect(q.get('tutorial')).toBe('sailing');
    expect(q.get('zone')).toBe(TUTORIAL_ZONE);
    expect(q.get('spawn')).toBe('650,-930,270');
    expect(q.get('hour')).toBe('10');
    expect(q.has('harbor')).toBe(false);
    expect(q.has('debug')).toBe(true);
    expect(q.get('quality')).toBe('low');
    const combat = lessonDef('combat');
    if (!combat) throw new Error('no combat lesson');
    expect(lessonParams(combat, q).get('encounter')).toBe('tug');
    expect(lessonParams(combat, q).has('spawn')).toBe(false);

    const out = tutorialExitParams(q);
    expect(out.get('menu')).toBe('tutorial');
    expect([...out.keys()].sort()).toEqual(['debug', 'menu', 'quality']);
  });

  it('builds each lesson’s world with its hold, guns, powder and stores, and never a First Week', () => {
    const stealth = lessonDef('stealth');
    if (!stealth) throw new Error('no stealth lesson');
    const s = tutorialWorld(stealth);
    expect(s.player.stores['store.cosh']).toBe(1);
    expect(s.player.stores['store.lockpicks']).toBe(4);
    expect(s.player.purse).toBeGreaterThan(0);
    const combat = lessonDef('combat');
    const hideout = lessonDef('hideout');
    if (!combat || !hideout) throw new Error('missing lessons');
    const w = tutorialWorld(combat);
    expect(w.player.location).toEqual({ mode: 'zone', zoneId: TUTORIAL_ZONE });
    expect(w.firstWeek).toBeUndefined();
    expect(w.player.ship?.weapons).toContainEqual({ weapon: 'weapon.swivel', mount: 'bow' });
    expect(w.player.cargo.find((s) => s.good === gameCombat().powder.good)?.qty).toBe(2);
    // The same lake every time.
    expect(tutorialWorld(combat).environment.rng).toEqual(w.environment.rng);
    const h = tutorialWorld(hideout);
    expect(h.player.cargo.find((s) => s.good === 'good.lumber')?.qty).toBe(24);
    // Enough on hand for the lesson: a 2×2 timber foundation and shelving.
    const cost = (id: string) => findStructure(id)?.variants[0]?.cost ?? {};
    const lumber =
      4 * (cost('build.foundation')['good.lumber'] ?? 0) +
      (cost('build.shelving')['good.lumber'] ?? 0);
    expect(h.player.cargo.find((s) => s.good === 'good.lumber')?.qty).toBeGreaterThanOrEqual(
      lumber,
    );
  });
});

describe('a lesson gone wrong', () => {
  it('starts over when the ship founders, and not before', () => {
    const base = probe();
    expect(lessonFailure(base)).toBeUndefined();
    const sinking = probe({ ship: { ...base.ship, foundering: true } });
    expect(lessonFailure(sinking)).toContain('try that again');
  });
});

describe('the hideout lesson narrows the build palette', () => {
  const steps = lessonDef('hideout')?.steps ?? [];
  const allowOf = (id: string) => steps.find((x) => x.id === id)?.build;

  it('allows nothing outside the lesson', () => {
    expect(pieceAllowed(undefined, 'build.wall')).toBe(true);
    expect(categoryAllowed(undefined, 'wall')).toBe(true);
    for (const l of LESSONS.filter((x) => x.id !== 'hideout'))
      for (const st of l.steps) expect(st.build).toBeUndefined();
  });

  it('allows only timber foundations on the foundation step', () => {
    const a = allowOf('foundation');
    expect(pieceAllowed(a, 'build.foundation', 0)).toBe(true);
    expect(pieceAllowed(a, 'build.foundation', 1)).toBe(false);
    expect(pieceAllowed(a, 'build.shelving')).toBe(false);
    expect(categoryAllowed(a, 'wall')).toBe(false);
    expect(a?.build).toBeUndefined();
  });

  it('adds shelving on the storage step, and Build only on the build step', () => {
    expect(pieceAllowed(allowOf('storage'), 'build.shelving', 0)).toBe(true);
    expect(categoryAllowed(allowOf('storage'), 'storage')).toBe(true);
    expect(steps.filter((x) => x.build?.build).map((x) => x.id)).toEqual(['build']);
  });

  it('names real pieces and materials', () => {
    for (const st of steps)
      for (const p of st.build?.pieces ?? []) {
        const d = findStructure(p.id);
        expect(d, p.id).toBeTruthy();
        for (const v of p.variants ?? []) expect(d?.variants[v], `${p.id}/${v}`).toBeTruthy();
      }
  });
});
