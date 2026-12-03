import { describe, expect, it } from 'vitest';
import {
  type Complex,
  type FormName,
  FORM_IDENTITIES,
  FORM_WEIGHT,
  I,
  IDENTITY,
  RHO,
  S_MATRIX,
  T_MATRIX,
  automorphyFactor,
  cuspOf,
  determinant,
  dimCuspForms,
  dimModularForms,
  divisorIdentity,
  divisors,
  enumerateTiles,
  evaluateForm,
  evaluateFormDirect,
  fromDisc,
  identitySides,
  inFundamentalDomain,
  invariantModulus,
  matInverse,
  matMul,
  mobius,
  monomialBasis,
  moveFlow,
  moveMatrix,
  normaliseSign,
  reduceToFundamentalDomain,
  sigma,
  sigmaConvolution,
  toDisc,
  wordParity,
  wordString,
} from '@/lib/langlands/modular';
import { sigmaTable } from '@/lib/langlands/qseries';

/** A small deterministic generator, so the "random" points are the same every run. */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function samplePoints(count: number, seed: number): Complex[] {
  const rnd = lcg(seed);
  const pts: Complex[] = [];
  for (let i = 0; i < count; i++) {
    const im = i % 3 === 0 ? 0.02 + 0.03 * rnd() : 0.05 + 2 * rnd();
    pts.push({ re: 4 * rnd() - 2, im });
  }
  return pts;
}

const cmul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cabs = (a: Complex) => Math.hypot(a.re, a.im);
const relErr = (a: Complex, b: Complex) => cabs({ re: a.re - b.re, im: a.im - b.im }) / Math.max(cabs(a), cabs(b), 1e-300);

const WEIGHTED: FormName[] = ['E4', 'E6', 'Delta'];
const ALL: FormName[] = ['E4', 'E6', 'Delta', 'j'];

