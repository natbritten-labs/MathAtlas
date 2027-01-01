import { describe, expect, it } from 'vitest';
import { abs, add, cx, mul, powInt, sub, type Complex } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { commutator, isIdentity } from '@/lib/group-theory/perm';
import { circleRound, Dance, DEEP_ENOUGH, keepOff, nestFor, numberFor, phrase, places, SIZES, swaps } from '@/lib/galois/dance';
import { family, nestPerm, spell, type Nest } from '@/lib/galois/monodromy';
import { advance, begin, isHome, nesting, readFormula, turns } from '@/lib/galois/radical';

const EACH = Object.values(SIZES);
const COMMUTATOR: Nest = { a: { k: 0 }, b: { k: 1 } };
const NESTED: Nest = { a: COMMUTATOR, b: { a: { k: 2 }, b: { k: 3 } } };
const gap = (roots: readonly Complex[]) => Math.min(...roots.flatMap((a, i) => roots.slice(0, i).map((b) => abs(sub(a, b)))));
/** The elementary symmetric functions, which are the coefficients up to sign */
const expand = (roots: readonly Complex[]) => roots.reduce<Complex[]>((p, r) => {
  const out = [cx(0), ...p];
  p.forEach((c, i) => { out[i] = sub(out[i], mul(c, r)); });
  return out;
}, [cx(1)]);
const run = (n: number, nest: Nest, size: number) => {
  const dance = new Dance(n);
  let closest = Infinity;
  for (const t of phrase(n, nest, size, 1).path) { expect(dance.lead(t)).toBe(true); closest = Math.min(closest, gap(dance.roots)); }
  return { dance, closest };
};
/** All orders of n things, and the group its commutators generate, by brute force and without the module’s own library */
const all = (n: number): number[][] => (n ? all(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]]);
const after = (a: number[], b: number[]) => a.map((i) => b[i]);
const undo = (a: number[]) => a.map((_, i) => a.indexOf(i));
const derived = (group: number[][]) => {
  const found = new Map<string, number[]>();
  for (const a of group) for (const b of group) { const c = after(after(a, b), after(undo(a), undo(b))); found.set(c.join(), c); }
  const queue = [...found.values()];
  const gens = queue.slice();
  for (const x of queue) for (const g of gens) { const c = after(x, g); if (!found.has(c.join())) { found.set(c.join(), c); queue.push(c); } }
  return [...found.values()];
};

