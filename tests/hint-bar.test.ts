import { describe, expect, it } from 'vitest';
import { hintFor } from '../src/ui/nav/hint-bar';

describe('hintFor', () => {
  it('reads the title from the element or its parent, trimmed', () => {
    const inner = { getAttribute: () => null };
    const holder = { getAttribute: (n: string) => (n === 'title' ? '  Sells here  ' : null) };
    const el = { closest: () => holder } as unknown as Element;
    expect(hintFor(el)).toBe('Sells here');
    expect(inner).toBeTruthy();
  });
  it('is empty with no element or no title', () => {
    expect(hintFor(null)).toBe('');
    expect(hintFor({ closest: () => null } as unknown as Element)).toBe('');
  });
});
