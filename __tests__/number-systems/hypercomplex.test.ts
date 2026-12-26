import { describe, expect, it } from 'vitest';
import * as H from '@/lib/number-systems/hypercomplex';
import { units } from '@/lib/group-theory/operations';
import * as Qn from '@/lib/number-systems/quaternion';
import { dead, deadPair, discriminant, invertBy, kindOf, mulBy, normOf, turnOf, unitCurve } from '@/lib/number-systems/planar';

describe('the doubling machine', () => {
  it('gives Hamilton’s table and agrees with Group Theory’s', () => {
    const [i, j, k] = [1, 2, 3].map((n) => H.unit(4, n));
    expect(H.multiply(i, j)).toEqual(k);
    expect(H.multiply(j, k)).toEqual(i);
    expect(H.multiply(k, i)).toEqual(j);
    expect(H.vecText(H.multiply(j, i))).toBe('−k');
    for (const n of [4, 8] as const) {
      const g = units(n);
      const t = H.unitTable(n);
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const c = g.table[2 * a * g.n + 2 * b];
        expect(c).toBe(2 * t.to[a * n + b] + (t.sign[a * n + b] < 0 ? 1 : 0));
      }
    }
  });
  it('multiplies by the table exactly as by the doubling rule', () => {
    const r = H.randomSource(3);
    for (const n of [1, 2, 4, 8, 16, 32]) for (let k = 0; k < 20; k++) { const [x, y] = [H.randomVec(n, r), H.randomVec(n, r)]; expect(H.multiply(x, y).map((v) => v + 0)).toEqual(H.doubled(x, y).map((v) => v + 0)); }
  });
  it('has the seven lines of the Fano plane', () => {
    const pairs = new Set<string>();
    for (const [a, b, c] of H.LINES) {
      for (const [x, y, z] of [[a, b, c], [b, c, a], [c, a, b]]) {
        expect(H.multiply(H.unit(8, x), H.unit(8, y))).toEqual(H.unit(8, z));
        expect(H.multiply(H.unit(8, y), H.unit(8, x)).map((v) => v + 0)).toEqual(H.unit(8, z, -1));
        pairs.add([x, y].sort().join());
      }
    }
    expect(pairs.size).toBe(21);
  });
  it('needs brackets for 168 of the 343 triples, those that do not lie on a line', () => {
    const bad = H.bracketFailures(8);
    expect(bad).toHaveLength(168);
    for (const [a, b, c] of bad) {
      expect(new Set([a, b, c]).size).toBe(3);
      expect(H.LINES.some((l) => [a, b, c].every((v) => l.includes(v as never)))).toBe(false);
      // and then the two answers are opposite
      const t = H.brackets(8, a, b, c);
      expect(t.first.index === t.second.index && t.first.sign === -t.second.sign).toBe(true);
    }
    expect(H.bracketFailures(4)).toHaveLength(0);
  });
  it('loses one law after another', () => {
    const holds = (n: number) => (['conjugate', 'commute', 'associate', 'alternate', 'size', 'divide', 'flexible', 'square'] as const).map((l) => (H.testLaw(n, l, 5).holds ? 1 : 0)).join('');
    expect([1, 2, 4, 8, 16, 32].map(holds)).toEqual(['11111111', '01111111', '00111111', '00011111', '00000011', '00000011']);
  });
  it('finds zero products among the sedenions and none before', () => {
    expect(H.zeroPairs(8)).toHaveLength(0);
    const z = H.zeroPairs(16);
    // 84 pairs of the kind (e_a ± e_b)(e_c ± e_d) up to order, each found both ways round.
    expect(z).toHaveLength(336);
    const planes = new Set(z.map(([p]) => `${p.a},${p.b}`));
    expect(planes.size).toBe(42);
    for (const [p, q] of z) expect(H.isZero(H.multiply(H.pairVec(16, p), H.pairVec(16, q)))).toBe(true);
  });
  it('multiplies sums of squares, and knows that three squares fail', () => {
    for (const n of [1, 2, 4, 8]) { const x = H.asSquares(n === 1 ? 9 : 13, n)[0]; const y = H.asSquares(n === 1 ? 4 : 10, n)[0]; expect(H.normSquared(H.squaresTogether(x, y))).toBe((n === 1 ? 9 : 13) * (n === 1 ? 4 : 10)); }
    expect(H.asSquares(3, 3)).toHaveLength(1);
    expect(H.asSquares(5, 3)).toHaveLength(1);
    expect(H.asSquares(15, 3)).toHaveLength(0);
    for (let m = 0; m < 200; m++) expect(H.asSquares(m, 4).length).toBe(1);
  });
  it('writes inverses', () => { const v = [1, 2, -1, 0, 3, 0, 0, 1]; H.multiply(v, H.inverse(v)).forEach((c, i) => expect(c).toBeCloseTo(i ? 0 : 1, 12)); });
});

