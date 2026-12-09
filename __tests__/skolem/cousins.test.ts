import { describe, expect, it } from 'vitest';
import {
  CONTINUOUS_EXAMPLES,
  compareSamples,
  evalExpPoly,
  evalScaled,
  expPolyFromODE,
  findZeros,
  sampledRecurrence,
} from '@/lib/skolem/continuous';
import {
  MARKOV_CHAINS,
  commonDenominator,
  distributions,
  exactHits,
  formatFrac,
  frac,
  fracToNumber,
  isStochastic,
  markovRecurrence,
  skolemInstance,
  stationary,
} from '@/lib/skolem/markov';
import { nthTerm, terms, zerosOf } from '@/lib/skolem/recurrence';

const ex = (id: string) => {
  const e = CONTINUOUS_EXAMPLES.find((x) => x.id === id)!;
  return expPolyFromODE(e.coeffs, e.init)!;
};

describe('exponential polynomials from linear ODEs', () => {
  const formulas: Record<string, (t: number) => number> = {
    sine: Math.sin,
    damped: (t) => Math.exp(-t) * (Math.cos(2 * t) + 0.5 * Math.sin(2 * t)),
    dominant: (t) => Math.exp(t) - 2 * Math.cos(t),
    touch: (t) => 1 - Math.cos(t),
    'two-frequencies': (t) => 2 - Math.cos(t) - Math.cos(Math.SQRT2 * t),
  };

  it('every preset solves its initial-value problem and matches its formula', () => {
    for (const e of CONTINUOUS_EXAMPLES) {
      const f = expPolyFromODE(e.coeffs, e.init)!;
      for (const t of [0, 0.3, 1, 2.5, 7]) expect(evalExpPoly(f, t), `${e.id} at ${t}`).toBeCloseTo(formulas[e.id](t), 8);
    }
  });

  it('finds the zeros of sin t at multiples of π, including t = 0', () => {
    const z = findZeros(ex('sine'), 20).zeros;
    expect(z).toHaveLength(7);
    z.forEach((t, k) => expect(t).toBeCloseTo(k * Math.PI, 10));
  });

  it('finds the single zero of eᵗ − 2 cos t', () => {
    let t = 0.5;
    for (let i = 0; i < 50; i++) t -= (Math.exp(t) - 2 * Math.cos(t)) / (Math.exp(t) + 2 * Math.sin(t));
    const z = findZeros(ex('dominant'), 40).zeros;
    expect(z).toHaveLength(1);
    expect(z[0]).toBeCloseTo(t, 10);
  });

  it('cannot see the double zeros of 1 − cos t as sign changes, and flags them as touches', () => {
    const r = findZeros(ex('touch'), 30);
    expect(r.zeros).toEqual([0]);
    expect(r.nearTouches.map((x) => x.t)).toHaveLength(4);
    r.nearTouches.forEach((x, k) => {
      expect(x.t).toBeCloseTo(2 * Math.PI * (k + 1), 6);
      expect(x.relative).toBeLessThan(1e-10);
    });
  });

  it('flags the near misses of 2 − cos t − cos √2t, which never vanishes again', () => {
    const r = findZeros(ex('two-frequencies'), 200, { n: 40000 });
    expect(r.zeros).toEqual([0]);
    expect(r.nearTouches.length).toBeGreaterThan(0);
    const best = r.nearTouches.reduce((a, b) => (a.relative < b.relative ? a : b));
    // About t ≈ 2π·29, where √2·29 ≈ 41.01 is close to a whole number.
    expect(best.t).toBeCloseTo(182.18, 1);
    expect(best.value).toBeGreaterThan(0);
  });

  it('records a zero of high multiplicity once', () => {
    const f = expPolyFromODE([0, 0, 0, 0, 0], [0, 0, 0, 0, 1])!; // t⁴/24
    expect(evalExpPoly(f, 2)).toBeCloseTo(16 / 24, 10);
    for (const T of [5, 30, 200]) expect(findZeros(f, T).zeros).toEqual([0]);
  });

  it('handles the zero function, growth and the slider extremes without NaN', () => {
    const z = expPolyFromODE([0, -1], [0, 0])!;
    expect(findZeros(z, 10).identicallyZero).toBe(true);
    const grow = expPolyFromODE([5, -6], [1, 2])!; // e^(2t)
    const r = findZeros(grow, 1e4, { n: 50000 });
    expect(r.samples.every(([t, v]) => Number.isFinite(t) && Number.isFinite(v))).toBe(true);
    expect(r.zeros).toEqual([]);
    for (const T of [1e-9, 0, -5, NaN, Infinity]) {
      const rr = findZeros(ex('sine'), T);
      expect(rr.samples.every(([t, v]) => Number.isFinite(t) && Number.isFinite(v))).toBe(true);
    }
    // A repeated root: (1 + t)e^(−t), from x² + 2x + 1.
    const rep = expPolyFromODE([-2, -1], [1, 0])!;
    expect(evalExpPoly(rep, 2)).toBeCloseTo(3 * Math.exp(-2), 10);
    expect(Number.isFinite(evalScaled(rep, 50).g)).toBe(true);
  });
});

