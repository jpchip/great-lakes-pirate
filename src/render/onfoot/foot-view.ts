import { createWinterView, type WinterFrame } from './winter-view';
import { createWorkSiteView, type WorkSiteFrame } from './work-site-view';
import { createWildlifeView, type WildlifeFrameView } from './wildlife-view';
import * as THREE from 'three';
import type { DistrictModel } from '../../gameplay/district/district';
import type { DistrictFrame } from '../../gameplay/district/ground';
import { DEFAULT_CONTROLLER, type Gait } from '../../gameplay/onfoot/controller';
import { portraitDef } from '../../sim/character/backgrounds';
import { captainClip, idleFor, npcClip, type CaptainAct } from '../characters/figure-clips';
import { lookFromPortrait, type Look } from '../characters/looks';
import { OutlineSettings } from '../style/outline';
import { createFigures } from './figures';
import { crateTint, droppedCrateGeometry } from './crate-mesh';
import { ROWBOAT } from '../../sim/ashore/rowboat';
import { PALETTE } from '../style/palette';
import { box, frustum, merged, part, place } from '../style/parts';
import { createLampPools } from '../district/district-view';
import {
  createStylizedMaterial,
  type LampPoolUniforms,
  type StyleLighting,
} from '../style/stylized-material';

/**
 * The captain on foot and the ship's boat (Phase 7 piece A), and everyone else ashore.
 * People are piece B's humanoid (`figures.ts`), dressed from the portrait preset and by
 * trade, once the bodies have loaded; until then, or if they can't load, the capsule
 * stand-ins in a coat and hat draw them. The boat is a small clinker-ish hull.
 */

/** What main hands the scene each frame while you're ashore, interpolated already. */
export interface FootFrame {
  /** Where the camera stands and looks, zone meters. */
  camera: {
    position: { x: number; y: number; z: number };
    target: { x: number; y: number; z: number };
  };
  captain: {
    x: number;
    y: number;
    z: number;
    heading: number;
    crouching: boolean;
    /** Hidden while you sit in the boat (the boat draws you), or aboard. */
    visible: boolean;
    swimming: boolean;
    /** Leaning (Q/E): where the head is from the feet, zone meters; the figure tips toward it. */
    lean?: { x: number; z: number };
    /** The portrait preset (`data/portraits.json`) the body is dressed from. */
    portrait?: string | undefined;
    /** The controller's gait and horizontal speed (m/s), for the body's clip. */
    gait?: Gait | undefined;
    speed?: number | undefined;
    /** Arms full: a crate, a man over the shoulder, a carcass. */
    carrying?: boolean | undefined;
    /** A crate in the arms (heist crate, kerosene case, salvage): drawn held. */
    load?: { good?: string | undefined } | undefined;
    /** F held at a held job (a lock, rope on a man, a dig). */
    working?: boolean | undefined;
    /** The last thing the hands did (a blow, a throw), with a count that grows each time. */
    act?: { kind: CaptainAct; ageS: number; n: number } | undefined;
  };
  boat:
    | {
        x: number;
        z: number;
        heading: number;
        /** Drawn up on the beach: she sits on the sand, a little bow-up. */
        beached: boolean;
        /** Someone at the oars. */
        manned: boolean;
      }
    | undefined;
  /** Cast away from a lost ship: hers isn't drawn. */
  shipGone?: boolean;
  /**
   * The docks district you're walking (Phase 7), drawn in its own frame placed on the
   * zone; `focus` is you in its local meters (lamp pools near you, the roof you're under).
   */
  district?:
    | {
        /** The harbor it stands on: that harbor's kit buildings give way to it. */
        harbor: string;
        model: DistrictModel;
        frame: DistrictFrame;
        focus: { x: number; y: number; z: number };
        /** Lamps put out (indexes into `model.lamps`): no pool, dark glass. */
        doused?: readonly number[];
        /** Doors locked now (ids in `model.doors`): their leaves drawn shut, the rest open. */
        shut?: readonly string[];
      }
    | undefined;
  /** Crates put down ashore, zone meters. */
  crates?:
    readonly { x: number; y: number; z: number; heading: number; good: string }[] | undefined;
  /** The foreman's carry: crates left at the pickup and on the stack, zone meters. */
  work?: WorkSiteFrame | undefined;
  /** The watch, zone meters (Phase 7 piece D's guards). */
  guards?: readonly GuardFrame[] | undefined;
  /** Winter on foot (Phase 9 piece M): the sled, your prints, the ice road. */
  winter?: WinterFrame | undefined;
  /** The island's animals, deer sign and traplines, and a carcass carried (piece V). */
  wildlife?: WildlifeFrameView | undefined;
}

