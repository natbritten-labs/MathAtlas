import { describe, expect, it } from 'vitest';
import { ageFromShare, atomLifetimes, compounded, compoundingSteps, doublingTime, eBySeries, logistic, overtakes } from '@/lib/functions/growth';
import { briggs, isqrt, logBase, multiplyByTable, scientific } from '@/lib/functions/logs';
import { place, read, readingError, settingToDivide, settingToMultiply, slipTo, ticksFor, type ScaleName } from '@/lib/functions/sliderule';
import { combineDecibels, differenceFor, hydrogenIons, LOG_SCALES, ratioBetween } from '@/lib/functions/scales';
import { compose, cobweb, fateOf, fixedPoint, lineThen, orbit, ordersAgree } from '@/lib/functions/compose';
import { applyOp, halvingSteps, inverseOn, mirror, oneToOne, preimages, runChain, undoChain, undoOp, type Op, type OpKind } from '@/lib/functions/inverse';

describe('growth', () => {
  it('doubles in a doubling time', () => {
    for (const r of [0.0001, 0.02, 0.07, 1, 5]) expect((1 + r) ** doublingTime(r)).toBeCloseTo(2, 8);
    expect(doublingTime(1)).toBe(1);
  });

  it('climbs towards e from below as compounding gets finer', () => {
    let last = 0;
    for (const n of [1, 2, 12, 365, 1e5, 1e9, 1e15]) {
      const v = compounded(1, n);
      expect(v).toBeGreaterThanOrEqual(last);
      expect(v).toBeLessThanOrEqual(Math.E + 1e-15);
      last = v;
    }
    expect(last).toBeCloseTo(Math.E, 12);
    expect(compounded(1, 1)).toBe(2);
    expect(eBySeries(20)).toBeCloseTo(Math.E, 14);
    expect(eBySeries(3)).toBeCloseTo(8 / 3, 14);
    expect(compoundingSteps(1, 4, 1).at(-1)![1]).toBeCloseTo(1.25 ** 4, 12);
  });

  it('finds where 2ˣ finally passes xⁿ', () => {
    for (const n of [1, 2, 3, 5, 10]) {
      const x = overtakes(2, n);
      expect(2 ** x).toBeGreaterThan(x ** n);
      if (x > 1) expect(2 ** (x - 1)).toBeLessThanOrEqual((x - 1) ** n);
    }
    expect(overtakes(2, 2)).toBe(5);
    expect(overtakes(2, 10)).toBe(59);
  });

  it('logistic: half the limit in the middle, symmetric about it', () => {
    const f = logistic({ limit: 100, rate: 0.5, middle: 8 });
    expect(f(8)).toBe(50);
    expect(f(11) + f(5)).toBeCloseTo(100, 10);
    expect(f(1e6)).toBe(100);
    expect(f(-1e6)).toBe(0);
  });

  it('atoms: about half survive each half-life, the same run every time', () => {
    const lives = atomLifetimes(20_000, 3);
    expect(atomLifetimes(20_000, 3)).toEqual(lives);
    for (let k = 1; k <= 4; k++) {
      const left = lives.filter((t) => t > k).length / lives.length;
      const p = 0.5 ** k;
      expect(Math.abs(left - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / lives.length));
    }
    expect(lives.every((t) => Number.isFinite(t) && t >= 0)).toBe(true);
    expect(ageFromShare(0.25, 5700)).toBe(11400);
  });
});

