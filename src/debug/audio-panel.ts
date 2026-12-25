import type { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js';
import { SANDBOX_SOUND } from '../audio/sandbox-audio';
import { WINTER_SOUND } from '../audio/winter-audio';
import type { GameAudio } from '../audio/game-audio';
import { CHART_SOUND, type StingerId } from '../audio/chart-audio';
import { BUS_IDS, type VolumeId } from '../audio/settings';
import { WORK_KINDS } from '../audio/harbor-mix';
import { LAW_SOUND } from '../audio/law-audio';
import type { WantedStingerId } from '../audio/law-mix';

/**
 * Audio in the dev overlay: bus volumes and mute (also on the settings screen), buttons
 * for the event sounds, and a live readout of the sailing mix, the world around the ship,
 * the ships' whistles and the music, and the chart's stingers and fade-to-fog sound.
 */
export interface AudioPanelOptions {
  gui: GUI;
  audio: GameAudio;
  /** Water depth under the ship, for the anchor's chain length. */
  depthM: () => number;
}

export function createAudioPanel(options: AudioPanelOptions): { update(): void } {
  const { audio } = options;
  const folder = options.gui.addFolder('Audio').close();
  const settings = audio.mixer.settings;

  folder.add(settings, 'muted').onChange((v: boolean) => audio.setMuted(v));
  for (const id of ['master', ...BUS_IDS] as VolumeId[]) {
    folder.add(settings, id, 0, 1, 0.01).onChange((v: number) => audio.setVolume(id, v));
  }

  const actions = {
    dropAnchor: () => audio.sailing.anchorDropped(options.depthM()),
    weighAnchor: () => audio.sailing.anchorWeighed(options.depthM()),
    tack: () => audio.sailing.tacked(),
    jibe: () => audio.sailing.jibed(false),
    uncontrolledJibe: () => audio.sailing.jibed(true),
    thunderNear: () => audio.world.thunder(Math.random() * Math.PI * 2, 1200, true),
    thunderFar: () => audio.world.thunder(Math.random() * Math.PI * 2, 5000, false),
    fogSignal: () => audio.world.signalNow(),
    shipFogSignal: () => audio.whistles.fogSignalNow(),
    shipPassing: () => audio.whistles.passingNow(),
    gull: () => audio.world.callNow('gull'),
    loon: () => audio.world.callNow('loon'),
    musicDay: () => audio.music.playNow('day'),
    musicNight: () => audio.music.playNow('night'),
  };
  const events = folder.addFolder('Play').close();
  events.add(actions, 'dropAnchor').name('Drop anchor');
  events.add(actions, 'weighAnchor').name('Weigh anchor');
  events.add(actions, 'tack').name('Tack');
  events.add(actions, 'jibe').name('Jibe');
  events.add(actions, 'uncontrolledJibe').name('Uncontrolled jibe');
  events.add(actions, 'thunderNear').name('Thunder, 1.2 km');
  events.add(actions, 'thunderFar').name('Thunder, 5 km');
  events.add(actions, 'fogSignal').name('Nearest fog signal');
  events.add(actions, 'shipFogSignal').name("Nearest ship's fog signal");
  events.add(actions, 'shipPassing').name('Nearest ship: passing blast');
  events.add(actions, 'gull').name('Gull');
  events.add(actions, 'loon').name('Loon');
  events.add(actions, 'musicDay').name('Music: day');
  events.add(actions, 'musicNight').name('Music: night');
  for (const id of Object.keys(CHART_SOUND.stinger) as StingerId[]) {
    events.add({ play: () => audio.chartCues.stinger(id) }, 'play').name(`Stinger: ${id}`);
  }
  events.add({ play: () => audio.chartCues.transition() }, 'play').name('Fade to fog');
  // Phase 4 piece J: the harbors at work and the trade sounds.
  for (const kind of WORK_KINDS) {
    events.add({ play: () => audio.harbor.workNow(kind) }, 'play').name(`Harbor: ${kind}`);
  }
  events.add({ play: () => audio.trade.paid(300) }, 'play').name('Trade: small');
  events.add({ play: () => audio.trade.paid(4000) }, 'play').name('Trade: large');
  events.add({ play: () => audio.trade.paid(20000) }, 'play').name('Trade: heap');
  events.add({ play: () => audio.trade.opened() }, 'play').name('Ledger: open');
  // Phase 5 piece H: the law. The ship's sounds need the cutter or the tug in the zone.
  for (const id of Object.keys(LAW_SOUND.stinger) as WantedStingerId[]) {
    events.add({ play: () => audio.law.stinger(id) }, 'play').name(`Wanted: ${id}`);
  }
  events.add({ play: () => audio.law.jailed(false) }, 'play').name('Lockup: door');
  events.add({ play: () => audio.law.jailed(true) }, 'play').name('Lockup: gallows');
  events.add({ play: () => audio.law.released() }, 'play').name('Lockup: release');
  for (const kind of ['inspect', 'pursue', 'arrest'] as const) {
    events.add({ play: () => audio.law.hailNow(kind) }, 'play').name(`Cutter: hail (${kind})`);
  }
  for (const kind of ['warning', 'miss', 'hit'] as const) {
    events.add({ play: () => audio.law.fireNow(kind) }, 'play').name(`Cutter: fire (${kind})`);
  }
  events
    .add(
      {
        play: () => {
          const ship = audio.law.nearestShip();
          if (ship) audio.law.pursuit(ship);
        },
      },
      'play',
    )
    .name('Cutter: alarm bell');
  events.add({ play: () => audio.law.bellsNow() }, 'play').name("Cutter: ship's bells");
  // Phase 6 piece G: combat.
  for (const [kind, m, name] of [
    ['swivel', 0, 'Swivel (own)'],
    ['broadside', 0, 'Cannon (own)'],
    ['small_arms', 0, 'Rifle (own)'],
    ['broadside', 1500, 'Cannon at 1.5 km'],
    ['small_arms', 300, 'Rifle at 300 m'],
  ] as const) {
    events.add({ play: () => audio.combat.gunNow(kind, m) }, 'play').name(`Combat: ${name}`);
  }
  events.add({ play: () => audio.combat.flybyNow() }, 'play').name('Combat: round going by');
  events.add({ play: () => audio.combat.flybyNow(true) }, 'play').name('Combat: rifle ball zip');
  for (const kind of ['water', 'wood', 'canvas'] as const) {
    events.add({ play: () => audio.combat.impactNow(kind) }, 'play').name(`Combat: hit ${kind}`);
  }
  events.add({ play: () => audio.combat.boilerNow() }, 'play').name('Combat: boiler');
  events.add({ play: () => audio.combat.grappled() }, 'play').name('Combat: grapple');
  events.add({ play: () => audio.combat.intimidated(true) }, 'play').name('Boarding: intimidated');
  events.add({ play: () => audio.combat.intimidated(false) }, 'play').name('Boarding: defiant');
  events.add({ play: () => audio.combat.fight(true) }, 'play').name('Boarding: fight won');
  events.add({ play: () => audio.combat.fight(false) }, 'play').name('Boarding: fight lost');
  events.add({ play: () => audio.combat.struckNow() }, 'play').name('Combat: she strikes');
  const chase = { level: 'game' };
  events
    .add(chase, 'level', ['game', '0', '1', '2'])
    .name('Chase layer')
    .onChange((v: string) =>
      audio.combat.forceChase(v === 'game' ? undefined : (Number(v) as 0 | 1 | 2)),
    );

  // Phases 7 and 8: the sounds ashore and the hideout's, by ear. They load in the
  // background, so the pickers appear once the bank is full.
  void audio.loadRest().then(() => {
    const footIds = [...audio.bank.keys()]
      .filter((id) => /\.(foot|stinger\.spotted)/.test(id))
      .sort();
    const footPick = { sound: footIds[0] ?? '' };
    events.add(footPick, 'sound', footIds).name('Ashore: sound');
    events.add({ play: () => audio.foot.audition(footPick.sound) }, 'play').name('Ashore: play it');
    const hideoutIds = [...audio.bank.keys()]
      .filter((id) => /\.(build|craft)\.|^ui\.(stamp|newspaper|telegraph|page|chime)/.test(id))
      .sort();
    const hideoutPick = { sound: hideoutIds[0] ?? '' };
    events.add(hideoutPick, 'sound', hideoutIds).name('Hideout: sound');
    events
      .add({ play: () => audio.hideout.audition(hideoutPick.sound) }, 'play')
      .name('Hideout: play it');
  });

  // Phase 9 piece J: stage 1's sounds, by ear.
  const sandboxIds = Object.values(SANDBOX_SOUND).flat().sort();
  const sandboxPick = { sound: sandboxIds[0] ?? '' };
  events.add(sandboxPick, 'sound', sandboxIds).name('Stage 1: sound');
  events
    .add({ play: () => audio.sandbox.audition(sandboxPick.sound) }, 'play')
    .name('Stage 1: play it');

  // Phase 9 piece N: winter's sounds, by ear.
  const winterIds = Object.values(WINTER_SOUND).flat().sort();
  const winterPick = { sound: winterIds[0] ?? '' };
  events.add(winterPick, 'sound', winterIds).name('Winter: sound');
  events
    .add({ play: () => audio.winter.audition(winterPick.sound) }, 'play')
    .name('Winter: play it');

  const status = {
    context: '',
    music: '',
    mood: '',
    chartMusic: '',
    lastStinger: '',
    lastWhistle: '',
    lastHarbor: '',
    lastLaw: '',
    lastCombat: '',
  };
  const readout = {
    voices: 0,
    sounds: audio.bank.size,
    wind: 0,
    whistle: 0,
    wash: 0,
    creakPerS: 0,
    luffPerS: 0,
    slapPerS: 0,
    rain: 0,
    fogHush: 0,
    gullsPerS: 0,
    loonsPerS: 0,
    signalsHeard: 0,
    shipsSounding: 0,
    harborSitesAtWork: 0,
    harborSitesHeard: 0,
    lawEngines: 0,
    chase: 0,
    flybys: 0,
  };
  const mix = folder.addFolder('Mix').close();
  mix.add(status, 'context').disable().listen();
  mix.add(status, 'music').disable().listen();
  mix.add(status, 'mood').disable().listen();
  mix.add(status, 'chartMusic').disable().listen();
  mix.add(status, 'lastStinger').disable().listen();
  mix.add(status, 'lastWhistle').disable().listen();
  mix.add(status, 'lastHarbor').disable().listen();
  mix.add(status, 'lastLaw').disable().listen();
  mix.add(status, 'lastCombat').disable().listen();
  for (const key of Object.keys(readout) as (keyof typeof readout)[]) {
    mix.add(readout, key).disable().listen();
  }

  const round = (v: number): number => Math.round(v * 100) / 100;
  return {
    update() {
      status.context = (audio.mixer.ctx as BaseAudioContext).state;
      readout.voices = audio.mixer.voiceCount;
      readout.sounds = audio.bank.size;
      const w = audio.world.levels;
      readout.rain = round(w.rain);
      readout.fogHush = round(w.hush);
      readout.gullsPerS = round(w.gullsPerS);
      readout.loonsPerS = round(w.loonsPerS);
      readout.signalsHeard = w.signalsHeard;
      readout.shipsSounding = audio.whistles.levels.shipsSounding;
      status.lastWhistle = audio.whistles.levels.lastSignal;
      readout.harborSitesAtWork = audio.harbor.levels.sitesAtWork;
      readout.harborSitesHeard = audio.harbor.levels.sitesHeard;
      status.lastHarbor = audio.harbor.levels.last;
      readout.lawEngines = audio.law.levels.engines;
      readout.chase = audio.combat.chase;
      readout.flybys = audio.combat.flybys;
      status.lastCombat = audio.combat.lastCue;
      status.lastLaw = [audio.law.lastStinger, audio.law.lastCue].filter(Boolean).join(' · ');
      status.mood = audio.mood;
      status.chartMusic = audio.chartMusic.playing
        ? `playing${audio.chartMusic.duckS > 0 ? ' (ducked)' : ''}`
        : 'off';
      status.lastStinger = audio.chartCues.last ?? '';
      status.music =
        audio.music.current ?? `silent ${Math.max(0, Math.round(audio.music.waitS))} s`;
      const m = audio.sailing.levels;
      if (!m) return;
      readout.wind = round(m.windGain);
      readout.whistle = round(m.whistleGain);
      readout.wash = round(m.washGain);
      readout.creakPerS = round(m.creakPerS);
      readout.luffPerS = round(m.luffPerS);
      readout.slapPerS = round(m.slapPerS);
    },
  };
}