export interface GuardFrame {
  id: string;
  /** `npc.watchman`, `npc.constable`, `npc.sailor`, `npc.marshal`, `npc.keeper`, a resident's. */
  type: string;
  /** The FSM state: down ones lie on the ground. */
  state: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  crouching: boolean;
  /** Their lantern is lit. */
  lantern: boolean;
  /** The controller's gait and horizontal speed (the watch); else worked out from motion. */
  gait?: Gait | undefined;
  speed?: number | undefined;
}

export interface FootView {
  readonly group: THREE.Group;
  /** Places the meshes; `waterY` is the sea's height at the boat. */
  update(frame: FootFrame | undefined, waterY: number): void;
  dispose(): void;
}

const COAT = 0x2f3a4c;
const SKIN = 0xc79a78;
const HAT = 0x1f1c19;
const OAR = 0x8a6a45;

function captainGeometry(
  height: number,
  coat = COAT,
  hat = HAT,
  scarfColor: number = PALETTE.canvas,
  tallHat = false,
): THREE.BufferGeometry {
  const r = DEFAULT_CONTROLLER.radius;
  const body = part(new THREE.CapsuleGeometry(r, height - 2 * r - 0.22, 3, 10), coat);
  body.translate(0, (height - 0.22) / 2, 0);
  const head = part(new THREE.SphereGeometry(0.13, 10, 8), SKIN);
  head.translate(0, height - 0.16, 0);
  const brim = frustum(0.2, 0.2, 0.03, 12, 0, height - 0.06, 0, hat);
  const crown = tallHat
    ? frustum(0.11, 0.13, 0.24, 12, 0, height - 0.04, 0, hat)
    : frustum(0.12, 0.13, 0.14, 12, 0, height - 0.04, 0, hat);
  // A pale scarf at the front, so which way you face reads from behind the shoulder.
  const scarf = box(0.22, 0.08, 0.08, 0, height - 0.42, -r + 0.04, scarfColor);
  return merged([body, head, brim, crown, scarf]);
}

/**
 * The watch as capsule figures like the captain's, the stand-ins until piece B's bodies
 * have loaded (`figures.ts`): the watchman in a brown coat, the constable in blue with
 * brass buttons and a tall hat, the marshal in a duster, the sailor in a pea coat.
 */
const GUARD_LOOKS: Record<string, { coat: number; hat: number; front: number; tall: boolean }> = {
  'npc.watchman': { coat: 0x6b4f35, hat: 0x2b241c, front: 0x8f8a7a, tall: false },
  'npc.constable': { coat: 0x1d2f5a, hat: 0x141c33, front: 0xc9a24a, tall: true },
  'npc.marshal': { coat: 0x9a8461, hat: 0x3b2e22, front: 0x6d5a3f, tall: false },
  'npc.sailor': { coat: 0x22262e, hat: 0x22262e, front: 0xd8d4c8, tall: false },
  // The Lighthouse Service's keepers (Phase 9 piece H): a navy uniform coat with brass buttons and a cap.
  'npc.keeper': { coat: 0x1c2638, hat: 0x1c2638, front: 0xb8963e, tall: false },
  // Behind the counters (piece F): a shopkeeper in shirtsleeves and an apron, the fence in black.
  'npc.shopkeeper': { coat: 0x7d7466, hat: 0x4a3f33, front: 0xe6e0d2, tall: false },
  'npc.fence': { coat: 0x26221f, hat: 0x26221f, front: 0x7a2f2a, tall: false },
  // The daytime crowd (0.7.1): a townsman in a brown coat, a dockhand in a blue shirt and cap.
  'npc.townsman': { coat: 0x5e4e3c, hat: 0x3a3028, front: 0x9c9284, tall: false },
  'npc.dockhand': { coat: 0x3d5068, hat: 0x2a2d33, front: 0xb8b0a0, tall: false },
  // The islands' people (Phase 9 piece Q): a fisherman in a tarred oilskin and sou'wester,
  // a farmer in a canvas coat and straw hat, a villager in a gray coat and cap.
  'npc.fisherman': { coat: 0x9a7f3c, hat: 0x6e5a2a, front: 0xd8cfb8, tall: false },
  'npc.farmer': { coat: 0x6f6448, hat: 0xc2a867, front: 0x5b4a39, tall: false },
  'npc.villager': { coat: 0x5a5a58, hat: 0x2e2c2a, front: 0xa59a88, tall: false },
};
const LANTERN_GLOW = 0xffc46b;