describe('the dance of x^n − x + t', () => {
  it('starts from exact solutions', () => {
    for (const n of [2, 3, 4, 5]) for (const x of places(n)) expect(abs(numberFor(n, x))).toBeLessThan(1e-14);
  });
  it.each(EACH)('keeps the coefficients true along every circle of size %f', (size) => {
    for (const n of [2, 3, 4, 5]) for (let k = 0; k < n - 1; k++) {
      const dance = new Dance(n);
      circleRound(n, k, size).forEach((t, i) => {
        dance.lead(t);
        const p = expand(dance.roots);
        family(n).at(t).forEach((c, j) => expect(abs(sub(p[j], c))).toBeLessThan(1e-11));
        if (i % 60 === 7) for (const z of polyRoots(family(n).at(t))) expect(Math.min(...dance.roots.map((r) => abs(sub(r, z))))).toBeLessThan(1e-8);
      });
    }
  });
  it.each(EACH)('closes each circle of size %f exactly and swaps the two solutions named', (size) => {
    for (const n of [2, 3, 4, 5]) for (let k = 0; k < n - 1; k++) {
      const circle = circleRound(n, k, size);
      expect([circle[0], circle.at(-1)]).toEqual([cx(0), cx(0)]);
      const { dance, closest } = run(n, { k }, size);
      const swapped = places(n).map((_, i) => (i === 0 ? k + 1 : i === k + 1 ? 0 : i));
      expect(dance.order()).toEqual(swapped);
      expect(swaps(n)[k]).toEqual(swapped);
      // Gowns are under 0.21 wide on each side, so nobody is ever danced through.
      if (n === 5) expect(closest).toBeGreaterThan(0.42);
    }
  });
  it('sends three round in a ring after A, B, A back, B back, whatever the two circles', () => {
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) {
      const order = run(5, { a: { k: a }, b: { k: b } }, 1.3).dance.order()!;
      expect(order).toEqual(commutator(swaps(5)[a], swaps(5)[b]));
      const moved = order.filter((j, i) => j !== i).length;
      expect([moved, order[order[order[0]]], order[0] === 0]).toEqual([3, 0, false]);
    }
    const nested = run(5, NESTED, SIZES.small).dance.order()!;
    expect(nested.filter((j, i) => j !== i)).toHaveLength(3);
  });
  it('runs out of moving dances at depth 1, 2 and 3, and with five dancers never', () => {
    const sizes = (n: number) => { let g = all(n); return [0, 1, 2, 3, 4].map((d) => (d ? (g = derived(g)) : g).length); };
    expect(sizes(2)).toEqual([2, 1, 1, 1, 1]);
    expect(sizes(3)).toEqual([6, 3, 1, 1, 1]);
    expect(sizes(4)).toEqual([24, 12, 4, 1, 1]);
    expect(sizes(5)).toEqual([120, 60, 60, 60, 60]);
    for (const n of [2, 3, 4]) expect(sizes(n).indexOf(1)).toBe(DEEP_ENOUGH[n]);
  });
  it('dances the nests it says it does', () => {
    for (const n of [2, 3, 4, 5]) for (let depth = 1; depth <= Math.min(3, DEEP_ENOUGH[n]); depth++) {
      const nest = nestFor(n, depth);
      expect(spell(nest)).toHaveLength(4 ** depth);
      const order = run(n, nest, 1.3).dance.order()!;
      expect(order).toEqual(nestPerm(nest, swaps(n)));
      expect(isIdentity(order)).toBe(depth === DEEP_ENOUGH[n]);
    }
  });
  it('brings formulas home after a commutator if their roots are not nested, and nested ones after the nested dance', () => {
    const walk = (text: string, nest: Nest, size: number) => {
      const { e } = readFormula(text) as { e: Parameters<typeof nesting>[0] };
      const { path } = phrase(5, nest, size, 1);
      const start = begin(e, path[0])!;
      let now = start;
      for (let i = 1; i < path.length; i++) { const next = advance(e, path[i - 1], path[i], now); expect(next, text).not.toBeNull(); now = next!; }
      return { depth: nesting(e), home: isHome(start, now), dials: [...turns(e, start, now).values()] };
    };
    for (const text of ['sqrt(t-0.3)', 'root5(t-0.5)+cbrt(t-0.4i)', 'sqrt(t-0.6)*cbrt(t-0.2i)/(t+9)']) {
      const r = walk(text, COMMUTATOR, SIZES.wide);
      expect(r).toEqual({ depth: 1, home: true, dials: r.dials.map(() => 0) });
    }
    // A single circle is not enough, and neither is a plain commutator when a root stands inside a root.
    expect(walk('sqrt(t-0.3)', { k: 0 }, SIZES.wide).home).toBe(false);
    const deep = 'cbrt(1.5i + sqrt(t-0.3)*sqrt(t-0.3i))';
    for (const text of ['sqrt(0.4 + cbrt(t-0.3))', 'root5(sqrt(t-0.3) + cbrt(t-0.3i))', deep]) expect(walk(text, NESTED, SIZES.small)).toMatchObject({ depth: 2, home: true });
    expect(run(5, NESTED, SIZES.small).dance.order()).not.toEqual([0, 1, 2, 3, 4]);
  });
  it('the sign in the quadratic formula changes with one turn and changes back with the next', () => {
    const { e } = readFormula('(1 + sqrt(1 - 4t))/2') as { e: Parameters<typeof nesting>[0] };
    const circle = circleRound(2, 0, 1.3);
    const start = begin(e, circle[0])!;
    let now = start;
    const once = () => { for (let i = 1; i < circle.length; i++) now = advance(e, circle[i - 1], circle[i], now)!; return now.value.re; };
    expect(start.value.re).toBeCloseTo(1, 12);
    expect(once()).toBeCloseTo(0, 9);
    expect(once()).toBeCloseTo(1, 9);
  });
});

describe('by hand', () => {
  it('finds the number t that puts a solution at a chosen point', () => {
    for (const n of [2, 3, 4, 5]) { const x = cx(0.4, -0.7); expect(abs(add(sub(powInt(x, n), x), numberFor(n, x)))).toBeLessThan(1e-14); }
  });
  it('never lets two solutions touch', () => {
    for (const n of [2, 3, 4, 5]) for (const m of family(n).meetings) for (const off of [cx(0), cx(0.004, 0.003), cx(-0.01, 0.01)]) {
      const t = keepOff(n, add(m, off));
      expect(gap(polyRoots(family(n).at(t)))).toBeGreaterThan(0.25);
    }
    expect(keepOff(5, cx(0.1, 0.1))).toEqual(cx(0.1, 0.1));
  });
});

it('times a dance without jumps', () => {
  const p = phrase(5, NESTED, SIZES.small, 12);
  expect(p.when).toHaveLength(p.path.length);
  expect(p.when.at(-1)).toBeCloseTo(12, 9);
  expect(p.when.every((v, i) => !i || v > p.when[i - 1])).toBe(true);
});
