import * as THREE from 'three';
import type { AssetLoader } from '../core/assets';
import type { LoadedZone } from '../sim/terrain/load';
import { edgeVisibility, type ZoneEdge } from '../sim/terrain/zone-edge';
import type { TerrainBounds } from '../sim/terrain/zone-terrain';
import type { CoastRun } from '../sim/arena/coast';
import { createCoastMesh, disposeCoastMesh } from './arena/coast-view';
import { manifestFrame } from '../sim/terrain/zones';
import { zoneClearings } from '../sim/terrain/clearings';
import { placeZoneIslands } from '../sim/islands/on-foot';
import { createPoiView, type PoiView } from './onfoot/poi-view';
import { placeLegends } from '../sim/legends/legends';
import { interpolateTransform, type Entity, type GameWorld, type Transform } from '../gameplay/ecs';
import { sceneSpeed, DEFAULT_COMPRESSION } from '../core/coords';
import { R_SAILING, type ClockState } from '../core/time';
import type { LocalWeather } from '../sim/weather/local-weather';
import type { StubIsland } from '../sim/weather/shelter';
import { heightAt as seaHeightAt, seaScaleAt, type Sea } from '../sim/weather/waves';
import { CameraRig } from './camera-rig';
import type { GameRenderer } from './renderer';
import { createSchooner, styleSchooner, type SchoonerModel } from './ships/schooner';
import { liveried, schoonerLines, type SchoonerLines } from './ships/schooner-lines';
import type { NpcView } from './ships/npc-view';
import { schoonerLamps } from './ships/schooner-lamps';
import { createRunningLights, type RunningLights } from './ships/running-lights';
import { inkByDistance, OutlineSettings, type InkByDistance } from './style/outline';
import { StyleLighting } from './style/stylized-material';
import {
  createEnvironmentView,
  fogDensity,
  MAX_FOG_VISIBILITY_M,
  type EnvironmentView,
} from './environment';
import { createSky, setSkyQuality } from './sky';
import { createAtmosphere, type Atmosphere } from './atmosphere/atmosphere';
import { createLighthouses, type LighthouseView } from './lighthouses/lighthouses';
import { lampLevel, lightsIn } from '../sim/lighthouses';
import { createHarbors, type HarborView } from './harbors/harbors';
import { layoutHarbors, type HarborLayout } from '../sim/harbors';
import { createTerrainMaterial, type TerrainMaterial } from './terrain/terrain-material';
import { clearDistrictGroundClip, setDistrictGroundClip } from './terrain/district-clip';
import { createTerrainView, type TerrainView } from './terrain/terrain-mesh';
import {
  createPlantModels,
  createVegetationView,
  vegetationFades,
  type VegetationView,
} from './vegetation/vegetation';
import {
  createShipWake,
  measureWaterline,
  type ShipWake,
  type WakeShip,
  type WaterlineHull,
} from './water/wake';
import { createWater, WATER_FAR_RADIUS_M, type Water } from './water/water';
import { bakeShore } from './water/shore';
import { createFunkGulls, type FunkGullsView } from './ships/funk-gulls';
import { createSpray, type Spray } from './water/spray';
import { createShotView, type ShotView } from './shots';
import { createAimView, type AimPreviewView } from './aim-view';
import { createCombatFx, type CombatFx } from './combat-fx';
import type { ArcPreview } from '../sim/combat/aim';
import { createWindCues, type WindCues } from './water/wind-cues';
import { createFootView, type FootFrame } from './onfoot/foot-view';
import { createDistrictView, createLampPools, type DistrictView } from './district/district-view';
import { createHideoutSitesView, type HideoutSitesView } from './hideout/site-views';
import type { DistrictModel } from '../gameplay/district/district';
import { createWinterView, type WinterView } from './winter';
import { createCaveView, type CaveView } from './onfoot/cave-view';
import { placeZoneCaves } from '../sim/caves/caves';
import { setCaveClips } from './terrain/cave-clip';

const HORIZON = new THREE.Color(0xb7c6cf);
const NO_CAVES: ReadonlySet<string> = new Set();
const ZENITH = new THREE.Color(0x6f8ea3);