describe('the modular group', () => {
  it('S has order 2 and ST has order 3 as transformations', () => {
    const z = { re: 0.3, im: 0.7 };
    const s2 = mobius(S_MATRIX, mobius(S_MATRIX, z));
    expect(s2.re).toBeCloseTo(z.re, 12);
    expect(s2.im).toBeCloseTo(z.im, 12);
    const st = matMul(S_MATRIX, T_MATRIX);
    const st3 = matMul(st, matMul(st, st));
    expect(Math.abs(st3.a)).toBe(1);
    expect(Math.abs(st3.b)).toBe(0);
    expect(Math.abs(st3.c)).toBe(0);
    expect(mobius(S_MATRIX, I).im).toBeCloseTo(1, 14);
    const fixed = mobius(st, RHO);
    expect(fixed.re).toBeCloseTo(RHO.re, 12);
    expect(fixed.im).toBeCloseTo(RHO.im, 12);
  });

  it('reduces every point into the fundamental domain by a determinant 1 matrix', () => {
    for (const z of samplePoints(400, 7)) {
      const r = reduceToFundamentalDomain(z);
      expect(inFundamentalDomain(r.end)).toBe(true);
      expect(determinant(r.matrix)).toBe(1);
      const image = mobius(r.matrix, z);
      expect(Math.abs(image.re - r.end.re)).toBeLessThan(1e-7);
      expect(Math.abs(image.im - r.end.im) / r.end.im).toBeLessThan(1e-7);
      // the matrix is the product of the moves, last move on the left
      let product = IDENTITY;
      for (const move of r.moves) product = matMul(moveMatrix(move), product);
      const same =
        (product.a === r.matrix.a && product.b === r.matrix.b && product.c === r.matrix.c && product.d === r.matrix.d) ||
        (product.a === -r.matrix.a && product.b === -r.matrix.b && product.c === -r.matrix.c && product.d === -r.matrix.d);
      expect(same).toBe(true);
      expect(r.path.length).toBe(r.moves.length + 1);
      // each hop of the path is its move, and the animation flow ends on it
      for (let i = 0; i < r.moves.length; i++) {
        const end = moveFlow(r.path[i], r.moves[i], 1);
        expect(Math.abs(end.re - r.path[i + 1].re)).toBeLessThan(1e-9 * (1 + Math.abs(end.re)));
        expect(Math.abs(end.im - r.path[i + 1].im)).toBeLessThan(1e-9 * (1 + Math.abs(end.im)));
        expect(moveFlow(r.path[i], r.moves[i], 0.5).im).toBeGreaterThan(0);
      }
    }
  });

  it('leaves points of the fundamental domain alone and writes words as products', () => {
    const r = reduceToFundamentalDomain({ re: 0.2, im: 1.5 });
    expect(r.moves).toEqual([]);
    expect(wordString(r.moves)).toBe('1');
    expect(r.matrix).toEqual(IDENTITY);
    expect(wordString([{ kind: 'T', power: -2 }, { kind: 'S' }, { kind: 'T', power: 3 }, { kind: 'S' }, { kind: 'T', power: 1 }])).toBe(
      'T S T³ S T⁻²',
    );
    // 2.2 + 0.1i: shift by −2, invert, shift by 4, done
    const s = reduceToFundamentalDomain({ re: 2.2, im: 0.1 });
    expect(wordString(s.moves)).toBe('T⁴ S T⁻²');
    expect(() => reduceToFundamentalDomain({ re: 0, im: 0 })).toThrow();
  });

  it('two-colours the tiling by word parity', () => {
    expect(wordParity(IDENTITY)).toBe(0);
    expect(wordParity(S_MATRIX)).toBe(1);
    expect(wordParity(T_MATRIX)).toBe(1);
    expect(wordParity(matMul(S_MATRIX, T_MATRIX))).toBe(0);
    for (const z of samplePoints(100, 3)) {
      const r = reduceToFundamentalDomain(z);
      const letters = r.moves.reduce((acc, m) => acc + (m.kind === 'S' ? 1 : Math.abs(m.power)), 0);
      expect(wordParity(r.matrix)).toBe(letters % 2);
      expect(wordParity(matInverse(r.matrix))).toBe(letters % 2);
    }
  });

  it('enumerates distinct tiles whose neighbours differ in parity', () => {
    // every tile whose cusp has denominator at most 4 and that lies near [−1, 1]
    const accept = (m: { a: number; b: number; c: number; d: number }) =>
      Math.abs(m.c) <= 4 && Math.abs(m.d) <= 4 && Math.abs(m.a) <= 4 && Math.abs(m.b) <= 4;
    const tiles = enumerateTiles(IDENTITY, accept);
    const keys = new Set(tiles.map((t) => `${t.matrix.a},${t.matrix.b},${t.matrix.c},${t.matrix.d}`));
    expect(keys.size).toBe(tiles.length);
    expect(tiles.length).toBeGreaterThan(40);
    for (const t of tiles) {
      expect(determinant(t.matrix)).toBe(1);
      expect(t.parity).toBe(wordParity(t.matrix));
      expect(wordParity(matMul(t.matrix, S_MATRIX))).toBe(1 - t.parity);
      expect(wordParity(matMul(t.matrix, T_MATRIX))).toBe(1 - t.parity);
    }
    // the centre 2i of each tile reduces back to 2i by the inverse matrix
    for (const t of tiles.slice(0, 60)) {
      const centre = mobius(t.matrix, { re: 0, im: 2 });
      const r = reduceToFundamentalDomain(centre);
      expect(r.end.re).toBeCloseTo(0, 8);
      expect(r.end.im).toBeCloseTo(2, 8);
      expect(r.matrix).toEqual(normaliseSign(matInverse(t.matrix)));
    }
    expect(enumerateTiles(IDENTITY, () => true, 50).length).toBe(50);
    expect(cuspOf(IDENTITY)).toBe(Infinity);
    expect(cuspOf({ a: 1, b: 0, c: 2, d: 1 })).toBe(0.5);
  });

  it('maps the half-plane to the disc and back', () => {
    expect(cabs(toDisc(I))).toBeLessThan(1e-15);
    for (const z of samplePoints(50, 11)) {
      const w = toDisc(z);
      expect(cabs(w)).toBeLessThan(1);
      const back = fromDisc(w);
      expect(back.re).toBeCloseTo(z.re, 8);
      expect(back.im).toBeCloseTo(z.im, 8);
    }
  });
});

