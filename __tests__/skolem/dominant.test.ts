import { describe, expect, it } from 'vitest';
import { ZERO, sign } from '@/lib/skolem/bigint';
import { makeRecurrence, terms, zerosOf } from '@/lib/skolem/recurrence';
import { analyseDominant, dominantValue, minimalRecurrence, ratioToDominant, relativeSizes } from '@/lib/skolem/dominant';
import { exampleById } from '@/lib/skolem/data';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};

/** Exact check of a threshold: no zero at or past N, and the sign of D(n), for `extra` terms. */
function checkThreshold(coeffs: number[], init: number[], extra = 300) {
  const r = makeRecurrence(coeffs, init);
  const a = analyseDominant(r);
  expect(a.kind).toBe('single-real');
  const N = a.threshold!;
  expect(N).not.toBeNull();
  const vals = terms(r, N + extra, 20000).values;
  for (let n = N; n < vals.length; n++) {
    expect(vals[n], `${coeffs}/${init} at n = ${n} (N = ${N})`).not.toBe(ZERO);
    expect(sign(vals[n]), `sign at ${n}`).toBe(dominantValue(a, n).sign);
  }
  return { N, zeros: zerosOf(vals) };
}

describe('the shape of the dominant roots', () => {
  it('sorts the presets', () => {
    expect(analyseDominant(rec('fibonacci')).kind).toBe('single-real');
    expect(analyseDominant(rec('tribonacci')).kind).toBe('single-real');
    expect(analyseDominant(rec('berstel')).kind).toBe('conjugate-pair');
    expect(analyseDominant(rec('bavencoffe-4')).kind).toBe('conjugate-pair');
    expect(analyseDominant(rec('alternating')).kind).toBe('crowded');
    expect(analyseDominant(rec('order-five-wall')).kind).toBe('crowded');
    expect(analyseDominant(makeRecurrence([1, 1], [0, 0])).kind).toBe('zero');
    expect(analyseDominant(makeRecurrence([1, 0], [0, 1])).kind).toBe('root-at-zero');
  });

  it('works on the minimal recurrence, so a vanishing dominant coefficient cannot fool it', () => {
    // (x − 2)(x − 1) with u = 1, 1, 1, …: the root 2 has coefficient exactly 0.
    const r = makeRecurrence([3, -2], [1, 1]);
    const m = minimalRecurrence(r)!;
    expect(m.coeffs).toEqual([BigInt(1)]);
    const a = analyseDominant(r);
    expect(a.kind).toBe('single-real');
    expect(a.dominant[0].root.z.re).toBeCloseTo(1, 12);
    expect(a.threshold).toBe(0);
  });
});

describe('thresholds, proved by exact terms', () => {
  it('Fibonacci and Lucas: nonzero from the threshold on', () => {
    const f = checkThreshold([1, 1], [0, 1]);
    expect(f.zeros).toEqual([0]);
    expect(f.N).toBeLessThanOrEqual(2);
    expect(checkThreshold([1, 1], [2, 1]).zeros).toEqual([]);
    expect(checkThreshold([1, 1, 1], [0, 0, 1]).zeros).toEqual([0, 1]);
  });

  it('a sequence with five zeros, the last at 13, has threshold 14', () => {
    const { N, zeros } = checkThreshold([2, -2, 2], [0, 2, 1]);
    expect(zeros).toEqual([0, 7, 9, 12, 13]);
    expect(N).toBe(14);
  });

  it('a ratio near 1 pushes the threshold far past the last zero', () => {
    const { N, zeros } = checkThreshold([-1, 2, 3], [-1, 0, 2], 600);
    expect(zeros).toEqual([1]);
    expect(N).toBeGreaterThan(40);
  });

  it('repeated and negative dominant roots', () => {
    // (x − 2)²(x + 1) = x³ − 3x² + 4: P(n)·2ⁿ with deg P = 1.
    for (const init of [
      [1, 0, 0],
      [0, 1, 0],
      [3, -5, 2],
      [1, 2, 3],
    ])
      checkThreshold([3, 0, -4], init);
    // (x + 3)(x − 1)(x − 2): a negative dominant root, so the sign alternates.
    checkThreshold([0, 7, -6], [1, -2, 5]);
    // A triple root: (x − 2)³.
    checkThreshold([6, -12, 8], [1, 1, 3]);
  });

  it('every small order-3 recurrence with a single real dominant root', () => {
    const R = [-2, -1, 0, 1, 2];
    let checked = 0;
    for (const a1 of R)
      for (const a2 of R)
        for (const a3 of [-2, -1, 1, 2])
          for (const init of [
            [0, 0, 1],
            [1, -1, 0],
            [2, 1, -2],
          ]) {
            const r = makeRecurrence([a1, a2, a3], init);
            const a = analyseDominant(r);
            if (a.kind !== 'single-real' || a.threshold === null) continue;
            checked++;
            const vals = terms(r, a.threshold + 200, 20000).values;
            for (let n = a.threshold; n < vals.length; n++) expect(vals[n], `${[a1, a2, a3]}/${init} at ${n}`).not.toBe(ZERO);
          }
    expect(checked).toBeGreaterThan(100);
  });
});