describe('logarithms', () => {
  it('obeys its rules from 10⁻³⁰⁰ to 10³⁰⁰', () => {
    const xs = [1e-300, 1e-12, 0.3, 1, 2, 7.5, 1e9, 1e300];
    for (const b of [2, Math.E, 10, 1.01, 0.5]) {
      for (const x of xs) {
        expect(logBase(b, 1 / x)).toBeCloseTo(-logBase(b, x), 6);
        expect(logBase(b, x) / logBase(10, x) || 0).toBeCloseTo(x === 1 ? 0 : 1 / Math.log10(b), 8);
        for (const y of [0.5, 3]) {
          expect(Math.abs(logBase(b, x * y) - logBase(b, x) - logBase(b, y))).toBeLessThan(1e-9 * (1 + Math.abs(logBase(b, x))));
        }
      }
      expect(logBase(b, b)).toBeCloseTo(1, 12);
      expect(logBase(b, 1) + 0).toBe(0);
    }
  });

  it('writes numbers in scientific form', () => {
    for (const x of [1, 9.999999999999999, 10, 1000, 0.001, 6.02e23, 1e-300]) {
      const { m, e } = scientific(x);
      expect(m).toBeGreaterThanOrEqual(1);
      expect(m).toBeLessThan(10);
      expect(m * 10 ** e / x).toBeCloseTo(1, 12);
    }
  });

  it('takes exact integer square roots', () => {
    for (const n of [0, 1, 2, 3, 4, 15, 16, 17, 99]) expect(Number(isqrt(BigInt(n)))).toBe(Math.floor(Math.sqrt(n)));
    const big = BigInt('123456789012345678901234567890');
    const r = isqrt(big * big);
    expect(r).toBe(big);
    expect(isqrt(big * big - BigInt(1))).toBe(big - BigInt(1));
  });

  it('Briggs: 54 square roots give log₁₀ to 14 places', () => {
    for (const x of [2, 3, 7, 97]) {
      const steps = briggs(x, 54);
      expect(steps).toHaveLength(55);
      expect(steps[54].estimate).toBeCloseTo(Math.log10(x), 14);
      for (let k = 2; k < 40; k++) expect(Math.abs(steps[k].estimate - Math.log10(x))).toBeLessThanOrEqual(Math.abs(steps[k - 1].estimate - Math.log10(x)) + 1e-15);
    }
  });

  it('multiplies with a table to the table’s accuracy', () => {
    for (const [a, b] of [[3.7, 24.1], [0.00123, 987000], [9999, 9999], [1, 1]]) {
      for (const places of [3, 4, 7]) {
        const t = multiplyByTable(a, b, places);
        expect(Math.abs(t.product / t.exact - 1)).toBeLessThan(6 * 10 ** -(places - 1));
      }
    }
  });
});

describe('slide rule', () => {
  it('reads back what it places, on every scale', () => {
    for (const s of ['A', 'B', 'CI', 'C', 'D'] as ScaleName[]) for (const x of [1, 1.7, 3.14, 9.9]) expect(read(s, place(s, x))).toBeCloseTo(x, 12);
    expect(read('L', place('D', 2))).toBeCloseTo(Math.log10(2), 14);
    expect(read('A', place('D', 3))).toBeCloseTo(9, 12);
    expect(read('CI', place('C', 4))).toBeCloseTo(2.5, 12);
  });

  it('multiplies and divides, stays on the rule, and errs by no more than the stated slip', () => {
    const slip = 0.1;
    const length = 250;
    const worst = readingError(slip / 2, length);
    expect(worst).toBeLessThan(0.0015);
    for (let a = 1; a < 10; a += 0.37) {
      for (let b = 1; b < 10; b += 0.41) {
        const m = settingToMultiply(a, b);
        expect(m.cursor).toBeGreaterThanOrEqual(-1e-12);
        expect(m.cursor).toBeLessThanOrEqual(1 + 1e-12);
        expect(read('D', m.cursor) * 10 ** m.tens).toBeCloseTo(a * b, 9);
        const d = settingToDivide(a, b);
        expect(read('D', d.cursor) * 10 ** d.tens).toBeCloseTo(a / b, 9);
        // Slip each alignment to the nearest mark a person could manage.
        const slide = slipTo(m.slide, slip, length);
        const cursor = slipTo(slide + place('C', b), slip, length) - m.tens + (m.slide < 0 ? 1 : 0);
        const reading = read('D', slipTo(cursor, slip, length)) * 10 ** m.tens;
        expect(Math.abs(reading / (a * b) - 1)).toBeLessThan(worst);
      }
    }
  });

  it('has ordered ticks inside the scale', () => {
    for (const s of ['A', 'C', 'CI', 'D', 'L'] as ScaleName[]) {
      for (const fine of [true, false]) {
        const t = ticksFor(s, fine);
        expect(t.every((k) => k.at >= -1e-12 && k.at <= 1 + 1e-12)).toBe(true);
        expect(new Set(t.map((k) => k.value)).size).toBe(t.length);
        expect(t.filter((k) => k.size === 0).length).toBeGreaterThanOrEqual(10);
      }
    }
  });
});

describe('log scales', () => {
  it('turns ratios into differences and back', () => {
    const [db, ph, mw, oct] = LOG_SCALES;
    expect(ratioBetween(db, 60, 70)).toBeCloseTo(10, 10);
    expect(ratioBetween(ph, 5, 4)).toBeCloseTo(10, 10);
    expect(ratioBetween(mw, 6, 8)).toBeCloseTo(1000, 8);
    expect(ratioBetween(oct, 0, 3)).toBe(8);
    for (const s of LOG_SCALES) expect(differenceFor(s, ratioBetween(s, s.min, s.max))).toBeCloseTo(s.max - s.min, 9);
    expect(hydrogenIons(7)).toBeCloseTo(1e-7, 18);
    expect(combineDecibels([60, 60])).toBeCloseTo(63.0103, 4);
    expect(combineDecibels([60, 30])).toBeCloseTo(60.0043, 3);
  });
});