export interface TestScene {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly water: Water;
  /** Wind streaks and cat's-paws on the water. */
  readonly windCues: WindCues;
  readonly spray: Spray;
  /** The funk's gulls circling you (Old Grigg); main sets its source. */
  readonly funkGulls: FunkGullsView;
  /** Round shot in the air (Phase 6 piece A); `shots.source` is set by the combat core. */
  readonly shots: ShotView;
  /** The aim preview (Phase 6 piece B): `aimSource` gives what to draw each frame. */
  readonly aim: AimPreviewView;
  aimSource: (() => { preview: ArcPreview | undefined; ready: boolean } | undefined) | undefined;
  /** Smoke, flash, splinters and canvas; `fxWind` carries the smoke (m/s, zone axes). */
  readonly combatFx: CombatFx;
  readonly fxWind: { x: number; z: number };
  /** Every ship's bow wave and wake ribbons. */
  readonly wakes: ReadonlyMap<Entity, ShipWake>;
  /** NPC ships drawn (Phase 3 piece H), once the first one has appeared and loaded. */
  readonly npcs: NpcView | undefined;
  readonly environment: EnvironmentView;
  /** The sailing camera: chase/orbit, tactical zoom and spyglass (plan 02 §8). */
  readonly cameraRig: CameraRig;
  /** The zone's terrain data and its streamed meshes, when it loaded. */
  readonly zone: LoadedZone | undefined;
  readonly terrain: TerrainView | undefined;
  /** Trees and rocks on the zone's land, when it loaded. */
  readonly vegetation: VegetationView | undefined;
  /** Fog banks, rain and lightning (Phase 2 piece E). */
  readonly atmosphere: Atmosphere;
  /** The Apostles' lights, when the zone loaded (Phase 2 piece F). */
  readonly lighthouses: LighthouseView | undefined;
  /** Bayfield and Ashland, when the zone loaded (Phase 2 piece G). */
  readonly harbors: HarborView | undefined;
  readonly harborLayouts: readonly HarborLayout[];
  /**
   * Swaps the zone drawn (Phase 3 piece A): disposes the last zone's meshes, textures and
   * tile worker, and builds the new one's around the player ship. Undefined is open water.
   */
  setZone(zone: LoadedZone | undefined, edge?: ZoneEdge): void;
  /** Called after each setZone, e.g. for the dev overlay's terrain maps. */
  onZoneChange(listener: () => void): void;
  /**
   * An open-water arena (Phase 3 piece G): no zone, the chart's coast in view as low
   * silhouettes, and fog closing in toward the arena's edge. Undefined ends it.
   */
  setArena(arena: SceneArena | undefined): void;
  render(alpha: number, seaTime: number, frameSeconds: number): void;
  /** The lenses' clock, real seconds: detection reads it so the beam seen is the beam that hits. */
  readonly beamSeconds: number;
  /**
   * Ashore (Phase 7 piece A): while set, the camera stands where it says and the captain
   * and the boat are drawn, instead of the sailing camera following the ship.
   */
  foot: FootFrame | undefined;
  /** The hideouts in the zone and build mode's overlay (Phase 8 piece C); main syncs them. */
  readonly hideouts: HideoutSitesView;
  /** Ice, snow, winter palettes and the aurora (Phase 9 piece L); main sets its source. */
  readonly winter: WinterView;
  /** The zone's sea caves drawn (Phase 9 piece S), when the zone has any. */
  readonly caves: CaveView | undefined;
  /** Which caves are ice caves now (Phase 9 piece S); main sets it. */
  caveFrozen: (() => ReadonlySet<string>) | undefined;
}

export interface SceneArena {
  coast: readonly CoastRun[];
  bounds: TerrainBounds;
  edge: ZoneEdge;
}

/** What the scene draws for one zone; all of it goes when the zone does. */
interface ZoneLayer {
  zone: LoadedZone;
  edge: ZoneEdge | undefined;
  terrain: TerrainView;
  terrainMaterial: TerrainMaterial;
  vegetation: VegetationView;
  lighthouses: LighthouseView;
  harbors: HarborView;
  harborLayouts: HarborLayout[];
  pois: PoiView;
  caves: CaveView;
  dispose(): void;
}

