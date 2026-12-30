import { describe, expect, it } from 'vitest';
import { numberCF, numberValue } from '@/lib/diophantine/numbers';
import { bestApproximationsFirstKind } from '@/lib/diophantine/approx';
import { farey, sternBrocotPath } from '@/lib/diophantine/farey';
import { distanceToInteger, ONE, pow10, ZERO, type Interval } from '@/lib/diophantine/real';
import {
  basisAt, betweenWhich, fractionGoal, fractionOf, nudged, pearlsAt, special, type Goal, type SpecialId,
} from '@/lib/diophantine/pearls';

const B = BigInt;
const abs = (x: bigint) => (x < ZERO ? -x : x);
const IDS: SpecialId[] = ['phi', 'sqrt2', 'e', 'pi'];
const value: Record<SpecialId, number> = { phi: (1 + Math.sqrt(5)) / 2, sqrt2: Math.SQRT2, e: Math.E, pi: Math.PI };
const WIDE = 24;
const view = (goal: Goal, lnh: number, reach = 3) => {
  const basis = basisAt(goal, lnh, WIDE, WIDE * reach);
  return { basis, pearls: pearlsAt(basis, reach, WIDE, () => 1 / WIDE ** 2) };
};

describe('the numbers the thread falls towards', () => {
  it('have the partial quotients that certified digits give', () => {
    for (const id of IDS) {
      const goal = special(id);
      numberCF(id, 60).slice(0, 30).forEach((a, n) => {
        // The complete quotient begins with the partial quotient
        expect(Math.floor(goal.tail(n) + 1e-9)).toBe(Number(a));
      });
    }
  });

  it('go through known fractions', () => {
    const list = (id: SpecialId, n: number) => Array.from({ length: n }, (_, k) => {
      const { p, q } = special(id).convergent(k)!;
      return `${p}/${q}`;
    });
    expect(list('pi', 5)).toEqual(['3/1', '22/7', '333/106', '355/113', '103993/33102']);
    expect(list('sqrt2', 5)).toEqual(['1/1', '3/2', '7/5', '17/12', '41/29']);
    expect(list('phi', 6)).toEqual(['1/1', '2/1', '3/2', '5/3', '8/5', '13/8']);
    expect(list('e', 6)).toEqual(['2/1', '3/1', '8/3', '11/4', '19/7', '87/32']);
  });

  it('miss the middle of a ball by q²(α − p/q) diameters', () => {
    for (const id of IDS) {
      for (let n = 0; n < 6; n++) {
        const { p, q } = special(id).convergent(n)!;
        expect(special(id).miss(n)).toBeCloseTo((value[id] - Number(p) / Number(q)) * Number(q) ** 2, 5);
      }
    }
    // 355/113 is hit almost in the middle, and the golden ratio always near the edge, at 1/√5
    expect(Math.abs(special('pi').miss(3))).toBeLessThan(0.0035);
    expect(Math.abs(special('phi').miss(40))).toBeCloseTo(1 / Math.sqrt(5), 12);
  });

  it('cross exactly the balls of the fractions within 1/(2q²)', () => {
    for (const id of IDS) {
      const alpha = numberValue(id, 60);
      const near: string[] = [];
      for (let q = 1; q <= 40000; q++) {
        // |α − p/q| < 1/(2q²) is q·|qα − p| < ½, and p has to be the nearest whole number
        const { p, dist } = distanceToInteger(alpha, B(q));
        if (q * dist >= 0.5) continue;
        let [a, b] = [Number(p), q];
        while (b) [a, b] = [b, a % b];
        if (a === 1) near.push(`${p}/${q}`);
      }
      const goal = special(id);
      const crossed: string[] = [];
      for (let n = 0; goal.convergent(n)!.q <= B(40000); n++) {
        const { p, q } = goal.convergent(n)!;
        if (Math.abs(goal.miss(n)) < 0.5) crossed.push(`${p}/${q}`);
      }
      expect(crossed).toEqual(near);
    }
  });
});

