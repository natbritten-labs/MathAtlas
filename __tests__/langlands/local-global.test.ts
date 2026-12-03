import { describe, expect, it } from 'vitest';
import { gcd, isPrime, primesUpTo } from '@/lib/langlands/arith';
import { CURVES, getCurve, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { ramanujanTau } from '@/lib/langlands/qseries';
import {
  CURVE_IDS,
  DEGREE_TWO_IDS,
  PADIC_SEQUENCES,
  addRational,
  agreementCount,
  archimedeanFactor,
  characterParity,
  chi5Exponent,
  coefficientFromAngle,
  countPrimitiveSolutions,
  curveCoefficients,
  differenceTable,
  digitsInBase,
  everywhereLocallySoluble,
  findConicSolution,
  firstDifference,
  hasEtaQuotient,
  hilbertSymbol,
  hilbertSymbols,
  localPolynomial,
  logAbs,
  mulRational,
  obstructionCensus,
  obstructionCount,
  obstructionModulus,
  onConic,
  padicAbs,
  primeExponents,
  productOfAbsoluteValues,
  rational,
  rationalPoints,
  realAbs,
  relevantPlaces,
  residueGrid,
  satakeAngle,
  satakeObject,
  secondPoint,
  selmerCount,
  selmerForm,
  sequenceTerm,
  solutionLadder,
  subRational,
  valuation,
  type Place,
} from '@/lib/langlands/local-global';

/** A small deterministic generator, so "random" tests are repeatable. */
function lcg(seed: number) {
  let state = seed;
  return (n: number) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state % n;
  };
}

function isSquarefree(n: number): boolean {
  const m = Math.abs(n);
  for (let d = 2; d * d <= m; d++) if (m % (d * d) === 0) return false;
  return true;
}

describe('absolute values of rational numbers', () => {
  it('reduces fractions and keeps the denominator positive', () => {
    expect(rational(6, -4)).toEqual({ num: -3, den: 2 });
    expect(rational(0, 5)).toEqual({ num: 0, den: 1 });
    expect(addRational(rational(1, 2), rational(1, 3))).toEqual({ num: 5, den: 6 });
    expect(subRational(rational(1, 2), rational(1, 2))).toEqual({ num: 0, den: 1 });
    expect(mulRational(rational(2, 3), rational(9, 4))).toEqual({ num: 3, den: 2 });
  });

  it('computes valuations and p-adic sizes of the presets', () => {
    const x = rational(360);
    expect(primeExponents(x)).toEqual([[2, 3], [3, 2], [5, 1]]);
    expect(padicAbs(x, 2)).toEqual({ num: 1, den: 8 });
    expect(padicAbs(x, 7)).toEqual({ num: 1, den: 1 });
    expect(valuation(rational(1, 1024), 2)).toBe(-10);
    expect(padicAbs(rational(1, 1024), 2)).toEqual({ num: 1024, den: 1 });
    expect(primeExponents(rational(75, 98))).toEqual([[2, -1], [3, 1], [5, 2], [7, -2]]);
    expect(primeExponents(rational(1001, 1024))).toEqual([[2, -10], [7, 1], [11, 1], [13, 1]]);
    expect(realAbs(rational(-75, 98))).toEqual({ num: 75, den: 98 });
  });

  it('satisfies the product formula exactly for random rationals', () => {
    const next = lcg(7);
    for (let i = 0; i < 400; i++) {
      const x = rational((next(2) ? 1 : -1) * (1 + next(200000)), 1 + next(200000));
      expect(productOfAbsoluteValues(x)).toEqual({ num: 1, den: 1 });
      // In log form with integer exponents: num/den = ± ∏ p^v(p).
      let num = 1;
      let den = 1;
      for (const [p, e] of primeExponents(x)) {
        if (e > 0) num *= p ** e;
        else den *= p ** -e;
      }
      expect(num).toBe(Math.abs(x.num));
      expect(den).toBe(x.den);
      const total = logAbs(x, 'inf') + primeExponents(x).reduce((s, [p]) => s + logAbs(x, p), 0);
      expect(Math.abs(total)).toBeLessThan(1e-9);
    }
  });

  it('obeys the strong triangle inequality', () => {
    const next = lcg(11);
    for (let i = 0; i < 300; i++) {
      const x = rational(1 + next(5000), 1 + next(500));
      const y = rational(1 + next(5000), 1 + next(500));
      const sum = addRational(x, y);
      for (const p of [2, 3, 5, 7]) {
        expect(valuation(sum, p)).toBeGreaterThanOrEqual(Math.min(valuation(x, p), valuation(y, p)));
        expect(valuation(mulRational(x, y), p)).toBe(valuation(x, p) + valuation(y, p));
      }
    }
  });

  it('has sequences that grow on the number line and converge p-adically', () => {
    for (const seq of PADIC_SEQUENCES) {
      let previous = sequenceTerm(seq, 1);
      for (let n = 2; n <= seq.maxN; n++) {
        const term = sequenceTerm(seq, n);
        expect(Number.isSafeInteger(term.value)).toBe(true);
        // The p-adic distance to the limit is exactly p^(−n).
        expect(term.closeness).toBe(n);
        expect(term.logReal).toBeGreaterThan(previous.logReal);
        expect(term.logPadic).toBeLessThan(previous.logPadic);
        // The last n digits in base p are all 1s, as are those of the limit (−1 in base 2, −1/4 in base 5).
        expect(term.digits.slice(0, n).every((d) => d === 1)).toBe(true);
        previous = term;
      }
    }
    expect(sequenceTerm(PADIC_SEQUENCES[0], 5).value).toBe(31);
    expect(sequenceTerm(PADIC_SEQUENCES[1], 3).value).toBe(31);
    expect(digitsInBase(31, 5)).toEqual([1, 1, 1]);
    expect(digitsInBase(0, 2)).toEqual([0]);
  });
});

