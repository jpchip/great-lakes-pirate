import type { InputContext } from '../../core/input';
import type { BuildAllow } from '../hideouts/build-tools';

/**
 * The tutorial (plan 13 §5.1): a few short lessons played in a throwaway run of their own,
 * started from the main menu's Tutorial. Nothing in it touches the saved run: it opens a
 * fresh world, is never saved, and ends back on the menu. Every lesson is a scenario, set
 * up as the dev jumps set a place up (the same URL switches: the zone, the weather, the
 * clock, an arena), plus where the ship lies, what's in her hold and on her rails, and the
 * buoys laid for it. Its steps tick themselves off from the game's events and a probe of
 * the game read a few times a second, as the First Week's do, so it teaches by doing.
 *
 * The lessons are set in the tutorial waters round Hermit Island in the Apostles (an
 * abandoned hideout site that's nobody's start), except the fight, which is an open-water
 * arena of its own, and the burglary, which is Bayfield's waterfront at night, alongside
 * its fish pier. A new lesson is one entry in `LESSONS`.
 */

export const TUTORIAL_ZONE = 'zone.apostles';
/** The site the rowing and building lessons use: unclaimed in every new run. */
export const TUTORIAL_SITE = 'site.hermit';

export type LessonId = 'sailing' | 'rowboat' | 'combat' | 'hideout' | 'stealth';

/** A point in the tutorial zone's meters, or one worked out from the site when it's laid. */
export type MarkAt =
  | { x: number; z: number }
  /** The middle of the site's build ground, ashore. */
  | { site: 'ground' }
  /** Where a man of the district's watch is now (his id). */
  | { npc: string }
  /** A door of the district's (its heist id). */
  | { door: string }
  /** The foot of your ship's gangway, where a crate goes aboard. */
  | { gangway: true };

/**
 * A buoy (afloat) or a marker flag (ashore) laid for the lesson; `none` is drawn nowhere,
 * only given on the card (a man, a door: the town shows them well enough).
 */
export interface TutorialMark {
  id: string;
  label: string;
  at: MarkAt;
  kind: 'buoy' | 'flag' | 'none';
}

/** Where the lesson opens. */
export type TutorialPlace =
  /** Hove to in open water under bare poles, heading `headingDeg`. */
  | { kind: 'sea'; x: number; z: number; headingDeg: number }
  /** At anchor in the site's anchorage, aboard. */
  | { kind: 'anchored' }
  /** At anchor in the site's anchorage, landed on its ground beside the boat. */
  | { kind: 'ashore' }
  /** In an open-water arena with a ship to take (a dev encounter's id). */
  | { kind: 'arena'; encounter: 'tug' }
  /** Tied up at a town's pier (a berth key, as `__glpFoot.dock` takes) and on foot on it. */
  | { kind: 'pier'; dock: string };

export interface TutorialSetup {
  /**
   * The boot's URL switches for the lesson (as a dev jump's): the weather, the wind, the
   * clock. The zone and the tutorial's own switch are added for every lesson.
   */
  params: Readonly<Record<string, string>>;
  place: TutorialPlace;
  /** Guns mounted before the lesson opens. */
  guns?: readonly { weapon: string; mount: 'bow' | 'port' | 'starboard' }[];
  /** Kegs of powder and shot stowed (each 10 charges). */
  powderKegs?: number;
  /** The hold's goods, replacing the starting cargo. */
  hold?: readonly { good: string; qty: number }[];
  /** The ship's stores set (a cosh, lockpicks), as if bought at the chandlery. */
  stores?: Readonly<Record<string, number>>;
  marks?: readonly TutorialMark[];
}

/**
 * What the game is doing, read a few times a second. Everything a step's check looks at;
 * the game fills it in, the lessons only read it.
 */
