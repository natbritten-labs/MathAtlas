import { describe, expect, it } from 'vitest';
import { matMul, matPow, matVec, identity, maxAbs } from '@/lib/linear-algebra/dense';
import { eigenvalues } from '@/lib/linear-algebra/decompositions';
import { fEquals, fFormat, fIsZero, frac, fToNumber } from '@/lib/linear-algebra/fraction';
import { seededRng } from '@/lib/crypto/random';
import {
  GATES,
  applyGate,
  canonicalQubit,
  diffMatrix,
  exactCoordinates,
  exactEval,
  exactInner,
  fourierCoefficients,
  gibbsConstant,
  gibbsOvershoot,
  innerProduct,
  integrationMatrix,
  legendreBasis,
  legendreCoordinates,
  legendrePicture,
  measurementProbabilities,
  nilpotencyIndex,
  normaliseQubit,
  parsevalErrors,
  partialSum,
  phaseGate,
  polyDegree,
  polyEval,
  qubitFromAngle,
  rotationGate,
  sample,
  sampleDrawn,
  simulateMeasurements,
  squaredError,
  targetValue,
  toExactPoly,
  unitarityError,
  wave,
  type Gate,
} from '@/lib/linear-algebra/function-spaces';

const randomPoly = (rng: () => number, n: number) => Array.from({ length: n + 1 }, () => Math.round((rng() * 6 - 3) * 100) / 100);

describe('the differentiation matrix', () => {
  it('is nilpotent: Dⁿ⁺¹ = 0 but Dⁿ ≠ 0, for every n up to 6', () => {
    for (let n = 0; n <= 6; n++) {
      const d = diffMatrix(n);
      expect(maxAbs(matPow(d, n + 1))).toBe(0);
      if (n > 0) expect(maxAbs(matPow(d, n))).toBeGreaterThan(0);
      expect(nilpotencyIndex(d)).toBe(n + 1);
    }
  });

  it('has only the eigenvalue 0', () => {
    for (let n = 1; n <= 5; n++) {
      for (const lambda of eigenvalues(diffMatrix(n))) {
        expect(Math.hypot(lambda.re, lambda.im)).toBeLessThan(1e-6);
      }
    }
  });

  it('agrees with differentiating term by term, on random polynomials', () => {
    const rng = seededRng(14);
    for (let trial = 0; trial < 200; trial++) {
      const n = 1 + Math.floor(rng() * 6);
      const p = randomPoly(rng, n);
      const dp = matVec(diffMatrix(n), p) as number[];
      // the power rule, written out independently
      const expected = p.map((_, k) => (k < n ? (k + 1) * p[k + 1] : 0));
      dp.forEach((v, k) => expect(v).toBeCloseTo(expected[k], 12));
      // and against a centred difference quotient of the graph
      const x = rng() * 2 - 1;
      const h = 1e-5;
      expect(polyEval(dp, x)).toBeCloseTo((polyEval(p, x + h) - polyEval(p, x - h)) / (2 * h), 4);
    }
  });

  it('is undone by integration on one side only: DJ = I, but JD loses constants', () => {
    for (let n = 1; n <= 5; n++) {
      const dBig = diffMatrix(n + 1).slice(0, n + 1); // D from degree ≤ n + 1 down to degree ≤ n
      const dj = matMul(dBig, integrationMatrix(n)) as number[][];
      expect(maxAbs(dj.map((r, i) => r.map((v, j) => v - identity(n + 1)[i][j])))).toBeLessThan(1e-12);
      const jd = matMul(integrationMatrix(n), diffMatrix(n)) as number[][];
      expect(jd[0][0]).toBe(0);
    }
  });

  it('is not nilpotent for an invertible matrix', () => {
    expect(nilpotencyIndex(identity(3))).toBeNull();
  });

  it('degree ignores zero top coefficients', () => {
    expect(polyDegree([1, 2, 0, 0])).toBe(1);
    expect(polyDegree([0, 0])).toBe(-1);
  });
});