describe('Hilbert symbols', () => {
  const places = (a: number, b: number, c = 1): Place[] => relevantPlaces(a * c, b);

  it('reproduces known values', () => {
    expect(hilbertSymbol(-1, -1, 'inf')).toBe(-1);
    expect(hilbertSymbol(-1, -1, 2)).toBe(-1);
    expect(hilbertSymbol(-1, -1, 3)).toBe(1);
    // x² + y² = 3z² has no solution: obstructed at 2 and at 3.
    expect(hilbertSymbols(-1, 3)).toEqual([
      { place: 'inf', symbol: 1 },
      { place: 2, symbol: -1 },
      { place: 3, symbol: -1 },
    ]);
    expect(hilbertSymbol(2, 7, 2)).toBe(1);
    expect(hilbertSymbol(2, 3, 2)).toBe(-1);
    expect(hilbertSymbol(2, 3, 3)).toBe(-1);
    expect(hilbertSymbol(3, 7, 3)).toBe(1);
    expect(hilbertSymbol(3, 7, 7)).toBe(-1);
    expect(hilbertSymbol(3, 7, 2)).toBe(-1);
  });

  it('multiplies to 1 over all places for all non-zero |a|, |b| ≤ 40', () => {
    for (let a = -40; a <= 40; a++) {
      for (let b = -40; b <= 40; b++) {
        if (a === 0 || b === 0) continue;
        expect(obstructionCount(a, b) % 2).toBe(0);
        // Places outside the relevant set carry +1.
        for (const p of [3, 5, 7, 41, 43]) {
          if (a % p !== 0 && b % p !== 0) expect(hilbertSymbol(a, b, p)).toBe(1);
        }
      }
    }
  });

  it('is symmetric, bilinear, and trivial on (a, −a) and (a, 1 − a)', () => {
    for (let a = -15; a <= 15; a++) {
      if (a === 0) continue;
      for (const v of ['inf', 2, 3, 5, 7, 11, 13] as Place[]) {
        expect(hilbertSymbol(a, -a, v)).toBe(1);
        if (a !== 1) expect(hilbertSymbol(a, 1 - a, v)).toBe(1);
      }
      for (let b = -15; b <= 15; b++) {
        if (b === 0) continue;
        for (const v of places(a, b)) expect(hilbertSymbol(a, b, v)).toBe(hilbertSymbol(b, a, v));
        for (let c = -6; c <= 6; c++) {
          if (c === 0) continue;
          for (const v of places(a, b, c)) {
            expect(hilbertSymbol(a, b * c, v)).toBe(hilbertSymbol(a, b, v) * hilbertSymbol(a, c, v));
          }
        }
      }
    }
  });

  it('agrees with counting primitive solutions modulo powers of p', () => {
    for (let a = -12; a <= 12; a++) {
      for (let b = -12; b <= 12; b++) {
        if (a === 0 || b === 0) continue;
        for (const place of relevantPlaces(a, b)) {
          if (place === 'inf') continue;
          const ladder = solutionLadder(a, b, place, 12, 260);
          const blocked = ladder[ladder.length - 1].count === 0;
          expect(blocked).toBe(hilbertSymbol(a, b, place) === -1);
        }
      }
    }
  });

  it('finds the obstruction modulus for every red lamp the sliders can reach', () => {
    let reds = 0;
    for (let a = -30; a <= 30; a++) {
      for (let b = a; b <= 30; b++) {
        if (a === 0 || b === 0) continue;
        for (const { place, symbol } of hilbertSymbols(a, b)) {
          if (place === 'inf' || symbol === 1) continue;
          reds++;
          expect(obstructionModulus(a, b, place)).not.toBeNull();
        }
      }
    }
    expect(reds).toBeGreaterThan(500);
    // x² + y² = 3z²: soluble modulo 3, not modulo 9; soluble modulo 2, not modulo 4.
    expect(solutionLadder(-1, 3, 3).map((r) => r.count)).toEqual([2, 0]);
    expect(obstructionModulus(-1, 3, 2)).toBe(4);
    expect(obstructionModulus(-1, -1, 2)).toBe(4);
    expect(obstructionModulus(2, 7, 2)).toBeNull();
  });

  it('builds a residue grid consistent with the count', () => {
    for (const [a, b, p, m] of [[-1, 3, 3, 9], [-1, 3, 3, 3], [2, 3, 2, 8], [5, 11, 5, 25], [2, 7, 7, 7], [3, 7, 2, 8]]) {
      const grid = residueGrid(a, b, p, m);
      expect(grid.length).toBe(m * m);
      const primitive = grid.reduce((s, v) => s + (v === 2 ? 1 : 0), 0);
      expect(primitive > 0).toBe(countPrimitiveSolutions(a, b, p, m) > 0);
      // Brute force, cell by cell.
      for (let x = 0; x < m; x++) {
        for (let y = 0; y < m; y++) {
          let best = 0;
          for (let z = 0; z < m; z++) {
            if ((((a * x * x + b * y * y - z * z) % m) + m) % m !== 0) continue;
            best = Math.max(best, x % p === 0 && y % p === 0 && z % p === 0 ? 1 : 2);
          }
          expect(grid[x + m * y]).toBe(best);
        }
      }
    }
    expect(Array.from(residueGrid(-1, 3, 3, 9)).includes(2)).toBe(false);
  });

  it('counts no pair with an odd number of obstructions', () => {
    const census = obstructionCensus(30);
    expect(census.reduce((s, v) => s + v, 0)).toBe(3600);
    census.forEach((count, n) => {
      if (n % 2 === 1) expect(count).toBe(0);
    });
    expect(census[0]).toBeGreaterThan(0);
    expect(census[2]).toBeGreaterThan(0);
  });
});

