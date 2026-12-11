import { describe, expect, it } from 'vitest';
import { introText, type IntroKeys, type IntroView } from '../src/sim/character/new-run';
import { BACKGROUNDS } from '../src/sim/world-state';

const keys: IntroKeys = { undock: 'F', port: 'P', ashore: 'G', chart: 'M', journal: 'J' };
const view = (background: IntroView['background'], over: Partial<IntroView> = {}): IntroView => ({
  name: 'Ida Bergquist',
  background,
  portrait: 'portrait.woman',
  portName: 'Bayfield',
  hideoutPlace: 'Outer Island',
  market: true,
  ashore: true,
  ...over,
});

describe('new captain introduction', () => {
  it.each(BACKGROUNDS)('names the captain, port and hideout for %s', (background) => {
    const text = introText(view(background), keys).join(' ');
    expect(text).toContain('Ida Bergquist');
    expect(text).toContain('Bayfield');
    expect(text).toContain('Outer Island');
    expect(text).not.toMatch(/undefined|\{|\}/);
  });

  it('mentions the ashore key only where it is offered', () => {
    expect(introText(view('deckhand'), keys).join(' ')).toContain('G takes you ashore');
    expect(introText(view('deckhand', { ashore: false }), keys).join(' ')).not.toContain('G ');
  });

  it('leaves out the port key without a market', () => {
    expect(introText(view('deckhand', { market: false }), keys).join(' ')).not.toContain('P opens');
  });

  it('shows rebound keys', () => {
    const text = introText(view('deckhand'), { ...keys, undock: 'Space' }).join(' ');
    expect(text).toContain('Space will cast off');
  });
});