describe('Legendre polynomials by exact Gram–Schmidt', () => {
  const P = legendreBasis(4);

  it('are the textbook ones with Pₖ(1) = 1', () => {
    expect(P[0].map(fFormat)).toEqual(['1', '0', '0', '0', '0']);
    expect(P[1].map(fFormat)).toEqual(['0', '1', '0', '0', '0']);
    expect(P[2].map(fFormat)).toEqual(['−1/2', '0', '3/2', '0', '0']);
    expect(P[3].map(fFormat)).toEqual(['0', '−3/2', '0', '5/2', '0']);
    expect(P[4].map(fFormat)).toEqual(['3/8', '0', '−15/4', '0', '35/8']);
  });

  it('are exactly orthogonal, with ⟨Pₖ, Pₖ⟩ = 2/(2k + 1)', () => {
    const B = legendreBasis(6);
    for (let i = 0; i < B.length; i++)
      for (let j = 0; j < B.length; j++) {
        const v = exactInner(B[i], B[j]);
        if (i === j) expect(fEquals(v, frac(2, 2 * i + 1))).toBe(true);
        else expect(fIsZero(v)).toBe(true);
      }
  });

  it('give coordinates that rebuild the polynomial exactly', () => {
    const rng = seededRng(7);
    const { change } = legendrePicture(4);
    for (let trial = 0; trial < 50; trial++) {
      const p = randomPoly(rng, 4);
      const coords = legendreCoordinates(p, P);
      // B × coordinates = monomial coefficients
      const rebuilt = change.map((row) => row.reduce((s, b, k) => s + fToNumber(b) * fToNumber(coords[k]), 0));
      rebuilt.forEach((v, k) => expect(v).toBeCloseTo(p[k], 10));
      const x = rng() * 2 - 1;
      expect(coords.reduce((s, ck, k) => s + fToNumber(ck) * exactEval(P[k], x), 0)).toBeCloseTo(polyEval(p, x), 10);
    }
  });

  it('write D as an integer, strictly upper-triangular matrix: P₃′ = 5P₂ + P₀', () => {
    const { diffInBasis } = legendrePicture(4);
    expect(diffInBasis.map((r) => r.map(fFormat))).toEqual([
      ['0', '1', '0', '1', '0'],
      ['0', '0', '3', '0', '3'],
      ['0', '0', '0', '5', '0'],
      ['0', '0', '0', '0', '7'],
      ['0', '0', '0', '0', '0'],
    ]);
  });

  it('turn decimal coefficients into exact fractions', () => {
    expect(toExactPoly([0.1, -2]).map(fFormat)).toEqual(['1/10', '−2']);
    expect(exactCoordinates(toExactPoly([0, 0, 1]), P).map(fFormat)).toEqual(['1/3', '0', '2/3', '0', '0']);
  });
});