describe('conics: local to global', () => {
  it('finds a rational point exactly when every Hilbert symbol is +1 (squarefree |a|, |b| ≤ 20)', () => {
    for (let a = -20; a <= 20; a++) {
      for (let b = -20; b <= 20; b++) {
        if (a === 0 || b === 0 || !isSquarefree(a) || !isSquarefree(b)) continue;
        // Holzer: when gcd(a, b) = 1 a solution exists with |x| ≤ √|b| and |y| ≤ √|a|;
        // the box of side 60 is far larger, and covers the pairs with a common factor too.
        const found = findConicSolution(a, b, 60);
        expect(found !== null).toBe(everywhereLocallySoluble(a, b));
        if (found) {
          expect(onConic(a, b, found)).toBe(true);
          expect(found.some((v) => v !== 0)).toBe(true);
          if (gcd(a, b) === 1) {
            // The search walks outwards, so its first hit is no further out than Holzer's solution.
            expect(Math.max(found[0], found[1]) ** 2).toBeLessThanOrEqual(Math.max(Math.abs(a), Math.abs(b)));
          }
        }
      }
    }
  });

  it('finds an affine solution for every soluble pair the sliders can reach, and none otherwise', () => {
    for (let a = -30; a <= 30; a++) {
      for (let b = -30; b <= 30; b++) {
        if (a === 0 || b === 0) continue;
        const found = findConicSolution(a, b);
        if (everywhereLocallySoluble(a, b)) {
          expect(found).not.toBeNull();
          expect(onConic(a, b, found!)).toBe(true);
          expect(found![2]).toBeGreaterThan(0);
        } else {
          expect(found).toBeNull();
        }
      }
    }
  });

  it('generates further rational points from lines through the first', () => {
    for (const [a, b] of [[2, 7], [5, 11], [1, 1], [-1, 2], [3, -2], [6, 10]]) {
      const base = findConicSolution(a, b)!;
      expect(base).not.toBeNull();
      const points = rationalPoints(a, b, base, 5);
      expect(points.length).toBeGreaterThan(10);
      const keys = new Set(points.map((q) => q.join(',')));
      expect(keys.size).toBe(points.length);
      for (const q of points) {
        expect(onConic(a, b, q)).toBe(true);
        expect(q[2]).toBeGreaterThan(0);
        expect(gcd(gcd(q[0], q[1]), q[2])).toBe(1);
      }
    }
    // The unit circle from (1, 0): slope 2 gives the 3-4-5 triangle.
    expect(secondPoint(1, 1, [1, 0, 1], 1, 2)).toEqual([3, -4, 5]);
  });
});