/** Greybox stand-ins for the islands the stub shelter field blocks wind with. */
function createStubIsland(island: StubIsland): THREE.Mesh {
  // A bell profile from below the waterline to the summit.
  const profile: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const r = island.radius * 1.15 * (1 - i / steps);
    const y = -6 + (island.height + 6) * (1 - (r / (island.radius * 1.15)) ** 2) ** 1.5;
    profile.push(new THREE.Vector2(Math.max(r, 0.01), y));
  }
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 28),
    new THREE.MeshLambertMaterial({ color: 0x4d5c45, flatShading: true }),
  );
  mesh.position.set(island.x, 0, island.z);
  mesh.name = 'stub-island';
  return mesh;
}

/**
 * Phase 0 test scene (plan 01 §11 exit criteria): Gerstner water, a sky dome with
 * matching fog, and the player schooner riding the waves. The plan 02 §8 camera follows
 * the ship, interpolated between ticks (render/camera-rig).
 *
 * With `zone`, it's the whole Apostles zone, its terrain streamed around the camera
 * (Phase 2 piece B), fog closing in at its soft edge, and the greybox Bayfield dock
 * (plan 02 §14.1). Day and night, fog and sea state come from the weather, and, without
 * a zone, greybox islands stand in for the stub lee.
 */