export interface TutorialProbe {
  /** The mode machine's mode: `sailing`, `onFoot`, `build`, `chart`… */
  mode: string;
  /** A screen is open over the game (the port, boarding, the stash). */
  overlay: boolean;
  ship: {
    x: number;
    z: number;
    /** Radians clockwise from north. */
    heading: number;
    /** As the helm shows it. */
    speedKn: number;
    /** The ordered sail, 0 (furled) … 3 (full). */
    sailLevel: number;
    /** The sweeps are out (R): the long oars that row her when the wind won't serve. */
    sweepsOut: boolean;
    anchored: boolean;
    /** Her hull is gone and she is going down. */
    foundering: boolean;
  };
  /** Where the captain is. */
  ashore: 'aboard' | 'boat' | 'foot';
  /** The boat's bow is on the beach. */
  boatBeached: boolean;
  /** On foot or in the boat: the captain's place, zone meters. */
  you: { x: number; z: number } | undefined;
  /** Aim mode is up (Tab). */
  aiming: boolean;
  /**
   * The tutorial site's build state: pieces planned (ghosts) and built, and whether any of
   * them stores goods (shelving, a crate stack).
   */
  build: { open: boolean; planned: number; built: number; storage: boolean };
  /** The marks laid, resolved to zone meters. */
  marks: Readonly<Record<string, { x: number; z: number }>>;
  /**
   * On foot in a town: how you move (`sneak` is crouched), the light gem's level
   * (`hidden`, `dim`, `lit`, `exposed`), the tool in hand, and what's in your arms.
   */
  foot: {
    gait: string | undefined;
    gem: string | undefined;
    tool: string | undefined;
    carryingBody: boolean;
    carryingCrate: boolean;
  };
}

/** A game event a step waits for, by name, with an optional test of its payload. */
export interface StepEvent {
  type: string;
  when?: (payload: Record<string, unknown>) => boolean;
}

/** The hideout lesson's palette: timber foundations and plank shelving, nothing else. */
const FOUNDATION = { id: 'build.foundation', variants: [0] } as const;
const SHELVING = { id: 'build.shelving' } as const;

export interface TutorialStep {
  id: string;
  /** What to do, in a line. */
  text: string;
  /** How, with the default keys (`keyText` swaps any that are rebound). */
  hint: string;
  /** The keys the hint names are read in this context. */
  keys: InputContext;
  /** Done when this event comes, or… */
  event?: StepEvent;
  /** …when this holds of the probe (`start` is the probe as the step began). */
  check?: (p: TutorialProbe, start: TutorialProbe) => boolean;
  /** A mark to steer for: the card gives its distance and bearing. */
  mark?: string;
  /** In build mode while this step is current, the palette is narrowed to this (the rest greyed). */
  build?: BuildAllow;
}

export interface Lesson {
  id: LessonId;
  title: string;
  /** One line for the menu. */
  blurb: string;
  /** The opening words on the HUD card. */
  intro: string;
  /** What the card says when every step is done. */
  outro: string;
  setup: TutorialSetup;
  steps: readonly TutorialStep[];
}

const near = (p: TutorialProbe, id: string, r: number): boolean => {
  const m = p.marks[id];
  if (!m) return false;
  const at = p.ashore === 'aboard' ? p.ship : p.you;
  return !!at && Math.hypot(at.x - m.x, at.z - m.z) <= r;
};

/** The buoys of the sailing lesson: north of Hermit, then in its western anchorage. */
const SAILING_MARKS: readonly TutorialMark[] = [
  { id: 'buoy.west', label: 'the first buoy', at: { x: 250, z: -950 }, kind: 'buoy' },
  { id: 'buoy.anchorage', label: 'the anchorage buoy', at: { x: 100, z: -715 }, kind: 'buoy' },
];

/**
 * What ends a lesson badly, with the line to show before it starts over: a ship that founders
 * (a lesson ship that runs onto the shore) would put you in the rowboat with nothing left to do.
 */
export function lessonFailure(p: TutorialProbe): string | undefined {
  return p.ship.foundering ? "She struck and is going down. Let's try that again." : undefined;
}

