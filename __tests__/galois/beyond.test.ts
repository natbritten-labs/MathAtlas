import { describe, expect, it } from 'vitest';
import { abs, add, cx, mul, polar, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { evalPoly, polyRoots } from '@/lib/complex/polynomial';
import { bring, bringSeries, BRING_RADIUS, solveByBring } from '@/lib/galois/bring';
import { applyM, corners, edges, faces, five, fromSphere, invariant, liftPath, octahedra, quinticFor, solid, solveInvariant, toSphere, turnBetween, turns60, type Pair } from '@/lib/galois/icosahedron';
import { foldPlan, miss, realRoots, reflect } from '@/lib/galois/origami';
import { drawSeventeen } from '@/lib/galois/seventeen';
import { arrival } from '@/lib/galois/monodromy';
import { cycleType, seeded } from '@/lib/group-theory/perm';

const near = (a: readonly Complex[], b: readonly Complex[], eps = 1e-6) => { for (const z of a) expect(Math.min(...b.map((w) => abs(sub(z, w))))).toBeLessThan(eps); };
describe('the icosahedron', () => {
  const p = fromSphere([0.3, -0.5, Math.sqrt(1 - 0.34)]);
  it('has 60 turns that keep Klein’s number', () => {
    expect(turns60()).toHaveLength(60);
    for (const m of turns60()) expect(abs(sub(invariant(applyM(m, p)), invariant(p)))).toBeLessThan(1e-7 * (1 + abs(invariant(p))));
    expect(toSphere(p)[1]).toBeCloseTo(-0.5);
  });
  it('satisfies T² + H³ = 1728 f⁵ and has the right zeros', () => {
    expect(abs(sub(add(powInt(edges(p), 2), powInt(faces(p), 3)), scale(powInt(corners(p), 5), 1728)))).toBeLessThan(1e-9);
    const s = solid();
    expect([s.corners.length, s.edges.length, s.faces.length]).toEqual([12, 30, 20]);
    const mid = (is: readonly number[]) => { const v = is.reduce((a, i) => a.map((x, k) => x + s.corners[i][k]), [0, 0, 0]); const n = Math.hypot(...v); return fromSphere(v.map((x) => x / n)); };
    for (const c of s.corners) expect(abs(corners(fromSphere(c)))).toBeLessThan(1e-9);
    for (const e of s.edges) expect(abs(edges(mid(e)))).toBeLessThan(1e-7);
    for (const f of s.faces) expect(abs(faces(mid(f)))).toBeLessThan(1e-8);
    expect(octahedra().map((o) => o.length)).toEqual([6, 6, 6, 6, 6]);
  });
  it('hands out five numbers that solve a quintic, and turns shuffle them evenly', () => {
    const r = five(p);
    near(r, polyRoots(quinticFor(invariant(p))), 1e-5);
    const types = new Map<string, number>();
    for (const m of turns60()) { const t = cycleType(arrival(r, five(applyM(m, p)))!).join('+'); types.set(t, (types.get(t) ?? 0) + 1); }
    expect(Object.fromEntries(types)).toEqual({ '1+1+1+1+1': 1, '5': 24, '3+1+1': 20, '2+2+1': 15 });
  });
  it('turns when Z runs round 0, 1 or everything', () => {
    const Z0 = cx(0.5, 0.35);
    const q = solveInvariant(Z0) as Pair;
    expect(abs(sub(invariant(q), Z0))).toBeLessThan(1e-8);
    const loop = (c: Complex, back = 1) => { const d = sub(Z0, c); return Array.from({ length: 241 }, (_, i) => add(c, mul(d, polar(1, (back * 2 * Math.PI * i) / 240)))); };
    const kind = (path: Complex[]) => { const end = liftPath(q, path)!.at(-1)!; expect(turnBetween(q, end)).toBeGreaterThan(0); return cycleType(arrival(five(q), five(end))!).join('+'); };
    expect(kind(loop(cx(0)))).toBe('3+1+1');
    expect(kind(loop(cx(1)))).toBe('2+2+1');
    const wide = [...Array.from({ length: 40 }, (_, i) => add(Z0, cx(0, i / 20))), ...Array.from({ length: 240 }, (_, i) => add(cx(0.5), polar(2.35, Math.PI / 2 + (2 * Math.PI * i) / 240))), ...Array.from({ length: 41 }, (_, i) => add(Z0, cx(0, 2 - i / 20)))];
    expect(kind(wide)).toBe('5');
  });
});
describe('the Bring radical', () => {
  it('solves w⁵ + w + a = 0 on every branch, and agrees with its series', () => {
    for (const a of [cx(0.3), cx(-0.4, 0.2), cx(0, 0.45), cx(5, -3), cx(-40, 2), cx(0.6)]) for (let b = 0; b < 5; b++) { const w = bring(a, b); expect(abs(add(add(powInt(w, 5), w), a)) / (1 + abs(a))).toBeLessThan(1e-9); }
    for (const a of [cx(0.3), cx(-0.4, 0.2), cx(0, 0.45)]) expect(abs(sub(bring(a), bringSeries(a, 300)))).toBeLessThan(1e-9);
    expect(BRING_RADIUS).toBeCloseTo(0.535, 3);
    near(polyRoots([cx(2, 1), cx(1), cx(0), cx(0), cx(0), cx(1)]), [0, 1, 2, 3, 4].map((b) => bring(cx(2, 1), b)));
  });
  it('solves general quintics, checked against ordinary root finding', () => {
    const rnd = seeded(5);
    const list = [[-1, -1, 0, 0, 0, 1], [-2, 0, 0, 0, 0, 1], [12, -5, 0, 0, 0, 1], [6, -5, 4, -3, 2, 1], [1, 1, 1, 1, 1, 1], [-120, 274, -225, 85, -15, 1], [0, 4, 0, -5, 0, 1]];
    for (let k = 0; k < 300; k++) list.push([...Array.from({ length: 5 }, () => Math.round(rnd() * 20 - 10)), 1]);
    let worst = 0;
    for (const c of list) {
      const p = c.map((v) => cx(v));
      const true_ = polyRoots(p);
      const gap = Math.min(...true_.flatMap((a, i) => true_.slice(i + 1).map((b) => abs(sub(a, b)))));
      if (gap < 0.02) continue;
      const w = solveByBring(p);
      expect(w, c.join()).not.toBeNull();
      expect(w!.residual, c.join()).toBeLessThan(1e-6);
      worst = Math.max(worst, w!.residual);
      near(true_, w!.roots, 1e-5);
      for (const r of w!.roots) expect(Number.isFinite(abs(evalPoly(p, r)))).toBe(true);
    }
    expect(worst).toBeLessThan(1e-6);
  });
});
describe('paper and compasses', () => {
  it('a crease lands both points exactly when its slope solves the cubic', () => {
    for (const [a, b, c] of [[0, 0, -2], [1, -2, -1], [0, -3, 1], [0.5, 1, -1]]) {
      const f = foldPlan(a, b, c);
      for (const m of [-2, -0.3, 0.7, 1.9]) {
        expect(reflect(f.P, m)[1]).toBeCloseTo(-1, 12);
        expect(miss(f, m)).toBeCloseTo((2 * (((m + a) * m + b) * m + c)) / (1 + m * m), 10);
      }
      const roots = realRoots(a, b, c);
      expect(roots.length).toBeGreaterThan(0);
      for (const m of roots) expect(Math.abs(miss(f, m))).toBeLessThan(1e-9);
    }
    expect(realRoots(1, -2, -1)[2]).toBeCloseTo(2 * Math.cos((2 * Math.PI) / 7), 10);
    expect(realRoots(0, 0, -2)[0]).toBeCloseTo(Math.cbrt(2), 10);
  });
  it('Richmond’s steps end at corners 3 and 5 of the 17-gon', () => {
    const d = drawSeventeen();
    const at = (k: number) => [Math.cos((2 * Math.PI * k) / 17), Math.sin((2 * Math.PI * k) / 17)];
    d.third.forEach((v, i) => expect(v).toBeCloseTo(at(3)[i], 12));
    d.fifth.forEach((v, i) => expect(v).toBeCloseTo(at(5)[i], 12));
    for (const a of d.acts) for (const m of a.marks) for (const v of Object.values(m).flat()) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
  });
});