function boatGeometry(): THREE.BufferGeometry {
  const L = ROWBOAT.lengthM;
  const B = ROWBOAT.beamM;
  const fb = ROWBOAT.freeboardM;
  const parts: THREE.BufferGeometry[] = [];
  // The hull: a hollowed box with a pointed bow, in a few planks of white and a dark rail.
  const shape = new THREE.Shape([
    new THREE.Vector2(-B / 2, L / 2 - 0.2),
    new THREE.Vector2(B / 2, L / 2 - 0.2),
    new THREE.Vector2(B / 2, -L / 2 + 1.1),
    new THREE.Vector2(0, -L / 2),
    new THREE.Vector2(-B / 2, -L / 2 + 1.1),
  ]);
  const hull = new THREE.ExtrudeGeometry(shape, { depth: fb + 0.25, bevelEnabled: false });
  hull.rotateX(Math.PI / 2);
  hull.translate(0, fb, 0);
  parts.push(part(hull, PALETTE.hullWhite));
  // Thwarts and floorboards inside the rail, standing just proud of the hull's top face.
  parts.push(box(B - 0.1, 0.04, L - 1.6, 0, fb + 0.005, 0.3, PALETTE.deckWood));
  parts.push(box(B - 0.1, 0.06, 0.22, 0, fb + 0.02, 0.2, PALETTE.sparBrown));
  parts.push(box(B - 0.1, 0.06, 0.22, 0, fb + 0.02, 1.2, PALETTE.sparBrown));
  // The oars, shipped along the thwarts.
  for (const side of [-1, 1]) {
    parts.push(
      place(
        part(new THREE.BoxGeometry(0.06, 0.05, 2.6), OAR),
        side * (B / 2 - 0.15),
        fb + 0.1,
        0.4,
      ),
    );
  }
  return merged(parts);
}