describe("Selmer's cubic", () => {
  it('has a non-trivial solution modulo every prime below 500', () => {
    for (const p of primesUpTo(499)) {
      const count = selmerCount(p);
      expect(count.affine).toBeGreaterThan(0);
      const [x, y, z] = count.witness;
      expect(x !== 0 || y !== 0 || z !== 0).toBe(true);
      expect(selmerForm(x, y, z) % p).toBe(0);
      expect(Number.isInteger(count.points)).toBe(true);
      expect(count.bad).toBe(p <= 5);
      if (!count.bad) {
        // A smooth cubic curve: the Hasse bound.
        expect(Math.abs(count.points - (p + 1))).toBeLessThanOrEqual(2 * Math.sqrt(p));
        // Cubing is a bijection modulo p when p ≡ 2 (mod 3), and the curve is then a line's worth of points.
        if (p % 3 === 2) expect(count.points).toBe(p + 1);
      }
    }
  });

  it('agrees with brute force for small primes', () => {
    for (const p of [2, 3, 5, 7, 11, 13, 19]) {
      let brute = 0;
      for (let x = 0; x < p; x++)
        for (let y = 0; y < p; y++)
          for (let z = 0; z < p; z++) if ((x || y || z) && selmerForm(x, y, z) % p === 0) brute++;
      expect(selmerCount(p).affine).toBe(brute);
    }
  });

  it('has no small integer solution', () => {
    for (let x = -30; x <= 30; x++)
      for (let y = -30; y <= 30; y++)
        for (let z = 0; z <= 30; z++) if (x || y || z) expect(selmerForm(x, y, z)).not.toBe(0);
  });
});