/** The lessons, in the menu's order (each is offered on its own; none needs another). */
export const LESSONS: readonly Lesson[] = [
  {
    id: 'sailing',
    title: 'Sailing',
    blurb: 'Make sail, steer by the wind, tack, row her in on the sweeps, and anchor.',
    intro:
      'Your schooner lies hove to north of Hermit Island with a fresh breeze out of the north. The wind is on the compass at the top of the screen.',
    outro:
      "She's anchored. That's the whole of it: sail across the wind or off it, tack to get to windward, row on the sweeps where the wind won't serve (a calm, a narrow harbor, a berth, out of irons), and anchor where it's shallow enough for the rode.",
    setup: {
      params: { weather: 'moderate', wind: '0', knots: '13', hour: '10', day: '1' },
      place: { kind: 'sea', x: 650, z: -930, headingDeg: 270 },
      marks: SAILING_MARKS,
    },
    steps: [
      {
        id: 'sail',
        text: 'Make sail and get her moving',
        hint: 'Press W to set more sail (S takes it in). Get her up to 2 knots.',
        keys: 'sailing',
        check: (p) => p.ship.sailLevel > 0 && p.ship.speedKn >= 2,
      },
      {
        id: 'buoy',
        text: 'Steer for the first buoy',
        hint: 'A and D put the helm over. The wind is on your beam: she sails best across it.',
        keys: 'sailing',
        mark: 'buoy.west',
        check: (p) => near(p, 'buoy.west', 45),
      },
      {
        id: 'tack',
        text: 'Tack: bring her bow through the wind',
        hint: 'Hold D to turn up into the wind and keep turning until the wind comes onto the other side. Do it in open water: the island shore will sink her. Keep some way on or she stalls in irons; if she does, bear away from the wind (the chip says which key) or press R to row her round on the sweeps.',
        keys: 'sailing',
        event: { type: 'ShipTacked' },
      },
      {
        id: 'run',
        text: 'Run down toward the anchorage buoy off Hermit Island',
        hint: 'Bear away and let her run with the wind behind her. Mind the island: the water shoals close in.',
        keys: 'sailing',
        mark: 'buoy.anchorage',
        check: (p) => near(p, 'buoy.anchorage', 200),
      },
      {
        id: 'furl',
        text: 'Take in all sail and let her lose way',
        hint: 'Press S until the sails are furled, then wait for her to slow below 1 knot.',
        keys: 'sailing',
        check: (p) => p.ship.sailLevel === 0 && p.ship.speedKn < 1,
      },
      {
        id: 'sweeps',
        text: 'Put out the sweeps',
        hint: 'Press R. The sweeps are long oars worked from the deck: slow, but they move her in a calm, straight into the wind or out of irons, and turn her where the rudder can’t.',
        keys: 'sailing',
        check: (p) => p.ship.sweepsOut,
      },
      {
        id: 'row',
        text: 'Row her up to the anchorage buoy',
        hint: 'With the sails furled, the sweeps pull her along at a knot or two. A and D turn her, even with almost no way on. R again ships them.',
        keys: 'sailing',
        mark: 'buoy.anchorage',
        check: (p) => p.ship.sweepsOut && near(p, 'buoy.anchorage', 30),
      },
      {
        id: 'anchor',
        text: 'Drop the anchor',
        hint: 'Hold X until the anchor goes; the sweeps come in with it. The rode reaches 30 m: in deeper water it won’t reach bottom.',
        keys: 'sailing',
        event: { type: 'AnchorDropped' },
      },
    ],
  },
  {
    id: 'rowboat',
    title: 'The rowboat',
    blurb: 'Put the boat over, row ashore, walk the island and row back.',
    intro:
      "You're at anchor off Hermit Island. The schooner can't come in close, so the boat takes you the last of the way.",
    outro:
      "Back aboard. Anchor off any island or beach and the boat takes you ashore; she's swamped in a big sea, so mind the weather.",
    setup: {
      params: { weather: 'light', wind: '270', hour: '10', day: '1' },
      place: { kind: 'anchored' },
      marks: [{ id: 'flag.ground', label: 'the flag', at: { site: 'ground' }, kind: 'flag' }],
    },
    steps: [
      {
        id: 'boat',
        text: 'Put the boat over the side and climb in',
        hint: 'Press G at anchor (or Go ashore on the HUD).',
        keys: 'sailing',
        check: (p) => p.ashore === 'boat',
      },
      {
        id: 'row',
        text: 'Row her in to the beach',
        hint: 'W pulls, S backs water, A and D turn her. Run her bow up on the shore.',
        keys: 'onFoot',
        mark: 'flag.ground',
        check: (p) => p.ashore === 'boat' && p.boatBeached,
      },
      {
        id: 'step',
        text: 'Step ashore',
        hint: 'Press F with her bow on the beach.',
        keys: 'onFoot',
        check: (p) => p.ashore === 'foot',
      },
      {
        id: 'walk',
        text: 'Walk up to the flag',
        hint: 'W A S D walk, Shift runs, the mouse looks about.',
        keys: 'onFoot',
        mark: 'flag.ground',
        check: (p) => p.ashore === 'foot' && near(p, 'flag.ground', 6),
      },
      {
        id: 'shove',
        text: 'Go back to the boat and shove off',
        hint: 'Walk to her and press F.',
        keys: 'onFoot',
        check: (p) => p.ashore === 'boat',
      },
      {
        id: 'aboard',
        text: 'Row out to the schooner and go aboard',
        hint: 'Bring the boat alongside her and press F.',
        keys: 'onFoot',
        check: (p) => p.ashore === 'aboard' && p.mode === 'sailing',
      },
    ],
  },
  {
    id: 'combat',
    title: 'Taking a ship',
    blurb: 'Aim the swivel, make a fish tug strike, board her and take her catch.',
    intro:
      'A fish tug is crossing ahead. You have a swivel gun on the bow and two kegs of powder. Warning shots across her bow may make her master give in without anyone hurt.',
    outro:
      "She's yours and let go. In a real run that's piracy: her crew will report it, and the law will come looking. Robbing ships is a choice, not the game's only way.",
    setup: {
      params: { weather: 'light', wind: '200', hour: '11', day: '1', encounter: 'tug' },
      place: { kind: 'arena', encounter: 'tug' },
      guns: [{ weapon: 'weapon.swivel', mount: 'bow' }],
      powderKegs: 2,
    },
    steps: [
      {
        id: 'aim',
        text: 'Man the guns',
        hint: 'Press Tab for aim mode (Tab again stands down). 1 picks the swivel on the bow.',
        keys: 'sailing',
        check: (p) => p.aiming,
      },
      {
        id: 'warning',
        text: 'Fire a warning shot across her bow',
        hint: 'C changes the shot to Warning shot. Lay the aim ahead of her with the mouse and click to fire.',
        keys: 'sailing',
        event: {
          type: 'WeaponFired',
          when: (e) => e['by'] === 'ship.player' && e['warning'] === true,
        },
      },
      {
        id: 'strike',
        text: 'Keep firing until she strikes her colors',
        hint: 'Close in: the swivel is short-ranged. When she strikes, she heaves to under a white flag.',
        keys: 'sailing',
        event: { type: 'MoraleBroken' },
      },
      {
        id: 'board',
        text: 'Come alongside and board her',
        hint: 'Tab to stand down, sail up close beside her, slow down and press F.',
        keys: 'sailing',
        event: { type: 'ShipSurrendered' },
      },
      {
        id: 'loot',
        text: 'Take what you want from her hold',
        hint: 'Click a lot to take it (Shift for all of it), then Done.',
        keys: 'sailing',
        event: { type: 'ShipLooted' },
      },
      {
        id: 'aftermath',
        text: 'Decide what becomes of her',
        hint: 'Letting her go is the mildest choice: nobody dies.',
        keys: 'sailing',
        event: { type: 'AftermathChosen' },
      },
    ],
  },
  {
    id: 'hideout',
    title: 'Building a hideout',
    blurb: 'Stake a claim on Hermit Island, lay a foundation, build shelving and stash goods.',
    intro:
      "You've landed below the old quarry on Hermit Island: nobody's ground, and yours if you build on it. Lumber and hardware are in the hold of the schooner at anchor.",
    outro:
      'The claim is staked and goods are stashed. Every hideout grows like this: plan pieces, Build, and the work passes the hours.',
    setup: {
      params: { weather: 'light', wind: '270', hour: '7', day: '1' },
      place: { kind: 'ashore' },
      hold: [
        { good: 'good.lumber', qty: 24 },
        { good: 'good.hardware', qty: 6 },
        { good: 'good.fresh_fish', qty: 4 },
      ],
      marks: [{ id: 'flag.ground', label: 'the flag', at: { site: 'ground' }, kind: 'flag' }],
    },
    steps: [
      {
        id: 'open',
        text: 'Open build mode',
        hint: 'Walk onto the site by the flag and press B.',
        keys: 'onFoot',
        mark: 'flag.ground',
        check: (p) => p.build.open,
      },
      {
        id: 'foundation',
        text: 'Lay out a foundation',
        hint: 'Pick Foundation on the palette, then click or drag on the ground. Pieces show green where they can go.',
        keys: 'build',
        build: { pieces: [FOUNDATION] },
        check: (p) => p.build.planned + p.build.built >= 1,
      },
      {
        id: 'storage',
        text: 'Put shelving on it to store goods',
        hint: 'Storage on the palette, then Shelving, and click on the foundation.',
        keys: 'build',
        build: { pieces: [FOUNDATION, SHELVING] },
        check: (p) => p.build.storage,
      },
      {
        id: 'build',
        text: 'Build it',
        hint: 'Press Build. The materials come from the hold, and the work takes some hours.',
        keys: 'build',
        build: { pieces: [FOUNDATION, SHELVING], build: true },
        check: (p, start) => p.build.built > start.build.built,
      },
      {
        id: 'close',
        text: 'Leave build mode',
        hint: 'Press B or Esc.',
        keys: 'build',
        build: { pieces: [] },
        check: (p) => p.mode === 'onFoot' && !p.build.open,
      },
      {
        id: 'stash',
        text: 'Stash the fish on your shelves',
        hint: 'Walk to the shelving, press F to open the stash, and move the fish across from the hold.',
        keys: 'onFoot',
        event: { type: 'StorageChanged', when: (e) => e['direction'] === 'in' },
      },
    ],
  },
  {
    id: 'stealth',
    title: 'Sneaking and stealing',
    blurb: 'Bayfield at night: keep to the dark, cosh a watchman, pick a lock, steal a crate.',
    intro:
      "Bayfield, near midnight. You've tied up at the fish pier. Hollister's warehouse up the wharf has salted fish in it and a watchman walking round it. You've a cosh and lockpicks from the chandlery.",
    outro:
      "The crate's aboard, and it's hot: the law knows Hollister's marks, so sell it to a fence, not a merchant. Another way past a constable is the purse (5 on the belt): face him and offer a bribe. He may take it and look away for the night, or refuse and report you.",
    setup: {
      params: { weather: 'clear', wind: '270', hour: '23', day: '1' },
      place: { kind: 'pier', dock: 'bayfield_fish' },
      stores: { 'store.cosh': 1, 'store.lockpicks': 4 },
      marks: [
        {
          id: 'npc.watchman',
          label: 'the watchman',
          at: { npc: 'watchman.hollister_warehouse' },
          kind: 'none',
        },
        {
          id: 'door.warehouse',
          label: 'the door',
          at: { door: 'hollister_warehouse.door0' },
          kind: 'none',
        },
        { id: 'gangway', label: 'your gangway', at: { gangway: true }, kind: 'none' },
      ],
    },
    steps: [
      {
        id: 'crouch',
        text: 'Crouch down in the shadows',
        hint: 'Hold C to crouch: slower, but quiet and low. The gem at the bottom of the screen shows how lit you are. Find a spot out of the lamplight where it goes dark.',
        keys: 'onFoot',
        check: (p) => p.foot.gait === 'sneak' && p.foot.gem === 'hidden',
      },
      {
        id: 'cosh',
        text: 'Take the cosh in hand',
        hint: 'Press 1 for the cosh. The belt is at the bottom: anyone who sees you holding it knows you mean trouble, so draw it in the dark.',
        keys: 'onFoot',
        check: (p) => p.foot.tool === 'tool.cosh',
      },
      {
        id: 'knock',
        text: 'Knock out the warehouse watchman',
        hint: 'Creep up behind him, out of the corner of his eye, and press F when the prompt says Knock out. If he sees you, his eyes on the HUD fill and he raises the alarm.',
        keys: 'onFoot',
        mark: 'npc.watchman',
        event: { type: 'KnockedOut' },
      },
      {
        id: 'body',
        text: 'Carry him off and hide him in the dark',
        hint: 'Hold F to pick him up (you are slow and easy to spot with a man on your shoulder); press F again to put him down. A man found out cold raises the alarm.',
        keys: 'onFoot',
        event: { type: 'BodyDropped' },
      },
      {
        id: 'lock',
        text: 'Pick the warehouse lock',
        hint: 'Hold F at the door. A pick may break; you have four. Locks are only locked at night.',
        keys: 'onFoot',
        mark: 'door.warehouse',
        event: { type: 'LockPicked' },
      },
      {
        id: 'crate',
        text: 'Lift a crate of fish',
        hint: 'Inside, hold F at the stacked crates. With your arms full you can’t run, fight or climb.',
        keys: 'onFoot',
        event: { type: 'CrateLifted' },
      },
      {
        id: 'stow',
        text: 'Carry it aboard your schooner',
        hint: 'Back down the wharf to your gangway and press F. Keep out of the light: a man carrying a crate at midnight is a thief.',
        keys: 'onFoot',
        mark: 'gangway',
        event: { type: 'CrateStowed' },
      },
    ],
  },
];

