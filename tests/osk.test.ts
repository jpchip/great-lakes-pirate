import { describe, expect, it } from 'vitest';
import { OSK_ROWS, typeInto } from '../src/ui/nav/osk';

describe('on-screen keyboard typing', () => {
  it('adds characters and spaces, up to the field limit', () => {
    expect(typeInto('Jo', { kind: 'char', ch: 'e' }, 24)).toBe('Joe');
    expect(typeInto('Joe', { kind: 'space' }, 24)).toBe('Joe ');
    expect(typeInto('abc', { kind: 'char', ch: 'd' }, 3)).toBe('abc');
    expect(typeInto('abc', { kind: 'space' }, 3)).toBe('abc');
  });

  it('treats a missing limit (0 or less) as none', () => {
    expect(typeInto('abc', { kind: 'char', ch: 'd' }, 0)).toBe('abcd');
    expect(typeInto('abc', { kind: 'char', ch: 'd' }, -1)).toBe('abcd');
  });

  it('backspaces, and does nothing on an empty field', () => {
    expect(typeInto('Joe', { kind: 'backspace' }, 24)).toBe('Jo');
    expect(typeInto('', { kind: 'backspace' }, 24)).toBe('');
  });

  it('offers the characters names need', () => {
    const all = OSK_ROWS.join('');
    for (const ch of "abcdefghijklmnopqrstuvwxyz0123456789'.-,") expect(all).toContain(ch);
  });
});