describe('sampling at whole-number times', () => {
  it('sin t sampled at t = n satisfies u(n + 2) = 2 cos 1 · u(n + 1) − u(n)', () => {
    const s = sampledRecurrence(ex('sine'), 1);
    expect(s.coeffs[0]).toBeCloseTo(2 * Math.cos(1), 12);
    expect(s.coeffs[1]).toBeCloseTo(-1, 12);
    s.roots.forEach((r) => expect(r.modulus).toBeCloseTo(1, 12));
  });

  it('the samples satisfy the sampled recurrence', () => {
    for (const id of ['damped', 'dominant', 'two-frequencies']) {
      const f = ex(id);
      const h = 0.7;
      const s = sampledRecurrence(f, h);
      const u = Array.from({ length: 12 }, (_, n) => evalExpPoly(f, n * h));
      const k = s.coeffs.length;
      for (let n = 0; n + k < u.length; n++) {
        const pred = s.coeffs.reduce((acc, b, i) => acc + b * u[n + k - 1 - i], 0);
        expect(pred, id).toBeCloseTo(u[n + k], 6);
      }
    }
  });

  it('coarse samples miss zeros of a fast oscillation', () => {
    // sin(3t): zeros every π/3 ≈ 1.047, sampled every 2.
    const f = expPolyFromODE([0, -9], [0, 3])!;
    const c = compareSamples(f, 20, 2);
    expect(c.zerosOfF.length).toBe(20);
    expect(c.hidden.length).toBeGreaterThan(0);
    expect(c.signChanges.length).toBeLessThan(c.zerosOfF.length);
  });
});

describe('Markov chains, exactly', () => {
  it('every preset is stochastic, with the right stationary distribution', () => {
    for (const c of MARKOV_CHAINS) expect(isStochastic(c.rows), c.id).toBe(true);
    const st = (id: string) => stationary(MARKOV_CHAINS.find((c) => c.id === id)!.rows)!.map(formatFrac);
    expect(st('two-state')).toEqual(['1/3', '2/3']);
    expect(st('lazy-cycle')).toEqual(['1/3', '1/3', '1/3']);
    expect(st('four-state')).toEqual(['10/41', '9/41', '8/41', '14/41']);
  });

  it('computes the probabilities exactly', () => {
    const two = MARKOV_CHAINS.find((c) => c.id === 'two-state')!;
    const P = distributions(two, 0, 8).map((d) => formatFrac(d[0]));
    // P(n) = 1/3 + (2/3)(−1/2)ⁿ
    expect(P).toEqual(['1', '0', '1/2', '1/4', '3/8', '5/16', '11/32', '21/64']);
    for (const c of MARKOV_CHAINS) {
      for (const d of distributions(c, 0, 30)) expect(formatFrac(d.reduce((a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d)))).toBe('1');
    }
  });

  it('dⁿ·P(n) is an integer recurrence of order at most the number of states', () => {
    for (const c of MARKOV_CHAINS) {
      for (let t = 0; t < c.states.length; t++) {
        const mr = markovRecurrence(c, 0, t);
        expect(mr.order).toBeLessThanOrEqual(c.states.length);
        const P = distributions(c, 0, 40).map((d) => d[t]);
        let dn = BigInt(1);
        for (let n = 0; n < 40; n++) {
          expect(nthTerm(mr.scaled, n) * P[n].d, `${c.id} ${t} ${n}`).toBe(P[n].n * dn);
          dn *= mr.d;
        }
      }
    }
    expect(commonDenominator(MARKOV_CHAINS.find((c) => c.id === 'four-state')!.rows)).toBe(BigInt(6));
  });

  it('the Skolem instance vanishes exactly where P(n) hits the value', () => {
    const four = MARKOV_CHAINS.find((c) => c.id === 'four-state')!;
    const P1 = distributions(four, 0, 60).map((d) => d[1]);
    // P(9) = P(10) = 9103/41472: a value hit twice.
    expect(exactHits(P1, P1[9])).toEqual([9, 10]);
    const w = skolemInstance(markovRecurrence(four, 0, 1), P1[9]);
    expect(zerosOf(terms(w, 60).values)).toEqual([9, 10]);
    const P2 = distributions(four, 0, 60).map((d) => d[2]);
    expect(exactHits(P2, frac(1, 6))).toEqual([2, 3]);
    // The strict cycle hits 1 on every third step.
    const cyc = MARKOV_CHAINS.find((c) => c.id === 'cycle')!;
    const w2 = skolemInstance(markovRecurrence(cyc, 0, 0), frac(1));
    expect(zerosOf(terms(w2, 12).values)).toEqual([0, 3, 6, 9]);
    // The two-state chain never sits exactly at its limit 1/3.
    const two = MARKOV_CHAINS.find((c) => c.id === 'two-state')!;
    const w3 = skolemInstance(markovRecurrence(two, 0, 0), frac(1, 3));
    expect(zerosOf(terms(w3, 200).values)).toEqual([]);
  });

  it('converts huge fractions to floats without overflow', () => {
    const big = frac(BigInt(3) ** BigInt(2000), BigInt(2) ** BigInt(3200));
    expect(Number.isFinite(fracToNumber(big))).toBe(true);
    expect(fracToNumber(frac(1, 3))).toBeCloseTo(1 / 3, 15);
  });
});