describe('E₄, E₆, Δ and j at a point', () => {
  it('f(z + 1) = f(z) and f(−1/z) = z^k f(z), down to imaginary part 0.02', () => {
    for (const z of samplePoints(150, 21)) {
      for (const name of ALL) {
        const k = FORM_WEIGHT[name];
        const f = evaluateForm(name, z);
        expect(relErr(evaluateForm(name, { re: z.re + 1, im: z.im }), f)).toBeLessThan(1e-9);
        const inverted = evaluateForm(name, mobius(S_MATRIX, z));
        const expected = cmul(automorphyFactor(S_MATRIX, z, k), f);
        expect(relErr(inverted, expected)).toBeLessThan(1e-8);
      }
    }
  });

  it('transforms by (cz + d)^k under a general matrix', () => {
    const g = { a: 7, b: 5, c: 4, d: 3 };
    for (const z of samplePoints(40, 5)) {
      for (const name of ALL) {
        const lhs = evaluateForm(name, mobius(g, z));
        const rhs = cmul(automorphyFactor(g, z, FORM_WEIGHT[name]), evaluateForm(name, z));
        expect(relErr(lhs, rhs)).toBeLessThan(1e-7);
      }
    }
  });

  it('agrees with summing the q-series directly, with no use of the symmetry', () => {
    const rnd = lcg(99);
    for (let i = 0; i < 40; i++) {
      const z = { re: 2 * rnd() - 1, im: i % 2 === 0 ? 0.02 + 0.05 * rnd() : 0.1 + rnd() };
      for (const name of WEIGHTED) {
        expect(relErr(evaluateForm(name, z), evaluateFormDirect(name, z))).toBeLessThan(1e-6);
      }
      const jr = evaluateForm('j', z);
      const jd = evaluateFormDirect('j', z);
      expect(cabs({ re: jr.re - jd.re, im: jr.im - jd.im })).toBeLessThan(1e-5 * (1 + cabs(jr)));
    }
  });

  it('has the zeros and special values it should', () => {
    expect(cabs(evaluateForm('E6', I))).toBeLessThan(1e-12);
    expect(cabs(evaluateForm('E4', RHO))).toBeLessThan(1e-12);
    expect(cabs(evaluateForm('j', RHO))).toBeLessThan(1e-12);
    const ji = evaluateForm('j', I);
    expect(ji.re).toBeCloseTo(1728, 8);
    expect(Math.abs(ji.im)).toBeLessThan(1e-8);
    // images of the zeros are zeros
    const g = { a: 2, b: 1, c: 5, d: 3 };
    expect(cabs(evaluateForm('E6', mobius(g, I)))).toBeLessThan(1e-7);
    expect(cabs(evaluateForm('E4', mobius(g, RHO)))).toBeLessThan(1e-7);
    // E₄(i) = 3 Γ(1/4)⁸ / (2π)⁶
    expect(evaluateForm('E4', I).re).toBeCloseTo(1.4557628922687093, 12);
  });

  it('reproduces j((1 + √−163)/2) = −640320³', () => {
    const z = { re: 0.5, im: Math.sqrt(163) / 2 };
    const j = evaluateForm('j', z);
    const exact = -(640320 ** 3);
    expect(Math.abs(j.re - exact) / Math.abs(exact)).toBeLessThan(1e-12);
    expect(Math.abs(j.im) / Math.abs(exact)).toBeLessThan(1e-12);
    // and the smaller class number one values
    const j7 = evaluateForm('j', { re: 0.5, im: Math.sqrt(7) / 2 });
    expect(j7.re / -3375).toBeCloseTo(1, 11);
    const j2 = evaluateForm('j', { re: 0, im: Math.SQRT2 });
    expect(j2.re / 8000).toBeCloseTo(1, 11);
  });

  it('Δ never vanishes, and |f| (Im z)^(k/2) is constant on orbits', () => {
    const g = { a: 3, b: 2, c: 4, d: 3 };
    for (const z of samplePoints(120, 42)) {
      const d = evaluateForm('Delta', z);
      expect(cabs(d)).toBeGreaterThan(0);
      expect(Number.isFinite(d.re) && Number.isFinite(d.im)).toBe(true);
      for (const name of ALL) {
        const here = invariantModulus(name, z);
        const there = invariantModulus(name, mobius(g, z));
        expect(Math.abs(here - there)).toBeLessThan(1e-7 * (1 + here));
      }
    }
    // Δ is a cusp form: the invariant size is bounded, and largest value is small
    expect(invariantModulus('Delta', { re: 0.3, im: 0.001 })).toBeLessThan(0.01);
    expect(Number.isNaN(evaluateForm('E4', { re: 0, im: -1 }).re)).toBe(true);
  });
});