describe('Fourier series as projection', () => {
  const square = sample((x) => targetValue('square', x));

  it('the waves are orthogonal on the grid, with squared lengths π', () => {
    for (let k = 1; k <= 6; k++)
      for (let m = 1; m <= 6; m++) {
        expect(innerProduct(wave('sin', k), wave('cos', m))).toBeCloseTo(0, 10);
        expect(innerProduct(wave('sin', k), wave('sin', m))).toBeCloseTo(k === m ? Math.PI : 0, 10);
        expect(innerProduct(wave('cos', k), wave('cos', m))).toBeCloseTo(k === m ? Math.PI : 0, 10);
      }
    expect(innerProduct(wave('cos', 0), wave('cos', 0))).toBeCloseTo(2 * Math.PI, 10);
  });

  it('the square wave has bₖ = 4/(kπ) for odd k and 0 otherwise', () => {
    const c = fourierCoefficients(square, 50);
    expect(c.a0).toBe(0);
    for (let k = 1; k <= 50; k++) {
      expect(c.a[k]).toBe(0);
      expect(c.b[k]).toBeCloseTo(k % 2 === 1 ? 4 / (k * Math.PI) : 0, 3);
    }
    expect(c.b[1]).toBeCloseTo(4 / Math.PI, 6);
  });

  it('the sawtooth and triangle have their closed forms', () => {
    const saw = fourierCoefficients(sample((x) => targetValue('sawtooth', x)), 20);
    const tri = fourierCoefficients(sample((x) => targetValue('triangle', x)), 20);
    expect(tri.a0).toBeCloseTo(Math.PI / 2, 6);
    for (let k = 1; k <= 20; k++) {
      expect(saw.b[k]).toBeCloseTo((2 * (k % 2 === 1 ? 1 : -1)) / k, 3);
      expect(saw.a[k]).toBeCloseTo(0, 10);
      expect(tri.a[k]).toBeCloseTo(k % 2 === 1 ? -4 / (Math.PI * k * k) : 0, 5);
      expect(tri.b[k]).toBeCloseTo(0, 10);
    }
  });

  it('Parseval: the squared error by integration matches ‖f‖² minus the projections, and shrinks', () => {
    const c = fourierCoefficients(square, 50);
    let previous = Infinity;
    for (const N of [1, 3, 5, 11, 25, 50]) {
      const e = squaredError(square, c, N);
      expect(e.direct).toBeCloseTo(e.parseval, 8);
      expect(e.direct).toBeLessThan(previous);
      expect(parsevalErrors(e.total, c)[N]).toBeCloseTo(e.parseval, 10);
      previous = e.direct;
    }
    // ‖square‖² = 2π, and the full sum of squared coefficients π Σ 16/(k²π²) over odd k tends to it
    expect(squaredError(square, c, 0).total).toBeCloseTo(2 * Math.PI, 2); // two grid points sit on the jumps, at 0
    expect(squaredError(square, c, 50).direct / (2 * Math.PI)).toBeLessThan(0.01);
  });

  it('Parseval holds for a reader-drawn function too', () => {
    const rng = seededRng(3);
    const f = sampleDrawn(Array.from({ length: 64 }, () => rng() * 4 - 2));
    const c = fourierCoefficients(f, 50);
    for (const N of [0, 4, 20, 50]) {
      const e = squaredError(f, c, N);
      expect(e.direct).toBeCloseTo(e.parseval, 8);
    }
  });

  it('the Gibbs overshoot tends to about 8.95% of the jump', () => {
    expect(gibbsConstant()).toBeCloseTo(0.08949, 4);
    const c = fourierCoefficients(square, 50);
    const g = gibbsOvershoot(c, 49, 'square');
    expect(g.overshoot / g.jump).toBeGreaterThan(0.085);
    expect(g.overshoot / g.jump).toBeLessThan(0.095);
    const saw = fourierCoefficients(sample((x) => targetValue('sawtooth', x)), 50);
    const gs = gibbsOvershoot(saw, 50, 'sawtooth');
    expect(gs.overshoot / gs.jump).toBeGreaterThan(0.085);
    expect(gs.overshoot / gs.jump).toBeLessThan(0.095);
  });

  it('partial sums converge to the mid-value at the jump, and drawn functions handle few points', () => {
    const c = fourierCoefficients(square, 50);
    expect(partialSum(c, 50, 0)).toBeCloseTo(0, 10);
    expect(partialSum(c, 50, Math.PI / 2)).toBeCloseTo(1, 1);
    expect(sampleDrawn([]).every((v) => v === 0)).toBe(true);
    expect(sampleDrawn([2]).every((v) => v === 2)).toBe(true);
    const zero = fourierCoefficients(sampleDrawn([0, 0, 0]), 10);
    const e = squaredError(sampleDrawn([0, 0, 0]), zero, 10);
    expect(e.total).toBe(0);
    expect(e.parseval).toBe(0);
  });
});