describe('turns of space', () => {
  const near = (a: readonly number[], b: readonly number[], d = 9) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], d));
  it('does the turn on the right first', () => {
    const [p, q] = [Qn.turn([1, 0, 0], 0.7), Qn.turn([0, 1, 0.3], -1.1)];
    const v: Qn.Vec3 = [0.2, -0.5, 1];
    near(Qn.carry(Qn.times(q, p), v), Qn.carry(q, Qn.carry(p, v)));
    near(Qn.carry(Qn.negate(q), v), Qn.carry(q, v));
    // q v q⁻¹ itself
    near(Qn.times(Qn.times(q, [0, ...v]), Qn.conj(q)).slice(1), Qn.carry(q, v));
  });
  it('turns a quarter about z from x to y', () => near(Qn.carry(Qn.turn([0, 0, 1], Math.PI / 2), [1, 0, 0]), [0, 1, 0]));
  it('reads ring angles back', () => {
    for (const d of [{ yaw: 0.4, pitch: 0.9, roll: -1.2 }, { yaw: -2.5, pitch: -1.2, roll: 2.8 }]) { const e = Qn.toDials(Qn.fromDials(d)); near([e.yaw, e.pitch, e.roll], [d.yaw, d.pitch, d.roll], 6); }
    const locked = Qn.fromDials({ yaw: 0.5, pitch: Math.PI / 2, roll: 0.3 });
    expect(Qn.between(locked, Qn.fromDials(Qn.toDials(locked)))).toBeLessThan(1e-6);
  });
  it('loses an axis at a pitch of a quarter turn', () => {
    expect(Qn.ringAxes({ yaw: 1, pitch: 0, roll: 0 }).volume).toBeCloseTo(1);
    expect(Qn.ringAxes({ yaw: 1, pitch: Math.PI / 2, roll: 0 }).volume).toBeCloseTo(0);
  });
  it('moves at a steady speed along the shortest way', () => {
    const [a, b] = [Qn.turn([1, 2, 0], 0.4), Qn.negate(Qn.turn([0, 1, 1], 2))];
    const whole = Qn.between(a, b);
    for (const t of [0.25, 0.5, 0.75]) expect(Qn.between(a, Qn.slerp(a, b, t))).toBeCloseTo(t * whole, 9);
  });
  it('slides a double twist off, with both ends held', () => {
    for (let h = 0; h <= 1.0001; h += 0.05) {
      near(Qn.beltLoop(0, h), [1, 0, 0, 0]);
      near(Qn.beltLoop(1, h), [1, 0, 0, 0]);
      for (let s = 0; s <= 1; s += 0.1) expect(Qn.lengthQ(Qn.beltLoop(s, h))).toBeCloseTo(1, 12);
    }
    for (let s = 0; s <= 1; s += 0.1) { near(Qn.beltLoop(s, 0), Qn.beltTwist(s, 2)); near(Qn.beltLoop(s, 1), [1, 0, 0, 0]); }
    near(Qn.beltTwist(1, 1), [-1, 0, 0, 0]);
  });
});

describe('a plane with i² anywhere', () => {
  it('has a size that multiplies, whatever i² is', () => {
    const r = H.randomSource(8);
    for (let k = 0; k < 60; k++) {
      const rule = { p: 4 * r() - 2, q: 4 * r() - 2 };
      const [x, y] = [[r(), r() - 0.5], [r() - 1, 2 * r()]] as const;
      expect(normOf(rule, mulBy(rule, x, y))).toBeCloseTo(normOf(rule, x) * normOf(rule, y), 9);
      const back = invertBy(rule, x);
      if (back) { const one = mulBy(rule, x, back); expect(one[0]).toBeCloseTo(1, 6); expect(one[1]).toBeCloseTo(0, 6); }
      const pair = deadPair(rule);
      expect(!pair).toBe(discriminant(rule) < 0);
      if (pair) expect(Math.hypot(...mulBy(rule, ...pair))).toBeLessThan(1e-9);
    }
  });
  it('sorts the three worlds', () => {
    expect(kindOf({ p: -1, q: 0 })).toBe('complex');
    expect(kindOf({ p: 0, q: 0 })).toBe('dual');
    expect(kindOf({ p: 1, q: 0 })).toBe('split');
    expect(kindOf({ p: -1, q: 2 })).toBe('dual');
    expect(dead({ p: 0, q: 0 })[0]).toEqual([0, 1]);
    expect(unitCurve({ p: -1, q: 0 }, 5)).toHaveLength(1);
    expect(unitCurve({ p: 1, q: 0 }, 5).length).toBeGreaterThan(1);
  });
  it('adds angles when turns are multiplied', () => {
    for (const s of [-1, 0, 1] as const) { const m = mulBy({ p: s, q: 0 }, turnOf(s, 0.4), turnOf(s, 0.9)); const t = turnOf(s, 1.3); expect(m[0]).toBeCloseTo(t[0], 12); expect(m[1]).toBeCloseTo(t[1], 12); }
  });
});