export function lessonDef(id: string | null | undefined): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

/** The lesson after `id`, for "Next lesson"; undefined after the last. */
export function nextLesson(id: LessonId): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i >= 0 ? LESSONS[i + 1] : undefined;
}

/**
 * The boot's switches for a lesson: the tutorial's own, its zone, and the lesson's weather
 * and clock, over whatever else the address bar carries (`debug`, `quality`). Any place
 * switch on the address bar goes: the lesson says where it starts.
 */
export function lessonParams(lesson: Lesson, current: URLSearchParams): URLSearchParams {
  const out = new URLSearchParams();
  const PLACE = ['zone', 'entry', 'harbor', 'spawn', 'light', 'site', 'ashore', 'encounter'];
  const LESSON = ['weather', 'wind', 'knots', 'rain', 'fog', 'cloud', 'storm', 'gale', 'hour'];
  for (const [k, v] of current) {
    if (PLACE.includes(k) || LESSON.includes(k) || k === 'tutorial' || k === 'day') continue;
    if (k === 'newrun' || k === 'seed' || k === 'date' || k === 'ship') continue;
    out.append(k, v);
  }
  out.set('tutorial', lesson.id);
  out.set('zone', TUTORIAL_ZONE);
  for (const [k, v] of Object.entries(lesson.setup.params)) out.set(k, v);
  const p = lesson.setup.place;
  if (p.kind === 'sea') out.set('spawn', `${p.x},${p.z},${p.headingDeg}`);
  return out;
}