describe('qubits', () => {
  const gates: Gate[] = [GATES.X, GATES.Z, GATES.H, rotationGate(0.7), rotationGate(-2), phaseGate(1.1)];

  it('the gates are unitary', () => {
    for (const g of gates) expect(unitarityError(g)).toBeLessThan(1e-12);
    const notUnitary: Gate = [
      [{ re: 1, im: 0 }, { re: 1, im: 0 }],
      [{ re: 0, im: 0 }, { re: 1, im: 0 }],
    ];
    expect(unitarityError(notUnitary)).toBeGreaterThan(0.5);
  });

  it('probabilities sum to 1 in every basis, before and after gates', () => {
    const rng = seededRng(11);
    for (let trial = 0; trial < 300; trial++) {
      let q = qubitFromAngle(rng() * 2 * Math.PI, rng() * 2 * Math.PI);
      for (let s = 0; s < 4; s++) q = applyGate(gates[Math.floor(rng() * gates.length)], q);
      const [p0, p1] = measurementProbabilities(q, rng() * Math.PI);
      expect(p0 + p1).toBeCloseTo(1, 12);
      expect(p0).toBeGreaterThanOrEqual(0);
    }
  });

  it('probabilities are squared projections: cos² of the angle between the state and the basis vector', () => {
    const [p0, p1] = measurementProbabilities(qubitFromAngle(Math.PI / 3), Math.PI / 12);
    expect(p0).toBeCloseTo(Math.cos(Math.PI / 4) ** 2, 12);
    expect(p1).toBeCloseTo(Math.sin(Math.PI / 4) ** 2, 12);
    // H turns |0⟩ into an even split; a second H turns it back
    const plus = applyGate(GATES.H, qubitFromAngle(0));
    expect(measurementProbabilities(plus)[0]).toBeCloseTo(0.5, 12);
    expect(measurementProbabilities(applyGate(GATES.H, plus))[0]).toBeCloseTo(1, 12);
    // a relative phase does not change standard-basis probabilities but does change the diagonal ones
    const phased = qubitFromAngle(Math.PI / 4, Math.PI / 2);
    expect(measurementProbabilities(phased)[0]).toBeCloseTo(0.5, 12);
    expect(measurementProbabilities(phased, Math.PI / 4)[0]).toBeCloseTo(0.5, 12);
    expect(measurementProbabilities(qubitFromAngle(Math.PI / 4), Math.PI / 4)[0]).toBeCloseTo(1, 12);
  });

  it('simulated measurement frequencies match the probabilities', () => {
    const rng = seededRng(2026);
    const [zeros, ones] = simulateMeasurements(0.3, 100000, rng);
    expect(zeros + ones).toBe(100000);
    expect(zeros / 100000).toBeCloseTo(0.3, 2);
    expect(simulateMeasurements(1, 50, rng)).toEqual([50, 0]);
    expect(simulateMeasurements(0, 50, rng)).toEqual([0, 50]);
  });

  it('normalising refuses the zero vector, and the canonical form removes the global phase', () => {
    expect(normaliseQubit([{ re: 0, im: 0 }, { re: 0, im: 0 }])).toBeNull();
    const n = normaliseQubit([{ re: 3, im: 0 }, { re: 0, im: 4 }]);
    expect(n?.[0].re).toBeCloseTo(0.6, 12);
    expect(n?.[1].im).toBeCloseTo(0.8, 12);
    const minus = canonicalQubit([{ re: -Math.SQRT1_2, im: 0 }, { re: Math.SQRT1_2, im: 0 }]);
    expect(minus.alpha).toBeCloseTo(Math.SQRT1_2, 12);
    expect(minus.beta.re).toBeCloseTo(-Math.SQRT1_2, 12);
    expect(minus.phase).toBeCloseTo(Math.PI, 12);
    const one = canonicalQubit([{ re: 0, im: 0 }, { re: 0, im: -1 }]);
    expect(one.alpha).toBe(0);
    expect(one.beta.re).toBeCloseTo(1, 12);
    expect(one.phase).toBe(0);
  });
});