describe('dimensions of spaces of level 1 forms', () => {
  it('dim M_k counts the monomials E₄^a E₆^b of weight k, for k = 0 … 60', () => {
    for (let k = 0; k <= 60; k++) {
      let count = 0;
      for (let a = 0; 4 * a <= k; a++) for (let b = 0; 4 * a + 6 * b <= k; b++) if (4 * a + 6 * b === k) count++;
      expect(dimModularForms(k)).toBe(count);
      expect(monomialBasis(k).length).toBe(count);
      for (const { a, b } of monomialBasis(k)) expect(4 * a + 6 * b).toBe(k);
    }
    expect([0, 2, 4, 6, 8, 10, 12, 14].map(dimModularForms)).toEqual([1, 0, 1, 1, 1, 1, 2, 1]);
    expect(dimModularForms(-4)).toBe(0);
  });

  it('cusp forms: S_k = Δ · M_(k−12)', () => {
    expect([0, 4, 10, 12, 14, 16, 24, 36].map(dimCuspForms)).toEqual([0, 0, 0, 1, 0, 1, 2, 3]);
    for (let k = 4; k <= 60; k += 2) expect(dimCuspForms(k)).toBe(dimModularForms(k) - 1);
  });
});

describe('identities forced by one-dimensional spaces', () => {
  it('the four identities hold for the first 300 coefficients', () => {
    for (const { id } of FORM_IDENTITIES) {
      const { left, right } = identitySides(id, 300);
      expect(left.length).toBe(301);
      expect(right.length).toBe(301);
      for (let n = 0; n <= 300; n++) expect(left[n]).toBe(right[n]);
    }
    const w12 = identitySides('w12', 3);
    expect(w12.left.map(String)).toEqual(['0', '1728', '-41472', '435456']);
  });

  it('σ₇(n) = σ₃(n) + 120 Σ σ₃(m) σ₃(n − m) for n ≤ 300', () => {
    for (let n = 1; n <= 300; n++) {
      const { left, right } = divisorIdentity(8, n);
      expect(left).toBe(right);
    }
    const six = divisorIdentity(8, 6);
    expect(String(six.left)).toBe('282252');
    expect(String(six.convolution)).toBe('2350');
  });

  it('11 σ₉(n) = 21 σ₅(n) − 10 σ₃(n) + 5040 Σ σ₃(m) σ₅(n − m) for n ≤ 300', () => {
    for (let n = 1; n <= 300; n++) {
      const { left, right } = divisorIdentity(10, n);
      expect(left).toBe(right);
    }
  });

  it('divisors and divisor sums agree with the sieve', () => {
    expect(divisors(12)).toEqual([1, 2, 3, 4, 6, 12]);
    expect(divisors(49)).toEqual([1, 7, 49]);
    expect(divisors(1)).toEqual([1]);
    const table = sigmaTable(5, 120);
    for (let n = 1; n <= 120; n++) expect(sigma(5, n)).toBe(table[n]);
    expect(sigmaConvolution(3, 3, 1)).toBe(BigInt(0));
    expect(String(sigmaConvolution(3, 3, 2))).toBe('1');
  });
});
