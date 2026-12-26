import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DigitHuntDemo } from '@/components/NumberSystems/Leftward/DigitHuntDemo';
import { EveryRulerDemo } from '@/components/NumberSystems/Leftward/EveryRulerDemo';
import { LeftwardDemo } from '@/components/NumberSystems/Leftward/LeftwardDemo';
import { NumberTowerDemo } from '@/components/NumberSystems/Tower/NumberTowerDemo';
import { hasRoot, leadsOn, nextSquareDigits, primePowers } from '@/lib/number-systems/finite';
import { readRatio } from '@/lib/number-systems/small';
import { verdict } from '@/lib/number-systems/tower';

vi.mock('next/navigation', () => ({ usePathname: () => '/', useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) }));
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof IntersectionObserver;
afterEach(cleanup);
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const text = () => document.body.textContent ?? '';

describe('roots digit by digit', () => {
  it('knows which numbers have a root', () => {
    for (const p of [2, 3, 5, 7, 11, 13]) for (let t = -10; t <= 20; t++) expect(hasRoot(p, t), `${t} in base ${p}`).toBe(leadsOn(p, t, [], 14));
  });
  it('always finds a digit that leads on, if there is a root', () => {
    for (const p of [2, 3, 5, 7]) for (const t of [0, 4, 9, 16, 17, 18, -7]) {
      if (!hasRoot(p, t)) continue;
      const got: number[] = [];
      while (got.length < 14) got.push(nextSquareDigits(p, t, got).find((d) => leadsOn(p, t, [...got, d], 14))!);
      expect(got.every((d) => d !== undefined)).toBe(true);
    }
  });
  it('does not send the reader back from a hopeless hunt', () => {
    render(<DigitHuntDemo />);
    fireEvent.click(screen.getByText('√2 in base 5'));
    expect(text()).toContain('There is no square root of 2 in this world');
    fireEvent.click(screen.getByText('√17 in base 2'));
    for (let i = 0; i < 20; i++) { const b = screen.getByRole('button', { name: 'Next digit' }) as HTMLButtonElement; if (!b.disabled) fireEvent.click(b); }
    expect(text()).toContain('14 places found');
  });
});
describe('digits to the left', () => {
  it('names the row that never ends, whichever comes first', () => {
    render(<LeftwardDemo />);
    expect(text()).toContain('9999 behaves exactly as −1 should');
    type('First number', '1');
    type('Second number', '(9)');
    expect(text()).toContain('9999 behaves exactly as −1 should');
  });
});
describe('every ruler at once', () => {
  it('splits a number into its prime powers', () => {
    expect(primePowers(0)).toEqual([]);
    expect(primePowers(1)).toEqual([]);
    for (let n = 1; n <= 1100; n++) {
      const parts = primePowers(n);
      expect(parts.reduce((v, { p, k }) => v * p ** k, 1)).toBe(n);
      expect(parts.every(({ p }) => primePowers(p).length === 1 && primePowers(p)[0].k === 1)).toBe(true);
    }
  });
  it('needs a distance of at least 180 for the challenge', () => {
    const wins = Array.from({ length: 1100 }, (_, i) => i + 1).filter((d) => [2, 3, 5].every((p) => p ** (primePowers(d).find((f) => f.p === p)?.k ?? 0) > 3));
    expect(wins).toEqual([180, 360, 540, 720, 900, 1080]);
  });
  it('multiplies all distances to 1', () => {
    render(<EveryRulerDemo />);
    expect(text()).toContain('1,024 × 1/1024 = 1');
    press('100 and 101');
    expect(text()).toContain('Neighbours on the line');
  });
});
describe('the tower', () => {
  it('means unique solutions when it speaks of dividing', () => {
    for (const id of ['Z6', 'dual', 'split', 'S'] as const) expect(verdict(id, 'divide').ok).toBe(false);
    expect(verdict('S', 'divide').say).not.toMatch(/partner/);
    expect(verdict('O', 'order').say).toContain('e_1');
  });
  it('walks through the wishes', () => {
    render(<NumberTowerDemo />);
    expect(text()).toContain('Counting numbers.');
    press('Next wish');
    expect(text()).toContain('Whole numbers jump over the answer');
  });
});
it('refuses powers of powers before they grow', () => {
  const from = performance.now();
  for (const s of ['((((N+1)^9)^9)^9)^9', '((((99999^9)^9)^9)^9)^9']) expect(readRatio(s)).toHaveProperty('problem');
  expect(performance.now() - from).toBeLessThan(1500);
});