describe('Satake parameters', () => {
  const MAX = 199;

  it('gives the characters roots of unity', () => {
    const zeta = satakeObject('zeta', MAX);
    expect(zeta.degree).toBe(1);
    expect(zeta.data.every((d) => !d.bad && d.eigenvalues[0].re === 1 && d.eigenvalues[0].im === 0)).toBe(true);
    const chi4 = satakeObject('chi4', MAX);
    for (const d of chi4.data) {
      if (d.p === 2) expect(d.bad && d.eigenvalues.length === 0).toBe(true);
      else expect(d.eigenvalues[0]).toEqual({ re: d.p % 4 === 1 ? 1 : -1, im: 0 });
    }
    const chi5 = satakeObject('chi5', MAX);
    for (const d of chi5.data) {
      if (d.p === 5) {
        expect(d.bad).toBe(true);
        continue;
      }
      // χ is a homomorphism of order 4 with χ(2) = i: check χ(p) = i^(log₂ p).
      let e = 0;
      let power = 1;
      while (power !== d.p % 5) {
        power = (power * 2) % 5;
        e++;
      }
      expect(chi5Exponent(d.p)).toBe(e);
      const z = d.eigenvalues[0];
      expect([z.re, z.im]).toEqual([[1, 0], [0, 1], [-1, 0], [0, -1]][e]);
    }
    for (let m = 1; m < 5; m++) {
      for (let n = 1; n < 5; n++) {
        expect(chi5Exponent(m * n)).toBe((chi5Exponent(m)! + chi5Exponent(n)!) % 4);
      }
    }
    expect(characterParity('zeta')).toBe(1);
    expect(characterParity('chi4')).toBe(-1);
    expect(characterParity('chi5')).toBe(-1);
  });

  it('reproduces a_p from the angle for every curve', () => {
    for (const id of CURVE_IDS) {
      const E = getCurve(id);
      const object = satakeObject(id, MAX);
      expect(object.source).toBe('arithmetic');
      for (const d of object.data) {
        const ap = traceOfFrobenius(E.curve, d.p);
        expect(Number(d.coefficient)).toBe(ap);
        if (E.conductor % d.p === 0) {
          expect(d.bad).toBe(true);
          expect(d.eigenvalues.length).toBe(Math.abs(ap));
          expect(d.eigenvalues.length).toBeLessThan(2);
          if (ap !== 0) expect(d.eigenvalues[0].re).toBeCloseTo(ap / Math.sqrt(d.p), 12);
        } else {
          expect(d.bad).toBe(false);
          expect(coefficientFromAngle(d.theta!, d.p)).toBeCloseTo(ap, 9);
          const [alpha, beta] = d.eigenvalues;
          expect(Math.hypot(alpha.re, alpha.im)).toBeCloseTo(1, 12);
          expect((alpha.re + beta.re) * Math.sqrt(d.p)).toBeCloseTo(ap, 9);
          expect(alpha.im + beta.im).toBeCloseTo(0, 12);
          const poly = localPolynomial(d);
          expect(poly.length).toBe(3);
          expect(poly[1].re).toBeCloseTo(-ap / Math.sqrt(d.p), 12);
          expect(poly[2].re).toBeCloseTo(1, 12);
        }
      }
    }
  });

  it('gets the same classes from the eta quotient as from counting points (modularity)', () => {
    let checked = 0;
    for (const id of CURVE_IDS) {
      if (!hasEtaQuotient(id)) continue;
      const counted = satakeObject(id, MAX, 'arithmetic');
      const form = satakeObject(id, MAX, 'automorphic');
      expect(form.source).toBe('automorphic');
      expect(firstDifference(counted, form)).toBeNull();
      expect(agreementCount(counted, form)).toBe(counted.primes.length);
      const a = curveCoefficients(id, MAX, 'arithmetic');
      const b = curveCoefficients(id, MAX, 'automorphic');
      for (let n = 1; n <= MAX; n++) expect(b[n] + 0).toBe(a[n] + 0);
      checked++;
    }
    expect(checked).toBe(8);
    expect(hasEtaQuotient('37a')).toBe(false);
    expect(hasEtaQuotient('delta')).toBe(false);
  });

  it('reproduces τ(p) for Δ and respects the Ramanujan bound', () => {
    const delta = satakeObject('delta', MAX);
    expect(delta.weight).toBe(12);
    const tau = ramanujanTau(MAX);
    for (const d of delta.data) {
      expect(d.bad).toBe(false);
      expect(d.coefficient).toBe(tau[d.p]);
      const back = coefficientFromAngle(d.theta!, d.p, 12);
      expect(Math.abs(back - Number(tau[d.p]))).toBeLessThan(1e-6 * Math.max(1, Math.abs(Number(tau[d.p]))));
    }
    expect(Number(delta.data[0].coefficient)).toBe(-24);
    expect(satakeAngle(-24, 2, 12)).toBeCloseTo(Math.acos(-24 / (2 * 2 ** 5.5)), 12);
    expect(() => satakeAngle(5, 2)).toThrow();
  });

  it('squares the eigenvalues for the symmetric square', () => {
    const base = satakeObject('11a', MAX);
    const sym = satakeObject('sym2-11a', MAX);
    expect(sym.degree).toBe(3);
    sym.data.forEach((d, i) => {
      const a = Number(base.data[i].coefficient);
      expect(Number(d.coefficient)).toBe(a * a);
      if (d.p === 11) {
        expect(d.bad).toBe(true);
        expect(d.eigenvalues).toEqual([{ re: 1 / 11, im: 0 }]);
        return;
      }
      expect(d.eigenvalues.length).toBe(3);
      // Trace of the symmetric square: a²/p − 1.
      const trace = d.eigenvalues.reduce((s, z) => s + z.re, 0);
      expect(trace).toBeCloseTo((a * a) / d.p - 1, 9);
      expect(d.eigenvalues.reduce((s, z) => s + z.im, 0)).toBeCloseTo(0, 12);
      // det(1 − A T) = (1 − T)(1 − (a²/p − 2)T + T²).
      const poly = localPolynomial(d);
      const c = (a * a) / d.p - 2;
      expect(poly.map((z) => z.re)).toEqual([1, -(c + 1), c + 1, -1].map((v) => expect.closeTo(v, 9)));
      expect(poly.every((z) => Math.abs(z.im) < 1e-12)).toBe(true);
    });
    expect(firstDifference(sym, satakeObject('sym2-37a', MAX))).not.toBeNull();
  });

  it('tells every pair of catalogue objects apart at a prime below 50', () => {
    const objects = DEGREE_TWO_IDS.map((id) => satakeObject(id, MAX));
    expect(objects.length).toBe(CURVES.length + 1);
    const table = differenceTable(objects);
    for (let i = 0; i < objects.length; i++) {
      expect(table[i][i]).toBeNull();
      for (let j = 0; j < objects.length; j++) {
        if (i === j) continue;
        const p = table[i][j]!;
        expect(p).not.toBeNull();
        expect(isPrime(p)).toBe(true);
        expect(p).toBeLessThan(50);
        expect(table[j][i]).toBe(p);
        // It really is the first: the keys agree before p and differ at p.
        const k = objects[i].primes.indexOf(p);
        for (let m = 0; m < k; m++) expect(objects[i].data[m].key).toBe(objects[j].data[m].key);
        expect(objects[i].data[k].key).not.toBe(objects[j].data[k].key);
      }
    }
    const [e11, e14, e15] = ['11a', '14a', '15a'].map((id) => objects[DEGREE_TWO_IDS.indexOf(id)]);
    expect(firstDifference(e11, e14)).toBe(2);
    // 14a is ramified at 2 and 15a is not.
    expect(firstDifference(e14, e15)).toBe(2);
    expect(firstDifference(e11, e15)).toBe(2);
  });

  it('still tells objects apart after blanking tiles', () => {
    const objects = DEGREE_TWO_IDS.map((id) => satakeObject(id, MAX));
    const blanked = new Set(primesUpTo(47));
    const table = differenceTable(objects, blanked);
    for (let i = 0; i < objects.length; i++) {
      for (let j = 0; j < objects.length; j++) {
        if (i === j) continue;
        expect(table[i][j]).not.toBeNull();
        expect(table[i][j]!).toBeGreaterThan(47);
        expect(table[j][i]).toBe(table[i][j]);
      }
    }
    // Different degrees are never compared.
    expect(firstDifference(satakeObject('zeta', MAX), objects[0])).toBeNull();
    expect(firstDifference(satakeObject('chi4', MAX), satakeObject('chi5', MAX))).toBe(2);
  });

  it('writes down the factor at infinity', () => {
    expect(archimedeanFactor(satakeObject('zeta', 10)).label).toBe('Γ_ℝ(s)');
    expect(archimedeanFactor(satakeObject('chi4', 10)).label).toBe('Γ_ℝ(s + 1)');
    expect(archimedeanFactor(satakeObject('chi5', 10)).label).toBe('Γ_ℝ(s + 1)');
    expect(archimedeanFactor(satakeObject('11a', 10)).label).toBe('Γ_ℂ(s + 1/2)');
    expect(archimedeanFactor(satakeObject('delta', 10)).label).toBe('Γ_ℂ(s + 11/2)');
    expect(archimedeanFactor(satakeObject('sym2-11a', 10)).label).toBe('Γ_ℝ(s + 1) · Γ_ℂ(s + 1)');
  });
});