export function createFootView(
  lighting: StyleLighting,
  /**
   * The lamp pool uniforms, shared with the district view so a figure under a saloon
   * lantern comes up as warm as the floor under them (plan 08 §14). Defaults to a fresh,
   * unlit set for callers that draw the captain without a district (none today).
   */
  pools: LampPoolUniforms = createLampPools(),
  /** The ink settings (resolution and width) shared with the ships. */
  outline: OutlineSettings = new OutlineSettings(),
): FootView {
  const group = new THREE.Group();
  group.name = 'on-foot';
  const figures = createFigures({ lighting, outline, pools });
  group.add(figures.group);
  /** Each NPC's last place and smoothed speed, for those the frame gives no speed. */
  const motion = new Map<string, { x: number; z: number; speed: number }>();
  let looks: { portrait: string | undefined; crate: number | undefined; look: Look } | undefined;
  const captainLook = (portrait: string | undefined, crate?: number): Look => {
    if (!looks || looks.portrait !== portrait || looks.crate !== crate) {
      const base = lookFromPortrait(portraitDef(portrait));
      looks = {
        portrait,
        crate,
        look:
          crate === undefined
            ? base
            : { ...base, held: 'crate', colors: { ...base.colors, prop: crate } },
      };
    }
    return looks.look;
  };
  // Crates set down: one mesh each, the geometry shared by tint.
  const crateGeos = new Map<number, THREE.BufferGeometry>();
  const crateMeshes: THREE.Mesh[] = [];
  const placeCrates = (list: FootFrame['crates']): void => {
    const n = list?.length ?? 0;
    while (crateMeshes.length < n) {
      const m = new THREE.Mesh(undefined, material);
      m.name = 'crate';
      group.add(m);
      crateMeshes.push(m);
    }
    crateMeshes.forEach((m, i) => {
      const c = list?.[i];
      m.visible = !!c;
      if (!c) return;
      const tint = crateTint(c.good);
      let geo = crateGeos.get(tint);
      if (!geo) crateGeos.set(tint, (geo = droppedCrateGeometry(tint)));
      m.geometry = geo;
      m.position.set(c.x, c.y, c.z);
      m.rotation.set(0, -c.heading, 0);
    });
  };
  let lastNow: number | undefined;
  const capsulesOnly =
    typeof location !== 'undefined' &&
    new URLSearchParams(location.search).get('body') === 'capsule';
  const cameraAt = new THREE.Vector3();
  const material = createStylizedMaterial('toon', lighting, { vertexColors: true, pools });
  const standGeo = captainGeometry(DEFAULT_CONTROLLER.standHeight);
  const crouchGeo = captainGeometry(DEFAULT_CONTROLLER.crouchHeight);
  // Snow lies on the boat but not on a walking figure's shoulders (piece L).
  const figure = createStylizedMaterial('toon', lighting, {
    vertexColors: true,
    pools,
    noSnow: true,
  });
  const captain = new THREE.Mesh(standGeo, figure);
  captain.name = 'captain';
  // The capsule stand-in's load: a box ahead of the chest.
  const loadBox = new THREE.Mesh(droppedCrateGeometry(crateTint(undefined)), figure);
  loadBox.position.set(0, 0.95, -0.38);
  loadBox.visible = false;
  captain.add(loadBox);
  const boat = new THREE.Mesh(boatGeometry(), material);
  boat.name = 'rowboat';
  boat.rotation.order = 'YXZ';
  // The rower: the captain's shape, sitting at the oars facing aft.
  const rower = new THREE.Mesh(crouchGeo, material);
  rower.position.set(0, ROWBOAT.freeboardM - 0.55, 0.7);
  rower.rotation.y = Math.PI;
  boat.add(rower);
  group.add(captain, boat);
  group.visible = false;
  const winter = createWinterView();
  group.add(winter.group);
  const wildlife = createWildlifeView(material);
  group.add(wildlife.group);
  const workSite = createWorkSiteView(material);
  group.add(workSite.group);
  const clock = { t: 0 };

  const guardGeo = new Map<string, THREE.BufferGeometry>();
  const guardShape = (type: string): THREE.BufferGeometry => {
    let g = guardGeo.get(type);
    if (!g) {
      const look = GUARD_LOOKS[type] ?? GUARD_LOOKS['npc.watchman'];
      g = captainGeometry(
        DEFAULT_CONTROLLER.standHeight,
        look?.coat,
        look?.hat,
        look?.front,
        look?.tall,
      );
      guardGeo.set(type, g);
    }
    return g;
  };
  const lanternMat = new THREE.MeshBasicMaterial({ color: LANTERN_GLOW });
  const lanternGeo = new THREE.BoxGeometry(0.14, 0.2, 0.14);
  const guardMeshes = new Map<string, { body: THREE.Mesh; lantern: THREE.Mesh }>();
  const guards = new THREE.Group();
  guards.name = 'guards';
  group.add(guards);
  const placeGuards = (list: readonly GuardFrame[] | undefined, dt: number): void => {
    const seen = new Set<string>();
    if (figures.ready) {
      for (const g of list ?? []) {
        seen.add(g.id);
        const was = motion.get(g.id);
        const moved = was && dt > 0 ? Math.hypot(g.x - was.x, g.z - was.z) / dt : 0;
        // A jump (a teleport, a fresh scene) is not a sprint.
        const raw = moved > 12 ? 0 : moved;
        const speed = g.speed ?? (was ? was.speed + (raw - was.speed) * Math.min(1, dt * 8) : 0);
        motion.set(g.id, { x: g.x, z: g.z, speed });
        figures.npc(g.id, g.type, {
          x: g.x,
          y: g.y,
          z: g.z,
          heading: g.heading,
          clip: npcClip({
            state: g.state,
            speed,
            gait: g.gait,
            crouching: g.crouching,
            lantern: g.lantern,
            idle: idleFor(g.type, g.id),
          }),
          glow: g.lantern,
        });
      }
      for (const id of motion.keys()) if (!seen.has(id)) motion.delete(id);
      for (const m of guardMeshes.values()) m.body.visible = false;
      return;
    }
    for (const g of list ?? []) {
      seen.add(g.id);
      let m = guardMeshes.get(g.id);
      if (!m) {
        const body = new THREE.Mesh(guardShape(g.type), material);
        body.name = `guard:${g.id}`;
        body.rotation.order = 'YXZ';
        const lantern = new THREE.Mesh(lanternGeo, lanternMat);
        lantern.position.set(0.32, 0.85, -0.05);
        body.add(lantern);
        guards.add(body);
        m = { body, lantern };
        guardMeshes.set(g.id, m);
      }
      const down = g.state === 'unconscious' || g.state === 'bound' || g.state === 'dead';
      m.body.visible = true;
      m.body.position.set(g.x, g.y + (down ? 0.25 : 0), g.z);
      m.body.rotation.set(down ? -Math.PI / 2 : g.crouching ? -0.35 : 0, -g.heading, 0);
      m.lantern.visible = g.lantern;
    }
    for (const [id, m] of guardMeshes) if (!seen.has(id)) m.body.visible = false;
  };

  /** A new act (its count grew) plays its clip from the start, even the same blow again. */
  let lastAct: number | undefined;
  const actRestart = (n: number | undefined): boolean => {
    const fresh = n !== undefined && n !== lastAct;
    lastAct = n;
    return fresh;
  };

  const UP = new THREE.Vector3(0, 1, 0);
  const yawQ = new THREE.Quaternion();
  const tiltQ = new THREE.Quaternion();
  const tiltAxis = new THREE.Vector3();
  return {
    group,
    update(frame, waterY) {
      group.visible = !!frame;
      if (!frame) {
        lastNow = undefined;
        return;
      }
      // `?body=capsule` keeps the stand-ins (comparing frames and calls with the bodies).
      if (!capsulesOnly) figures.load();
      const now = performance.now() / 1000;
      const dt = lastNow === undefined ? 1 / 60 : Math.min(0.1, Math.max(0, now - lastNow));
      lastNow = now;
      figures.begin();
      placeGuards(frame.guards, dt);
      clock.t += 1 / 60;
      winter.update(frame.winter, clock.t);
      const c = frame.captain;
      wildlife.update(frame.wildlife, c, clock.t);
      placeCrates(frame.crates);
      workSite.update(frame.work);
      // The crate shows while the carry pose does (swimming and the like drop it).
      const held = c.load && c.carrying && !c.swimming ? crateTint(c.load.good) : undefined;
      const body = figures.captain(captainLook(c.portrait, held));
      loadBox.visible = held !== undefined;
      captain.visible = c.visible && !body;
      captain.geometry = c.crouching || c.swimming ? crouchGeo : standGeo;
      captain.position.set(c.x, c.y, c.z);
      const rowing = !c.visible && !!frame.boat?.manned;
      // Heading is clockwise from north; three.js yaw is counter-clockwise.
      yawQ.setFromAxisAngle(UP, -c.heading);
      // Leaning tips the figure about its feet toward the head's offset.
      const lx = c.lean?.x ?? 0;
      const lz = c.lean?.z ?? 0;
      const m = Math.hypot(lx, lz);
      if (m > 1e-3) {
        const h = c.crouching ? DEFAULT_CONTROLLER.crouchHeight : DEFAULT_CONTROLLER.standHeight;
        tiltAxis.set(lz / m, 0, -lx / m);
        tiltQ.setFromAxisAngle(tiltAxis, Math.asin(Math.min(0.6, m / h)));
        captain.quaternion.multiplyQuaternions(tiltQ, yawQ);
      } else {
        captain.quaternion.copy(yawQ);
      }
      const b = frame.boat;
      boat.visible = !!b;
      if (b) {
        boat.position.set(b.x, b.beached ? Math.max(waterY, 0) - 0.25 : waterY - 0.2, b.z);
        boat.rotation.set(b.beached ? 0.06 : 0, -b.heading, 0);
        rower.visible = b.manned && !body;
      }
      if (body) {
        body.root.visible = c.visible || rowing;
        const clip = captainClip({
          gait: c.gait ?? (c.swimming ? 'swim' : c.crouching ? 'sneak' : 'idle'),
          speed: c.speed ?? 0,
          carrying: c.carrying,
          working: c.working,
          act: c.act,
          rowing,
        });
        if (rowing) {
          // On the thwart, facing aft: the boat carries you.
          if (body.root.parent !== boat) boat.add(body.root);
          body.root.position.copy(rower.position).setY(ROWBOAT.freeboardM - 0.42);
          body.root.rotation.set(0, Math.PI, 0);
          body.play(clip.clip, 0.2, clip.timeScale);
        } else {
          if (body.root.parent !== figures.group) figures.group.add(body.root);
          body.root.position.copy(captain.position);
          body.root.quaternion.copy(captain.quaternion);
          body.play(clip.clip, 0.2, clip.timeScale, clip.loop ?? false, actRestart(c.act?.n));
        }
      }
      cameraAt.set(frame.camera.position.x, frame.camera.position.y, frame.camera.position.z);
      figures.end(dt, cameraAt);
    },
    dispose() {
      for (const g of crateGeos.values()) g.dispose();
      loadBox.geometry.dispose();
      figures.dispose();
      winter.dispose();
      workSite.dispose();
      wildlife.dispose();
      for (const g of guardGeo.values()) g.dispose();
      lanternGeo.dispose();
      lanternMat.dispose();
      standGeo.dispose();
      crouchGeo.dispose();
      boat.geometry.dispose();
      material.dispose();
      figure.dispose();
    },
  };
}