describe('composition', () => {
  it('chains, and lines commute exactly when they share a fixed point', () => {
    const p = { m: 0.8, c: 0 };
    const q = { m: 1, c: -10 };
    expect(lineThen(q, p)).toEqual({ m: 0.8, c: -8 });
    expect(lineThen(p, q)).toEqual({ m: 0.8, c: -10 });
    const [r, s] = [{ m: 2, c: -3 }, { m: 5, c: -12 }];
    expect(fixedPoint(r)).toBe(3);
    expect(fixedPoint(s)).toBe(3);
    expect(lineThen(r, s)).toEqual(lineThen(s, r));
    expect(fixedPoint(q)).toBeNull();
    expect(compose((x) => x + 1, (x) => 2 * x)(5)).toBe(11);
    expect(ordersAgree((x) => x ** 2, (x) => x ** 3, -2, 2).same).toBe(201);
    expect(ordersAgree(Math.sqrt, (x) => x - 10, 0, 5).compared).toBe(0);
  });

  it('follows orbits to their fate', () => {
    expect(fateOf(Math.cos, 1)).toMatchObject({ kind: 'settles' });
    const c = fateOf(Math.cos, 1);
    if (c.kind === 'settles') expect(c.at).toBeCloseTo(0.7390851332, 9);
    const two = fateOf((x) => 3.2 * x * (1 - x), 0.3);
    if (two.kind !== 'cycles') throw new Error(two.kind);
    expect(two.points).toHaveLength(2);
    expect(fateOf((x) => 2 * x, 1).kind).toBe('escapes');
    expect(fateOf((x) => 3.9 * x * (1 - x), 0.3).kind).toBe('wanders');
    expect(fateOf((x) => (x > 0 ? Math.log(x) : NaN), 2).kind).toBe('stuck');
    const heron = orbit((x) => (x + 2 / x) / 2, 1, 6);
    expect(heron.at(-1)).toBeCloseTo(Math.SQRT2, 15);
    expect(cobweb([1, 2, 3])).toHaveLength(6);
  });
});

describe('inverses', () => {
  it('knows when a function is one-to-one', () => {
    expect(oneToOne((x) => x * x, 0, 5)).toBe('rises');
    expect(oneToOne((x) => x * x, -5, 0)).toBe('falls');
    expect(oneToOne((x) => x * x, -5, 5)).toBeNull();
    expect(oneToOne(() => 2, 0, 1)).toBeNull();
    expect(oneToOne(Math.sqrt, -1, 1)).toBeNull();
    expect(oneToOne((x) => x, 1, 1)).toBeNull();
  });

  it('inverts by halving, as well as the known inverse', () => {
    const cube = inverseOn((x) => x ** 3, -3, 3);
    for (const y of [-27, -5, 0, 0.001, 20, 27]) expect(cube(y)).toBeCloseTo(Math.cbrt(y), 5);
    const ln = inverseOn(Math.exp, -5, 5);
    for (const y of [0.1, 1, 10]) expect(ln(y)).toBeCloseTo(Math.log(y), 12);
    expect(ln(1000)).toBeNaN();
    const steps = halvingSteps((x) => x * x, 2, 1, 2, 20);
    expect(steps[19].mid).toBeCloseTo(Math.SQRT2, 5);
    expect(halvingSteps((x) => -x, -0.3, 0, 1, 20)[19].mid).toBeCloseTo(0.3, 5);
  });

  it('finds every input with a given output', () => {
    expect(preimages((x) => x * x, 4, -5, 5).map((x) => Math.round(x * 1e6) / 1e6)).toEqual([-2, 2]);
    expect(preimages(Math.sin, 0.5, 0, 2 * Math.PI)).toHaveLength(2);
    expect(preimages((x) => 1 / x, 0, -5, 5)).toEqual([]);
    expect(mirror([[1, 2]])).toEqual([[2, 1]]);
  });

  it('undoes chains in reverse order', () => {
    const kinds: OpKind[] = ['add', 'times', 'cube', 'square', 'reciprocal', 'exp2'];
    for (const kind of kinds) expect(undoOp({ kind, by: 3 }, applyOp({ kind, by: 3 }, 1.7))).toBeCloseTo(1.7, 12);
    const ops: Op[] = [{ kind: 'times', by: 3 }, { kind: 'add', by: -2 }, { kind: 'cube', by: 0 }];
    const out = runChain(ops, 4);
    expect(out).toEqual([4, 12, 10, 1000]);
    expect(undoChain(ops, 1000).at(-1)).toBeCloseTo(4, 12);
    expect(undoOp({ kind: 'square', by: 0 }, applyOp({ kind: 'square', by: 0 }, -3))).toBe(3);
    expect(undoOp({ kind: 'times', by: 0 }, 5)).toBeNaN();
  });
});
