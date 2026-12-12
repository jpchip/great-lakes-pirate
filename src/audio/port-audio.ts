import type { SoundBank } from './bank';
import type { CaptionFeed } from './captions';
import { PRIORITY, type AudioMixer } from './mixer';

/**
 * Trade sounds (plan 15 §4.6, Phase 4 piece J): the port screen and the journal open
 * and close with paper, a trade counts coins onto the counter and the purser writes it in
 * the ledger, and the chandler's bill is paid the same way. On the UI bus ("Interface"
 * on the Sound tab), not placed: they are the screen's own sounds.
 */

export const PORT_AUDIO_BUNDLE = 'port-audio';

export const PORT_SOUND = {
  coins: ['ui.trade.coins-1', 'ui.trade.coins-2', 'ui.trade.coins-3'],
  pile: 'ui.trade.coins-pile',
  pen: 'ui.ledger.pen',
  open: 'ui.ledger.open',
  close: 'ui.ledger.close',
} as const;

/** The warehouse jobs' sounds (plan 18 §9); the foot sounds play the room tone and the rounds. */
export const WAREHOUSE_SOUND = {
  shiftStart: 'sfx.port.shift-start',
  shiftEnd: 'sfx.port.shift-end',
  chalk: 'sfx.port.tally-chalk',
  recount: 'sfx.port.recount',
  watchman: 'sfx.port.watchman-rounds',
  room: 'amb.port.warehouse-room',
} as const;

/** A trade at or above this many cents pours the coins out: $100 in 1900 money. */
export const PILE_CENTS = 10_000;

/**
 * How many handfuls of coins a payment of `totalCents` is counted out in: one for small
 * change, up to four for a large sum, and the poured heap past `PILE_CENTS`.
 */
export function coinCount(totalCents: number): { handfuls: number; pile: boolean } {
  const cents = Math.max(0, totalCents);
  if (cents >= PILE_CENTS) return { handfuls: 1, pile: true };
  const handfuls = cents < 500 ? 1 : cents < 2000 ? 2 : cents < 5000 ? 3 : 4;
  return { handfuls, pile: false };
}

export class TradeCues {
  /** The last cue played, for the dev panel and the smoke test. */
  last = '';

  constructor(
    private readonly mixer: AudioMixer,
    private readonly bank: SoundBank,
    private readonly random: () => number = Math.random,
  ) {}

  /** The port screen or the journal opened. */
  opened(): void {
    this.play(PORT_SOUND.open, 0.6, 0);
    this.last = 'open';
  }

  closed(): void {
    this.play(PORT_SOUND.close, 0.55, 0);
    this.last = 'close';
  }

  /** Coins for a payment either way, then the pen writes it into the ledger. */
  paid(totalCents: number, startS = 0): void {
    const { handfuls, pile } = coinCount(totalCents);
    let t = startS;
    if (pile) {
      this.play(PORT_SOUND.pile, 0.8, startS);
      t = 1.1;
    } else {
      for (let k = 0; k < handfuls; k++) {
        const id = PORT_SOUND.coins[Math.floor(this.random() * PORT_SOUND.coins.length)];
        if (id) this.play(id, 0.7 * (1 - 0.1 * k), t, this.between(0.94, 1.08));
        t += this.between(0.16, 0.26);
      }
      t += 0.2;
    }
    // A short stroke of the pen: a slice of the scratching.
    const pen = this.bank.get(PORT_SOUND.pen);
    if (pen) {
      const length = Math.min(pen.duration, this.between(0.5, 0.8));
      this.mixer.play({
        buffer: pen,
        bus: 'ui',
        gain: 0.45,
        delay: t,
        offset: this.random() * Math.max(0, pen.duration - length),
        duration: length,
        fadeOutS: 0.08,
        priority: PRIORITY.sfx,
      });
    }
    this.last = pile ? 'pile' : `coins x${handfuls}`;
  }

  private play(id: string, gain: number, delay: number, rate = 1): void {
    const buffer = this.bank.get(id);
    if (buffer) this.mixer.play({ buffer, bus: 'ui', gain, delay, rate, priority: PRIORITY.sfx });
  }

  private between(lo: number, hi: number): number {
    return lo + (hi - lo) * this.random();
  }
}

/** Seconds the chalk, the recount and the coins take, so the cues follow one another. */
const CHALK_S = 1.0;
const RECOUNT_S = 1.6;
const COINS_S = 1.4;

/** What a signed sheet's cue needs of `ShiftWorked`. */
export interface SheetCue {
  payCents: number;
  honest: boolean;
  batch?: boolean | undefined;
  carry?: boolean | undefined;
}

/**
 * The warehouse jobs' bells (plan 18 §9): the foreman counts the stack in chalk, recounts it
 * when you skimmed, pays, and rings the shift in (on foot) or out. On the sfx bus; the coins
 * stay on the interface bus, as at every counter.
 */
export class ShiftCues {
  /** The last cue played, for the dev panel and the tests. */
  last = '';
  captions: CaptionFeed | undefined;

  constructor(
    private readonly mixer: AudioMixer,
    private readonly bank: SoundBank,
    private readonly trade: TradeCues,
    private readonly where: () => { nowS: number; at: { x: number; z: number } | undefined },
  ) {}

  /** The sheet was signed (`ShiftWorked`). */
  signed(e: SheetCue): void {
    if (e.batch) {
      this.trade.paid(e.payCents);
      this.bell('end', COINS_S);
      this.last = 'winter';
      return;
    }
    this.play(WAREHOUSE_SOUND.chalk, 0.5, 0);
    let t = CHALK_S;
    if (!e.honest) {
      this.play(WAREHOUSE_SOUND.recount, 0.6, t);
      this.caption('port.recount', 'The foreman recounts the stack', t);
      t += RECOUNT_S;
    }
    this.trade.paid(e.payCents, t);
    t += COINS_S;
    this.bell(e.carry ? 'start' : 'end', t);
    this.last = `${e.honest ? 'sheet' : 'sheet+recount'} ${e.carry ? 'start' : 'end'}`;
  }

  /** The carry ended (`ShiftCarryEnded`), heard on foot. */
  carryEnded(e: { crates: number }): void {
    let t = 0;
    if (e.crates > 0) {
      this.play(WAREHOUSE_SOUND.recount, 0.6, 0);
      this.caption('port.recount', 'The foreman recounts the stack', 0);
      t = RECOUNT_S;
    }
    this.bell('end', t);
    this.last = `carry x${e.crates}`;
  }

  private bell(which: 'start' | 'end', delay: number): void {
    this.play(
      which === 'start' ? WAREHOUSE_SOUND.shiftStart : WAREHOUSE_SOUND.shiftEnd,
      which === 'start' ? 0.6 : 0.55,
      delay,
    );
    this.caption(
      'port.bell',
      which === 'start' ? "The foreman's bell: the shift begins" : 'The quitting bell',
      delay,
    );
  }

  private play(id: string, gain: number, delay: number): void {
    const buffer = this.bank.get(id);
    if (buffer) this.mixer.play({ buffer, bus: 'sfx', gain, delay, priority: PRIORITY.sfx });
  }

  private caption(key: string, text: string, delay: number): void {
    const w = this.where();
    if (w.at) this.captions?.push({ key, text, at: { x: w.at.x, z: w.at.z } }, w.nowS, delay, 1);
  }
}
