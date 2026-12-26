import { describe, expect, it } from 'vitest';
import { hill, LandscapeDemo, rollHills } from '@/components/NumberSystems/Roots/LandscapeDemo';
import { meetings, POLYS } from '@/components/NumberSystems/Roots/polys';
import { RootDanceDemo } from '@/components/NumberSystems/Roots/RootDanceDemo';
import { WindingDemo } from '@/components/NumberSystems/Roots/WindingDemo';
import { abs, carryRoots, cx, evalPoly, hunt, permutation, polar, polyRoots, rollDown, type Complex } from '@/lib/number-systems/roots';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('every polynomial has a root', { RootDanceDemo, WindingDemo, LandscapeDemo });

describe('the places where two roots meet', () => {
  it('really are double roots, for every coefficient', () => {
    for (const { p } of POLYS) for (let k = 0; k < p.length - 1; k++) for (const c of meetings(p, k)) {
      const q = p.map((v, i) => (i === k ? c : v));
      const r = polyRoots(q);
      const gaps = r.flatMap((a, i) => r.slice(i + 1).map((b) => Math.hypot(a.re - b.re, a.im - b.im)));
      expect(Math.min(...gaps)).toBeLessThan(2e-3);
    }
  });
  it('a small loop round one swaps two roots, and one round all is a full cycle', () => {
    const p = POLYS[0].p;
    const go = (c: Complex, r: number) => {
      const at = (t: number) => p.map((v, i) => (i === 0 ? cx(c.re + polar(r, t).re, c.im + polar(r, t).im) : v));
      const start = polyRoots(at(0));
      let now = start;
      for (let i = 0; i < 300; i++) now = carryRoots(at((2 * Math.PI * i) / 300), at((2 * Math.PI * (i + 1)) / 300), now, 1);
      return permutation(start, now)!;
    };
    expect(go(meetings(p, 0)[0], 0.1).filter((v, i) => v !== i)).toHaveLength(2);
    const all = go(cx(0), 1.5);
    let [k, len] = [all[0], 1];
    while (k !== 0) { k = all[k]; len++; }
    expect(len).toBe(5);
  });
});
describe('the landscape', () => {
  it('a polynomial has no false bottoms and the hills have several', () => {
    const ends = new Set<string>();
    for (let x = -2; x <= 2; x += 0.5) for (let y = -2; y <= 2; y += 0.5) {
      for (const { p } of POLYS) { const path = rollDown(p, cx(x, y)); expect(abs(evalPoly(p, path[path.length - 1]))).toBeLessThan(1e-6); }
      const e = rollHills(cx(x, y)).slice(-1)[0];
      ends.add(hill(e.re, e.im).toFixed(1));
    }
    expect(ends.size).toBeGreaterThanOrEqual(3);
    expect([...ends].map(Number).filter((v) => v <= 0.35).length).toBeLessThanOrEqual(1);
  });
  it('the hunt starts from a square that holds every root', () => {
    for (const { p } of POLYS) { const h = hunt(p, 2.6, 12); for (const boxes of h) expect(boxes.reduce((s, b) => s + b.count, 0)).toBe(p.length - 1); }
  });
});