/**
 * The address bar's switches for going back to the main menu from a lesson: the lesson's
 * own and every place switch dropped, and `menu=tutorial` so the menu opens on the list.
 */
export function tutorialExitParams(current: URLSearchParams): URLSearchParams {
  const out = new URLSearchParams();
  const DROP = [
    'tutorial',
    'zone',
    'entry',
    'harbor',
    'spawn',
    'light',
    'site',
    'ashore',
    'encounter',
    'play',
    ...Object.keys(LESSONS.reduce((all, l) => ({ ...all, ...l.setup.params }), {})),
  ];
  for (const [k, v] of current) if (!DROP.includes(k)) out.append(k, v);
  out.set('menu', 'tutorial');
  return out;
}

/** A lesson under way: its step, and the probe as that step began. */
export interface TutorialProgress {
  lesson: LessonId;
  /** The step being worked on; `steps.length` once all are done. */
  step: number;
  /** Real seconds since the lesson opened. */
  elapsedS: number;
  start: TutorialProbe | undefined;
  /** An awaited event came for this step (its check, if any, still has to hold). */
  heard: boolean;
}

export function startProgress(lesson: LessonId): TutorialProgress {
  return { lesson, step: 0, elapsedS: 0, start: undefined, heard: false };
}

export function lessonComplete(p: TutorialProgress): boolean {
  const lesson = lessonDef(p.lesson);
  return !!lesson && p.step >= lesson.steps.length;
}

