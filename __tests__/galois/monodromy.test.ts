import { describe, expect, it } from 'vitest';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { compose, cycleText, isIdentity } from '@/lib/group-theory/perm';
import { arrival, closure, cover, depthOf, family, follow, nestPerm, reachable, spell, stubborn, wordPath, type Nest } from '@/lib/galois/monodromy';
import { advance, begin, isHome, nesting, readFormula, showExpr, turns } from '@/lib/galois/radical';

const walk = (text: string, path: readonly Complex[]) => {
  const r = readFormula(text);
  if ('error' in r) throw new Error(r.error);
  const start = begin(r.e, path[0])!;
  let now: typeof start | null = start;
  for (let i = 1; i < path.length && now; i++) now = advance(r.e, path[i - 1], path[i], now);
  return { e: r.e, start, now };
};
describe('loops of x^n − x + t', () => {
  it('swap the middle root with one of the others, and generate everything', () => {
    for (const n of [2, 3, 4, 5]) {
      const f = family(n);
      f.basic.forEach((p, k) => expect(cycleText(p)).toBe(`(1 ${k + 2})`));
      expect(closure(f.basic)).toHaveLength([0, 1, 2, 6, 24, 120][n]);
    }
  });
  it('compose from left to right', () => {
    const f = family(4);
    const path = wordPath([{ k: 0, back: false }, { k: 1, back: false }], f.loops);
    expect(arrival(f.start, follow(path.map(f.at), f.start)!.at(-1)!)).toEqual(compose(f.basic[0], f.basic[1]));
  });
  it('run out of moving commutators for degrees 2, 3 and 4, never for 5', () => {
    const sizes = (n: number) => [0, 1, 2, 3, 4].map((d) => reachable(d, family(n).basic).length);
    expect(sizes(2)).toEqual([2, 1, 1, 1, 1]);
    expect(sizes(3)).toEqual([6, 3, 1, 1, 1]);
    expect(sizes(4)).toEqual([24, 12, 4, 1, 1]);
    expect(sizes(5)).toEqual([120, 60, 60, 60, 60]);
    for (const [n, last] of [[2, 0], [3, 1], [4, 2]]) {
      expect(stubborn(last, family(n).basic)).not.toBeNull();
      expect(stubborn(last + 1, family(n).basic)).toBeNull();
    }
  });
  it('carry the roots just as the permutations say, for nested commutators', () => {
    const f = family(5);
    for (const d of [0, 1, 2, 3]) {
      const nest = stubborn(d, f.basic) as Nest;
      expect(depthOf(nest)).toBe(d);
      expect(spell(nest)).toHaveLength(4 ** d);
      const end = follow(wordPath(spell(nest), f.loops).map(f.at), f.start)!.at(-1)!;
      const p = arrival(f.start, end)!;
      expect(p).toEqual(nestPerm(nest, f.basic));
      expect(isIdentity(p)).toBe(false);
    }
  });
});
describe('formulas with roots', () => {
  it('reads and prints', () => {
    const r = readFormula('√(1−4t)/2 + cbrt(t + sqrt(t^2 - 1/27))');
    expect('e' in r && showExpr(r.e)).toBe('√(1 − 4t)/2 + ∛(t + √(t^{2} − 1/27))');
    expect('e' in r && nesting(r.e)).toBe(2);
    for (const bad of ['', 'x', 'sqrt(', 't)', 't^t', 'sqrt(sqrt(sqrt(sqrt(sqrt(t)))))']) expect(readFormula(bad)).toHaveProperty('error');
  });
  it('come home after commutators as deep as their nesting, while the five roots do not', () => {
    const f = family(5);
    const formulas = ['(t^2+3)/(t-2)', 'sqrt(t)', 'root5(t^3-t+1)', 'sqrt(t+0.4)*cbrt(t-0.3i)', 'cbrt(t + sqrt(t^2 - 0.1))', 'sqrt(1 + root5(t))/(2+sqrt(t-0.535))', 'sqrt(t + cbrt(1 + sqrt(t - 0.2)))', 'root5(sqrt(t+0.5i) + cbrt(t^2+sqrt(t)))'];
    for (const text of formulas) {
      const r = readFormula(text) as { e: Parameters<typeof nesting>[0] };
      const nest = stubborn(nesting(r.e), f.basic)!;
      const { start, now, e } = walk(text, wordPath(spell(nest), f.loops));
      expect(now, text).not.toBeNull();
      expect(isHome(start, now!), text).toBe(true);
      expect([...turns(e, start, now!).values()].every((k) => k === 0)).toBe(true);
      expect(isIdentity(nestPerm(nest, f.basic))).toBe(false);
    }
  });
  it('the formula for quadratics does change with a single loop', () => {
    const f = family(2);
    const { start, now, e } = walk('(1 + sqrt(1 - 4t))/2', f.loops[0]);
    expect(isHome(start, now!)).toBe(false);
    expect([...turns(e, start, now!).values()]).toEqual([1]);
    expect(Math.abs(start.value.re - f.start[1].re)).toBeLessThan(1e-9);
  });
  it('gives up where something under a root vanishes', () => {
    expect(begin(({ op: 'root', n: 2, id: 0, a: { op: 't' } }), cx(0))).toBeNull();
    const { now } = walk('sqrt(t)', [cx(-1), cx(1)]);
    expect(now).toBeNull();
  });
});
describe('the equation P(x) = t', () => {
  const group = (...c: number[]) => cover(c.map((v) => cx(v)))!;
  it('has the group one expects', () => {
    expect(group(0, 0, 1).group).toHaveLength(2);
    expect(group(0, 0, 0, 0, 1).group).toHaveLength(4);
    expect(group(0, 5, 0, -5, 0, 1).group).toHaveLength(10); // Chebyshev, degree 5
    expect(group(0, -1, 0, 0, 0, 1).group).toHaveLength(120);
    expect(group(0, 0, -2, 0, 1).group).toHaveLength(8);
    expect(group(0, -1, 0, 0, 0, 0, 1).group).toHaveLength(720);
    expect(group(0, 0, -3, 0, 0, 0, 1).group.length).toBeLessThan(720);
  });
  it('all loops together make one full cycle', () => {
    for (const c of [[0, -1, 0, 0, 0, 1], [1, 2, -3, 1, 1], [0, 1, 1, 0, 2, 1]]) {
      const g = group(...c);
      const all = g.perms.reduce((a, b) => compose(a, b));
      expect(cycleText(all).split(' ')).toHaveLength(c.length - 1);
    }
  });
});
describe('covers of awkward polynomials', () => {
  const group = (...c: number[]) => cover(c.map((v) => cx(v)));
  it('does not depend on the size of the coefficients', () => {
    expect(group(0, -1, 0, 1)!.critical).toHaveLength(2);
    expect(group(0, -0.001, 0, 0.001)!.critical).toHaveLength(2);
    expect(group(0, -0.001, 0, 0.001)!.group).toHaveLength(6);
  });
  it('counts equal values once and refuses values too close to tell apart', () => {
    // (x² − 1)² has the value 0 at both 1 and −1.
    expect(group(1, 0, -2, 0, 1)!.critical).toHaveLength(2);
    expect(group(1, 0.0005, -2, 0, 1)).toBeNull();
  });
});