export async function createTestScene(
  renderer: GameRenderer,
  world: GameWorld,
  sea: Sea,
  assets: AssetLoader,
  weather: LocalWeather,
  clock: ClockState,
  zone?: LoadedZone,
  islands: readonly StubIsland[] = [],
  edge?: ZoneEdge,
): Promise<TestScene> {
  const scene = new THREE.Scene();
  const sky = createSky(HORIZON.clone(), ZENITH.clone(), true, true);
  setSkyQuality(sky, renderer.preset);
  scene.add(sky);
  renderer.onPresetChange((preset) => setSkyQuality(sky, preset));

  // Far enough for the far-water LOD and the far islands behind it.
  const camera = new THREE.PerspectiveCamera(50, renderer.aspect, 0.5, WATER_FAR_RADIUS_M * 1.05);
  camera.position.set(46, 15, 38);

  const hemi = new THREE.HemisphereLight(0xdfe9f0, 0x2a3a44, 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d6, 2);
  scene.add(sun);

  const water = createWater(sea, renderer.preset);
  scene.add(water.mesh);
  renderer.onPresetChange((preset) => water.applyPreset(preset));
  const windCues = createWindCues(water.material.uniforms, weather);
  windCues.catsPaws = renderer.preset.catsPaws;
  renderer.onPresetChange((preset) => (windCues.catsPaws = preset.catsPaws));
  const spray = createSpray(renderer.preset.sprayParticles, water);
  scene.add(spray.points);
  renderer.onPresetChange((preset) => spray.setCapacity(preset.sprayParticles));
  const funkGulls = createFunkGulls();
  scene.add(funkGulls.mesh);
  const shots = createShotView();
  scene.add(shots.mesh);
  const aimView = createAimView();
  scene.add(aimView.group);
  const combatFx = createCombatFx();
  scene.add(combatFx.points);

  const environment = createEnvironmentView(scene, sky, hemi, sun, water, weather);
  environment.update(clock.gameSeconds, { x: 0, z: 0 });

  // Ships, terrain and vegetation are drawn in style B (plan 14 §16): toon bands, and ink
  // outlines on the ships. The style lighting follows the environment's sun, moon and sky.
  const lighting = new StyleLighting();
  const outlines = new OutlineSettings();
  const rim = new THREE.Color();

  // Fog banks, rain and lightning over the sky and light the environment sets.
  const atmosphere = createAtmosphere(scene, weather, environment, lighting, hemi, renderer.preset);
  scene.add(atmosphere.group);
  renderer.onPresetChange((preset) => atmosphere.applyPreset(preset));
  const winter = createWinterView({
    scene,
    water,
    environment,
    atmosphere,
    lighting,
    spray,
    weather,
    preset: renderer.preset,
  });
  renderer.onPresetChange((preset) => winter.applyPreset(preset));
  const surfaceAt = (x: number, z: number): number =>
    seaHeightAt(sea.waves, 4, x, z, sea.time, 2, seaScaleAt(sea, x, z));

  const buildLayer = (zone: LoadedZone, edge: ZoneEdge | undefined): ZoneLayer => {
    const unsubscribe: (() => void)[] = [];
    const onPreset = (listener: (preset: typeof renderer.preset) => void): void => {
      unsubscribe.push(renderer.onPresetChange(listener));
    };
    // The tiles around the player are built now, behind the load.
    const start = world.with('playerControlled', 'transform').first?.transform.position;
    const terrainMaterial = createTerrainMaterial(lighting);
    const setCanopy = (preset: typeof renderer.preset): void => {
      // The terrain turns forest to canopy color under the impostors' far fade.
      const f = vegetationFades(preset);
      terrainMaterial.uniforms.uCanopyStart.value = f.farStart * 0.9;
      terrainMaterial.uniforms.uCanopyEnd.value = f.farEnd;
    };
    setCanopy(renderer.preset);
    const terrain = createTerrainView(
      zone.terrain,
      zone.backdrop,
      zone.manifest.heightFormat.tileSamples,
      renderer.preset,
      { x: start?.x ?? 0, y: 15, z: start?.z ?? 0 },
      true,
      terrainMaterial,
    );
    scene.add(terrain.group);
    onPreset((preset) => {
      terrain.applyPreset(preset);
      setCanopy(preset);
    });

    // Set-piece footprints stay clear of trees for the harbors (piece G).
    const frame = manifestFrame(zone.manifest);
    const lighthouses = createLighthouses(
      frame,
      zone.terrain,
      lighting,
      outlines,
      renderer.preset,
      lightsIn(zone.manifest.zone),
    );
    scene.add(lighthouses.group);
    onPreset((preset) => lighthouses.applyPreset(preset));
    // Set pieces, light stations, the harbors' buildings and pier ends and the walkable
    // islands' points of interest stay clear of trees (the on-foot scene reads the same).
    const harborLayouts = layoutHarbors(frame, zone.terrain, zone.manifest.zone);
    const terrainHeight = zone.terrain;
    const placedIslands = placeZoneIslands(
      zone.manifest.zone,
      zone.manifest.islands ?? [],
      (x, z) => terrainHeight.heightAt(x, z),
      frame,
    );
    const placedCaves = placeZoneCaves(
      zone.manifest.zone,
      zone.manifest.islands ?? [],
      placedIslands,
      frame,
    );
    // The legends' mainland pads that carry a prefab (the Quarry Point works) join the placed
    // islands, so they're drawn from the water and keep the trees off. Placed on copies: the
    // dug ground and clue marks on the islands stay out of the sailing view.
    const withLegends = placedIslands.map((i) => ({
      ...i,
      pieces: [...i.pieces],
      clearings: [...i.clearings],
    }));
    placeLegends(zone.manifest.zone, withLegends, placedCaves, frame, (x, z) =>
      terrainHeight.heightAt(x, z),
    );
    for (const pad of withLegends.slice(placedIslands.length)) {
      const pieces = pad.pieces.filter((p) => p.poi !== 'poi.dig_spot');
      if (pieces.length) placedIslands.push({ ...pad, pieces });
    }
    const clearings = zoneClearings(zone, harborLayouts, placedIslands);
    const pois = createPoiView(placedIslands, lighting);
    scene.add(pois.group);
    // The sea caves (Phase 9 piece S): their rock drawn, the cliff cut away round them, and
    // the water under their roofs dark and still.
    const caves = createCaveView(placedCaves, lighting);
    scene.add(caves.group);
    setCaveClips(terrainMaterial.uniforms, placedCaves);
    setCaveClips(water.material.uniforms, placedCaves);
    const vegetation = createVegetationView(
      terrain,
      createPlantModels(renderer.renderer),
      lighting,
      renderer.preset,
      clearings,
    );
    scene.add(vegetation.group);
    onPreset((preset) => vegetation.applyPreset(preset));
    const terrainData = zone.terrain;
    const harbors = createHarbors(harborLayouts, (x, z) => terrainData.heightAt(x, z), lighting);
    scene.add(harbors.group);
    // Depth bands and shore foam over the whole zone, out to the far islands.
    water.setShore(bakeShore(zone.seabed, zone.shoreline));
    winter.setZone({ frame, bounds: zone.terrain.bounds });

    return {
      zone,
      edge,
      terrain,
      terrainMaterial,
      vegetation,
      lighthouses,
      harbors,
      harborLayouts,
      pois,
      caves,
      dispose() {
        for (const off of unsubscribe) off();
        scene.remove(
          terrain.group,
          vegetation.group,
          lighthouses.group,
          harbors.group,
          pois.group,
          caves.group,
        );
        vegetation.dispose();
        pois.dispose();
        caves.dispose();
        setCaveClips(terrainMaterial.uniforms, []);
        clearDistrictGroundClip(terrainMaterial.uniforms);
        setCaveClips(water.material.uniforms, []);
        terrain.dispose();
        lighthouses.dispose();
        harbors.dispose();
        water.clearShore();
        winter.setZone(undefined);
      },
    };
  };
  const stubs = new THREE.Group();
  stubs.name = 'stub-islands';
  for (const island of islands) stubs.add(createStubIsland(island));
  scene.add(stubs);
  let layer: ZoneLayer | undefined;
  const zoneListeners: (() => void)[] = [];
  let arena: { def: SceneArena; coast: THREE.Mesh } | undefined;
  const setArena = (def: SceneArena | undefined): void => {
    if (arena) {
      scene.remove(arena.coast);
      disposeCoastMesh(arena.coast);
    }
    arena = def ? { def, coast: createCoastMesh(def.coast) } : undefined;
    if (arena) scene.add(arena.coast);
    stubs.visible = !layer && !arena;
  };
  const setZone = (zone: LoadedZone | undefined, edge?: ZoneEdge): void => {
    layer?.dispose();
    layer = zone ? buildLayer(zone, edge) : undefined;
    if (zone) setArena(undefined);
    // The greybox islands stand in for the stub lee only when there's no zone or arena.
    stubs.visible = !zone && !arena;
    for (const listener of zoneListeners) listener();
  };
  setZone(zone, edge);

  // Ships are procedural (plan 14 §5).
  const drawn = world.with('transform', 'model');
  // Each ship has its own model: the sails and booms pose to its own sailing state.
  const objects = new Map<Entity, SchoonerModel>();
  /** Each schooner's ink (outlines and rigging), dropped when she's far from the camera. */
  const inks = new Map<Entity, InkByDistance>();
  // A schooner's own running lights, lit with her lantern (Phase 5 piece B).
  const lamps = new Map<Entity, RunningLights>();
  const wakes = new Map<Entity, ShipWake>();
  // The waterline each class's wake is measured from, built once per class.
  const waterlines = new Map<SchoonerLines, WaterlineHull>();
  const waterlineOf = (lines: SchoonerLines): WaterlineHull => {
    let hull = waterlines.get(lines);
    if (!hull) {
      hull = measureWaterline(createSchooner(lines).group);
      waterlines.set(lines, hull);
    }
    return hull;
  };
  // NPC ships load their module with the first one (Phase 3 piece H).
  let npcs: NpcView | undefined;
  let npcsLoading: Promise<void> | undefined;
  const npcsPending = new Set<Entity>();
  const add = (e: Entity): void => {
    if (e.model === 'npc') {
      if (npcs) {
        npcs.add(e);
        return;
      }
      npcsPending.add(e);
      npcsLoading ??= import('./ships/npc-view')
        .then(({ createNpcView }) => {
          npcs = createNpcView({
            scene,
            water,
            lighting,
            outlines,
            windAt: (p) => weather.windAt(p, clock.gameSeconds),
          });
          for (const pending of npcsPending) npcs.add(pending);
          npcsPending.clear();
        })
        .catch((err: unknown) => console.error('NPC ships unavailable', err));
      return;
    }
    const lines = liveried(schoonerLines(e.sailing?.cls.id), e.livery);
    const model = createSchooner(lines);
    styleSchooner(model, lighting, outlines);
    inks.set(e, inkByDistance(model.group));
    model.group.rotation.order = 'YXZ';
    if (e.sailing) model.settle(e.sailing.state, 0);
    objects.set(e, model);
    scene.add(model.group);
    if (e.lantern) {
      const lights = createRunningLights(schoonerLamps(lines), 1.6);
      model.group.add(lights.points);
      lamps.set(e, lights);
    }
    if (e.sailing) {
      const wake = createShipWake(waterlineOf(lines), water);
      wakes.set(e, wake);
      scene.add(wake.mesh);
    }
  };
  for (const e of drawn) add(e);
  drawn.onEntityAdded.subscribe(add);
  drawn.onEntityRemoved.subscribe((e) => {
    const model = objects.get(e);
    if (model) scene.remove(model.group);
    objects.delete(e);
    inks.delete(e);
    lamps.get(e)?.dispose();
    lamps.delete(e);
    npcsPending.delete(e);
    npcs?.remove(e);
    const wake = wakes.get(e);
    if (wake) {
      scene.remove(wake.mesh);
      wake.dispose();
    }
    wakes.delete(e);
  });

  const cameraRig = new CameraRig(camera, renderer.renderer.domElement);
  // Shared with the district view, so a figure under a saloon lantern comes up as warm as
  // the floor they stand on, not a silhouette in a lit room (plan 08 §14).
  const lampPools = createLampPools();
  const clearLampPools = (): void => {
    for (let i = 0; i < lampPools.uPoolPosition.value.length; i++) {
      lampPools.uPoolPosition.value[i]?.set(0, -1e4, 0, 1);
      lampPools.uPoolColor.value[i]?.setRGB(0, 0, 0);
    }
  };
  const footView = createFootView(lighting, lampPools, outlines);
  scene.add(footView.group);
  const hideouts = createHideoutSitesView(lighting, lampPools);
  scene.add(hideouts.group);
  let foot: FootFrame | undefined;
  /**
   * The docks district you're walking (Phase 7): its kit drawn in its own frame and placed
   * on the zone, with the harbor kit's stand-in buildings for that harbor hidden under it.
   * The zone's water stays; the district's own water plane (for its dev page) is dropped.
   */
  let districtView: { model: DistrictModel; view: DistrictView; harbor: string } | undefined;
  const districtFocus = new THREE.Vector3();
  const harborKit = (harbor: string, visible: boolean): void => {
    const g = layer?.harbors.group;
    for (const name of [`${harbor}-body`, `${harbor}-windows`]) {
      const o = g?.getObjectByName(name);
      if (o) o.visible = visible;
    }
  };
  const syncDistrict = (d: FootFrame['district']): void => {
    const terrainUniforms = layer?.terrainMaterial.uniforms;
    if (districtView && districtView.model !== d?.model) {
      scene.remove(districtView.view.group);
      districtView.view.dispose();
      harborKit(districtView.harbor, true);
      districtView = undefined;
      // Don't keep the last district's lamplight on a figure who just walked out of it.
      clearLampPools();
      if (terrainUniforms) clearDistrictGroundClip(terrainUniforms);
    }
    if (!d) return;
    if (!districtView) {
      const view = createDistrictView(d.model, lighting, 'toon', lampPools);
      const water = view.group.getObjectByName('water');
      if (water) view.group.remove(water);
      // Local x along the shore and z inland, turned and set down on the zone.
      const o = d.frame.toZone(0, 0);
      const ex = d.frame.toZone(1, 0);
      const ez = d.frame.toZone(0, 1);
      const g = view.group;
      g.matrixAutoUpdate = false;
      g.matrix.makeBasis(
        new THREE.Vector3(ex.x - o.x, 0, ex.z - o.z),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(ez.x - o.x, 0, ez.z - o.z),
      );
      g.matrix.setPosition(o.x, 0, o.z);
      g.updateMatrixWorld(true);
      scene.add(g);
      districtView = { model: d.model, view, harbor: d.harbor };
    }
    harborKit(d.harbor, false);
    districtFocus.set(d.focus.x, d.focus.y, d.focus.z);
    districtView.view.update(
      districtFocus,
      lampLevel(environment.sunElevationDeg),
      d.doused,
      d.shut,
    );
    if (terrainUniforms) setDistrictGroundClip(terrainUniforms, d.model.ground, d.frame);
  };
  /** The sailing camera's near plane; on foot it comes in so a wall at arm's length draws. */
  const SAIL_NEAR = camera.near;
  const FOOT_NEAR = 0.1;
  // The camera stays above the hills, and a little above the mean water so swell
  // crests don't cut through it.
  const surface = (x: number, z: number): number =>
    Math.max(layer?.zone.terrain.contains(x, z) ? layer.zone.terrain.heightAt(x, z) : 0, 0.8);
  const pose = { position: { x: 0, y: 0, z: 0 }, heading: 0, roll: 0, speed01: 0 };
  const fog = (): THREE.FogExp2 | undefined =>
    scene.fog instanceof THREE.FogExp2 ? scene.fog : undefined;

  window.addEventListener('resize', () => {
    camera.aspect = renderer.aspect;
    camera.updateProjectionMatrix();
    renderer.resize();
  });

  const t: Transform = { position: { x: 0, y: 0, z: 0 }, heading: 0 };
  const focus = { x: 0, z: 0 };
  const ship: WakeShip & { pitch: number } = {
    x: 0,
    z: 0,
    heading: 0,
    course: 0,
    speed: 0,
    pitch: 0,
  };
  // Real seconds for the wake and spray; they hold still while frameSeconds is 0.
  let now = 0;
  const fxWind = { x: 0, z: 0 };
  const funkGullCenter = { x: 0, y: 0, z: 0 };
  let aimSource: TestScene['aimSource'];
  let caveFrozen: TestScene['caveFrozen'];
  return {
    get caves() {
      return layer?.caves;
    },
    get caveFrozen() {
      return caveFrozen;
    },
    set caveFrozen(source) {
      caveFrozen = source;
    },
    aim: aimView,
    get aimSource() {
      return aimSource;
    },
    set aimSource(source) {
      aimSource = source;
    },
    combatFx,
    fxWind,
    scene,
    camera,
    water,
    windCues,
    spray,
    funkGulls,
    shots,
    wakes,
    get npcs() {
      return npcs;
    },
    environment,
    cameraRig,
    get zone() {
      return layer?.zone;
    },
    get terrain() {
      return layer?.terrain;
    },
    get vegetation() {
      return layer?.vegetation;
    },
    atmosphere,
    get lighthouses() {
      return layer?.lighthouses;
    },
    get harbors() {
      return layer?.harbors;
    },
    get harborLayouts() {
      return layer?.harborLayouts ?? [];
    },
    setZone,
    setArena,
    get beamSeconds() {
      return now;
    },
    hideouts,
    winter,
    get foot() {
      return foot;
    },
    set foot(next) {
      foot = next;
      const near = next ? FOOT_NEAR : SAIL_NEAR;
      if (camera.near !== near) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
    },
    onZoneChange(listener) {
      zoneListeners.push(listener);
    },
    render(alpha, seaTime, frameSeconds) {
      now += frameSeconds;
      for (const [e, model] of objects) {
        const object = model.group;
        if (e.sailing) model.update(e.sailing.state, seaTime, frameSeconds);
        interpolateTransform(e, alpha, t);
        object.position.set(t.position.x, t.position.y, t.position.z);
        // Heading is clockwise from north; three.js yaw is counter-clockwise.
        object.rotation.set(t.pitch ?? 0, -t.heading, t.roll ?? 0);
        inks.get(e)?.update(camera.position.distanceTo(object.position));
        if (e.playerControlled) {
          // The spyglass looks from the deck, so the ship's own rig would fill the view.
          object.visible = !cameraRig.ship.spyglass && !foot?.shipGone;
          // Follow the ship sideways, not up and down, so the swell stays visible.
          pose.position.x = t.position.x;
          pose.position.z = t.position.z;
          pose.heading = t.heading;
          pose.roll = t.roll ?? 0;
          const sailing = e.sailing;
          pose.speed01 = sailing ? Math.abs(sailing.state.speed) / sailing.cls.hullMaxSpeed : 0;
          focus.x = t.position.x;
          focus.z = t.position.z;
        }
        const wake = wakes.get(e);
        if (wake && e.sailing) {
          const s = e.sailing.state;
          ship.x = t.position.x;
          ship.z = t.position.z;
          ship.heading = t.heading;
          ship.course = t.heading + (s.course - s.heading);
          ship.speed = sceneSpeed(s.speed, R_SAILING, DEFAULT_COMPRESSION);
          ship.pitch = t.pitch ?? 0;
          wake.update(ship, now);
          spray.emit(e, ship, waterlineOf(model.lines), frameSeconds);
        }
      }
      // NPC ships: posed on the swell, their wakes, smoke into the wind, lights from dusk.
      npcs?.update(
        alpha,
        now,
        frameSeconds,
        environment.sunElevationDeg,
        fog()?.density ?? 0,
        camera.position,
      );
      spray.update(frameSeconds);
      shots.update();
      combatFx.update(frameSeconds, fxWind);
      if (foot) {
        const c = foot.camera;
        camera.position.set(c.position.x, c.position.y, c.position.z);
        camera.up.set(0, 1, 0);
        camera.lookAt(c.target.x, c.target.y, c.target.z);
        if (camera.fov !== 50) {
          camera.fov = 50;
          camera.updateProjectionMatrix();
        }
        // The fog, the sky and the light follow you, not the ship you left.
        focus.x = foot.captain.x;
        focus.z = foot.captain.z;
        const b = foot.boat;
        syncDistrict(foot.district);
        footView.update(
          foot,
          b
            ? seaHeightAt(
                sea.waves,
                sea.waves.length,
                b.x,
                b.z,
                seaTime,
                2,
                seaScaleAt(sea, b.x, b.z),
              )
            : 0,
        );
      } else {
        footView.update(undefined, 0);
        syncDistrict(undefined);
        cameraRig.update(pose, surface, frameSeconds);
      }
      const aimNow = aimSource?.();
      aimView.update(aimNow?.preview, aimNow?.ready ?? false, camera.position);
      sky.position.copy(camera.position);
      winter.indoors = !!districtView?.view.inside;
      winter.update(frameSeconds, clock.gameSeconds, camera.position, surfaceAt);
      atmosphere.update(frameSeconds, clock.gameSeconds, camera.position, focus);
      environment.update(clock.gameSeconds, focus);
      // The funk's gulls circle the captain (or the boat you sit in), else the ship.
      funkGullCenter.x = focus.x;
      funkGullCenter.z = focus.z;
      funkGullCenter.y = foot ? foot.captain.y : 0;
      funkGulls.update(
        now,
        frameSeconds,
        funkGullCenter,
        lampLevel(environment.sunElevationDeg),
        !!districtView?.view.inside,
      );
      lighting.fromSceneLights(
        hemi,
        sun,
        rim.copy(hemi.color).multiplyScalar(0.12 * hemi.intensity),
        1.3,
      );
      outlines.setResolution(renderer.renderer);
      windCues.update(focus, clock.gameSeconds, seaTime);
      // The tactical view thins the fog a little for readability (plan 02 §8).
      const f = fog();
      if (f) f.density *= 1 - 0.4 * cameraRig.ship.tactical01;
      // The soft zone edge closes the fog in, tactical view or not (plan 03 §4).
      if (f && layer?.edge) {
        const bounds = layer.zone.terrain.bounds;
        const v = edgeVisibility(bounds, layer.edge, focus.x, focus.z, MAX_FOG_VISIBILITY_M);
        if (Number.isFinite(v)) f.density = Math.max(f.density, fogDensity(v));
      }
      if (f && arena) {
        const v = edgeVisibility(
          arena.def.bounds,
          arena.def.edge,
          focus.x,
          focus.z,
          MAX_FOG_VISIBILITY_M,
        );
        if (Number.isFinite(v)) f.density = Math.max(f.density, fogDensity(v));
      }
      layer?.harbors.update(environment.sunElevationDeg);
      layer?.pois.update(environment.sunElevationDeg);
      layer?.caves.setFrozen(caveFrozen?.() ?? NO_CAVES);
      // A district has the lamp pools while you walk it; elsewhere the nearest hideout does.
      hideouts.update(camera.position, lampLevel(environment.sunElevationDeg), !districtView);
      layer?.lighthouses.update(now, camera.position, environment.sunElevationDeg, f?.density ?? 0);
      // The schooner's lamps: as bright as the lights ashore once it's dark, a glint by day.
      for (const [e, lights] of lamps) {
        const lit = e.lantern?.lit ? Math.max(0.15, lampLevel(environment.sunElevationDeg)) : 0;
        lights.update(lit, f?.density ?? 0);
      }
      layer?.terrain.update(camera.position.x, camera.position.y, camera.position.z);
      layer?.vegetation.update(camera.position.x, camera.position.y, camera.position.z);
      water.update(camera, seaTime);
      renderer.render(scene, camera, frameSeconds);
    },
  };
}