describe('the balls in view', () => {
  it('are all the fractions there, at their true places, at a scale where doubles can check', () => {
    const h = 0.05;
    const { basis, pearls } = view(special('e'), Math.log(h), 2);
    const got = pearls.filter((o) => Math.abs(o.x) <= 2).map((o) => {
      const f = fractionOf(basis, o);
      expect(o.x).toBeCloseTo((Number(f.p) / Number(f.q) - Math.E) / h, 8);
      expect(o.d * h * Number(f.q) ** 2).toBeCloseTo(1, 10);
      return `${f.p}/${f.q}`;
    });
    // The Farey sequence of the same order, moved along by 2, is an independent list
    const order = Math.floor(WIDE / Math.sqrt(h));
    const want = [...farey(order).map(({ p, q }) => [p + 2 * q, q]), ...farey(order).slice(1).map(({ p, q }) => [p + 3 * q, q])]
      .filter(([p, q]) => Math.abs(p / q - Math.E) <= 2 * h).map(([p, q]) => `${p}/${q}`);
    expect(new Set(got)).toEqual(new Set(want));
    expect(got.length).toBe(want.length);
  });

  it.each([-1, -40, -900])('never overlap, and touch exactly when the determinant is 1, at depth e^%i', (lnh) => {
    for (const goal of [special('phi'), special('pi'), nudged(special('phi'), -5, 0.3, () => 0.37)]) {
      if (lnh < goal.deepest) continue;
      const { basis, pearls } = view(goal, lnh);
      expect(pearls.length).toBeGreaterThan(200);
      const f = pearls.map((o) => fractionOf(basis, o));
      for (let i = 0; i < f.length; i++) {
        for (let j = 0; j < i; j++) {
          // Squared distance of centres less squared sum of radii is ((ps − qr)² − 1)/(qs)²
          const det = abs(f[i].p * f[j].q - f[i].q * f[j].p);
          if (det < ONE) throw new Error('the same ball twice');
          if (det === ONE) expect(pearls[i].kind).not.toBe(pearls[j].kind);
          const [a, b] = [pearls[i], pearls[j]];
          const gap = Math.hypot(a.x - b.x, (a.d - b.d) / 2) - (a.d + b.d) / 2;
          if (det === ONE ? Math.abs(gap) > 1e-6 * Math.max(1, a.d, b.d) : gap < 0) throw new Error(`gap ${gap}`);
        }
      }
    }
  });

  it('know which balls they touch', () => {
    const { basis, pearls } = view(special('sqrt2'), -30);
    const at = new Map(pearls.map((o) => [`${fractionOf(basis, o).q}`, o]));
    let checked = 0;
    for (const o of pearls) {
      const f = fractionOf(basis, o);
      for (const mother of betweenWhich(f)!) {
        expect(abs(mother.p * f.q - mother.q * f.p)).toBe(ONE);
        expect(mother.q < f.q).toBe(true);
        const real = at.get(`${mother.q}`);
        if (!real) continue;
        // The shader finds it as ratio mate + k, with k = 0 or −1
        const ratio = [o.mate, o.mate - 1].find((r) => Math.abs(1 / r ** 2 - real.d / o.d) < 1e-6 * (real.d / o.d))!;
        expect((o.side / ratio) * o.d).toBeCloseTo(real.x - o.x, 6);
        expect(ratio === o.mate ? o.mateKind : o.mateKind ^ o.kind).toBe(real.kind);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(300);
  });

  it('look the same again and again on the way to the golden ratio', () => {
    // Its fall repeats: after one more convergent the picture is mirrored and φ² times deeper
    const step = 2 * Math.log(value.phi);
    const sizes = (lnh: number) => view(special('phi'), lnh).pearls.map((o) => o.d).sort((a, b) => b - a).slice(0, 40);
    sizes(-500 - step).forEach((d, i) => expect(d / sizes(-500)[i]).toBeCloseTo(1, 9));
  });

  it('finish at a fraction: beyond its own ball the line there meets no smaller one', () => {
    const goal = fractionGoal({ p: B(355), q: B(113) });
    const { basis, pearls } = view(goal, Math.log(1 / 113 ** 2));
    const hit = pearls.filter((o) => Math.abs(o.x) < o.d / 2);
    expect(hit.map((o) => `${fractionOf(basis, o).p}`).sort()).toEqual(['22', '3', '355'].sort());
    expect(hit.find((o) => fractionOf(basis, o).p === B(355))!.d).toBeCloseTo(1, 10);
  });
});

describe('choosing a number by hand', () => {
  it('moves it by that much, however deep', () => {
    for (const lnh of [0, -20, -300]) {
      const from = special('pi');
      const to = nudged(from, lnh, 0.25);
      const k = Math.ceil(-lnh / Math.LN10) + 12;
      const moved = to.scaled(k) - from.scaled(k);
      expect(Number(moved) / 10 ** (k + lnh / Math.LN10)).toBeCloseTo(0.25, 6);
    }
  });

  it('gives the digits that are known', () => {
    const x: Interval = numberValue('pi', 100);
    expect(special('pi').scaled(80)).toBe(x.lo / pow10(20));
  });
});

it('agrees with the walk down the Stern–Brocot tree about 22/7', () => {
  expect(betweenWhich({ p: B(22), q: B(7) })).toEqual([{ p: B(3), q: B(1) }, { p: B(19), q: B(6) }]);
  const { steps } = sternBrocotPath([3, 7], 9);
  expect(steps.at(-1)!.node).toEqual({ p: 19, q: 6 });
});

it('says what is true of the special numbers', () => {
  const best = bestApproximationsFirstKind(numberValue('pi', 60), numberCF('pi', 60), B(20000)).map(({ p, q }) => `${p}/${q}`);
  expect(best[best.indexOf('355/113') + 1]).toBe('52163/16604');
  const across = (id: SpecialId, n: number) => 2 * Math.abs(special(id).miss(n));
  expect(across('sqrt2', 40)).toBeCloseTo(Math.SQRT1_2, 12);
  for (let n = 1; n < 60; n++) expect(across('phi', n)).toBeGreaterThan(0.76);
  // The convergents of e just before its partial quotients 2, 4, 6, …
  for (let n = 4; n < 60; n += 3) expect(across('e', n)).toBeLessThan(across('e', n - 3));
  expect(across('e', 58)).toBeLessThan(0.06);
});