describe('the other parts shrink relative to the dominant one', () => {
  it('u(n)/D(n) → 1 for Fibonacci, and the rest decays like (ψ/φ)ⁿ', () => {
    const a = analyseDominant(rec('fibonacci'));
    const vals = terms(rec('fibonacci'), 80).values;
    expect(ratioToDominant(a, 70, vals[70])).toBeCloseTo(1, 12);
    const rel = relativeSizes(a, 40)[0];
    expect(rel).toBeCloseTo(40 * Math.log10(0.6180339887 / 1.6180339887), 6);
    // Never NaN, even at n = 0 and very large n.
    expect(Number.isFinite(relativeSizes(a, 0)[0])).toBe(true);
    expect(Number.isFinite(relativeSizes(a, 100000)[0])).toBe(true);
  });
});

describe('the dominant-root examples', () => {
  it('have one real dominant root and exactly the zeros listed', async () => {
    const { DOMINANT_EXAMPLES } = await import('@/lib/skolem/dominant');
    for (const e of DOMINANT_EXAMPLES) {
      const { N, zeros } = checkThreshold([...e.coeffs], [...e.init], 400);
      expect(zeros, e.id).toEqual([...e.zeros]);
      if (zeros.length) expect(N, e.id).toBeGreaterThan(zeros[zeros.length - 1]);
    }
  });
});

describe('helpers for the demos', () => {
  it('R(n)/D(n) matches u(n)/D(n) − 1 from exact terms', async () => {
    const { restOverDominant } = await import('@/lib/skolem/dominant');
    const r = makeRecurrence([2, -2, 2], [0, 2, 1]);
    const a = analyseDominant(r);
    const vals = terms(r, 40).values;
    for (const n of [5, 10, 20, 30]) expect(restOverDominant(a, n)).toBeCloseTo(ratioToDominant(a, n, vals[n]) - 1, 9);
    expect(Number.isFinite(restOverDominant(a, 5000))).toBe(true);
    expect(Number.isNaN(restOverDominant(analyseDominant(rec('berstel')), 3))).toBe(true);
  });

  it('finds every zero below a threshold, and random recurrences are well formed', async () => {
    const { zerosBelow, randomRecurrence } = await import('@/lib/skolem/dominant');
    expect(zerosBelow(makeRecurrence([2, -2, 2], [0, 2, 1]), 14).zeros).toEqual([0, 7, 9, 12, 13]);
    expect(zerosBelow(rec('berstel'), 100).zeros).toEqual([0, 1, 4, 6, 13, 52]);
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 200; i++) {
      const { coeffs, init } = randomRecurrence(rng);
      expect(coeffs.length).toBeGreaterThanOrEqual(2);
      expect(coeffs.length).toBeLessThanOrEqual(4);
      expect(coeffs[coeffs.length - 1]).not.toBe(0);
      expect(init.some((v) => v !== 0)).toBe(true);
      expect([...coeffs, ...init].every((v) => v >= -3 && v <= 3)).toBe(true);
    }
  });
});