/** An event from the game: notes it against the step waiting on it. */
export function hearEvent(p: TutorialProgress, type: string, payload: unknown): void {
  const step = lessonDef(p.lesson)?.steps[p.step];
  if (!step?.event || step.event.type !== type) return;
  const body =
    typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : {};
  if (step.event.when && !step.event.when(body)) return;
  p.heard = true;
}

/**
 * Moves the lesson on by the probe: every step whose event has come (if it waits for one)
 * and whose check holds is ticked off, and the next begins. Returns the steps ticked now.
 */
export function advance(p: TutorialProgress, probe: TutorialProbe): TutorialStep[] {
  const lesson = lessonDef(p.lesson);
  if (!lesson) return [];
  const done: TutorialStep[] = [];
  // At most a few at once: a check that already holds as its step begins goes straight by.
  for (let guard = 0; guard < lesson.steps.length; guard++) {
    const step = lesson.steps[p.step];
    if (!step) break;
    p.start ??= probe;
    const eventOk = !step.event || p.heard;
    const checkOk = !step.check || step.check(probe, p.start);
    if (!eventOk || !checkOk) break;
    done.push(step);
    p.step++;
    p.start = probe;
    p.heard = false;
  }
  return done;
}

/** Compass words for a bearing, radians from north. */
export function compassWord(bearing: number): string {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const i = Math.round(((bearing % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 4)) % 8;
  return names[i] ?? 'N';
}

/** Where a mark lies from the ship or the captain, for the card: "320 m, NE". */
export function markLine(probe: TutorialProbe, markId: string): string | undefined {
  const m = probe.marks[markId];
  const at = probe.ashore === 'aboard' ? probe.ship : probe.you;
  if (!m || !at) return undefined;
  const d = Math.hypot(m.x - at.x, m.z - at.z);
  const bearing = Math.atan2(m.x - at.x, -(m.z - at.z));
  return `${Math.round(d)} m, ${compassWord(bearing)}`;
}

/** What the HUD card shows. */
export interface TutorialSnapshot {
  lesson: LessonId;
  title: string;
  intro: string;
  /** 1-based number of the step under way; 0 once done. */
  number: number;
  total: number;
  step: { text: string; hint: string; keys: InputContext; mark: string | undefined } | undefined;
  /** The steps already done, oldest first. */
  done: readonly string[];
  complete: boolean;
  outro: string;
  next: { id: LessonId; title: string } | undefined;
}

export function tutorialSnapshot(
  p: TutorialProgress,
  probe: TutorialProbe | undefined,
): TutorialSnapshot | undefined {
  const lesson = lessonDef(p.lesson);
  if (!lesson) return undefined;
  const step = lesson.steps[p.step];
  const next = nextLesson(lesson.id);
  return {
    lesson: lesson.id,
    title: lesson.title,
    intro: lesson.intro,
    number: step ? p.step + 1 : 0,
    total: lesson.steps.length,
    step: step && {
      text: step.text,
      hint: step.hint,
      keys: step.keys,
      mark: step.mark && probe ? markLine(probe, step.mark) : undefined,
    },
    done: lesson.steps.slice(0, p.step).map((s) => s.text),
    complete: !step,
    outro: lesson.outro,
    next: next && { id: next.id, title: next.title },
  };
}
