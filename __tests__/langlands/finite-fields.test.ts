import { describe, expect, it } from 'vitest';
import { primesUpTo } from '@/lib/langlands/arith';
import {
  CURVES,
  addPoints,
  countPoints,
  discriminant,
  getCurve,
  listPoints,
  negatePoint,
  onCurve,
  pointOrder,
  pointsOverExtension,
  traceOfFrobenius,
  type Point,
} from '@/lib/langlands/elliptic';
import {
  countPointsBruteForce,
  createCurveCensus,
  createPointCounter,
  curveValue,
  extensionCounts,
  extensionField,
  frobeniusPower,
  frobeniusRoot,
  groupLabel,
  groupStructure,
  hasseBound,
  irreduciblePolynomial,
  lineThrough,
  linePoints,
  missingCounts,
  onLine,
  powerSums,
  singularPoints,
  summariseTraces,
  thirdPoint,
  zetaSeriesFromCounts,
  zetaSeriesRational,
} from '@/lib/langlands/finite-fields';

const isGood = (label: string, p: number) => discriminant(getCurve(label).curve) % p !== 0;

describe('the group E(F_p)', () => {
  it('is Z/m × Z/n with m | n, mn = N_p, m | p − 1, and n the largest point order', () => {
    for (const label of ['11a', '14a', '15a', '32a', '36a', '37a']) {
      const E = getCurve(label).curve;
      for (const p of primesUpTo(61)) {
        if (!isGood(label, p)) continue;
        const g = groupStructure(E, p);
        expect(g.order).toBe(countPoints(E, p));
        expect(g.m * g.n).toBe(g.order);
        expect(g.n % g.m).toBe(0);
        expect((p - 1) % g.m).toBe(0);
        const bruteOrders = listPoints(E, p).map((P) => pointOrder(E, P, p));
        expect(g.orders).toEqual(bruteOrders);
        expect(g.n).toBe(Math.max(...bruteOrders));
        expect(pointOrder(E, g.generator, p)).toBe(g.n);
        // Every point is killed by n, and exactly m² points are killed by m.
        for (const ord of bruteOrders) expect(g.n % ord).toBe(0);
        expect(bruteOrders.filter((ord) => g.m % ord === 0).length).toBe(g.m * g.m);
      }
    }
  });

  it('reproduces known groups', () => {
    // 11a has a rational point of order 5, so 5 divides every N_p at good primes.
    const E11 = getCurve('11a').curve;
    for (const p of primesUpTo(97)) {
      if (p === 11) continue;
      expect(countPoints(E11, p) % 5).toBe(0);
    }
    expect(groupStructure(E11, 2)).toMatchObject({ m: 1, n: 5 });
    // y² = x³ − x² − 4x + 4 has full 2-torsion, so the group is never cyclic.
    const E24 = getCurve('24a').curve;
    for (const p of [5, 7, 11, 13, 17]) expect(groupStructure(E24, p).m % 2).toBe(0);
    expect(groupLabel(1, 5)).toBe('Z/5');
    expect(groupLabel(2, 4)).toBe('Z/2 × Z/4');
  });

  it('draws the chord and the tangent: P, Q and −(P + Q) lie on one line', () => {
    for (const label of ['11a', '14a', '37a']) {
      const E = getCurve(label).curve;
      for (const p of [5, 13, 23]) {
        if (!isGood(label, p)) continue;
        const pts = listPoints(E, p);
        for (const P of pts) {
          for (const Q of pts) {
            const line = lineThrough(E, P, Q, p);
            if (P === null && Q === null) {
              expect(line).toBeNull();
              continue;
            }
            expect(line).not.toBeNull();
            if (!line) continue;
            const R = thirdPoint(E, P, Q, p);
            for (const S of [P, Q, R]) if (S !== null) expect(onLine(line, S, p)).toBe(true);
            // A vertical line is the one that also passes through the point at infinity.
            const throughInfinity = [P, Q, R].some((S) => S === null);
            expect(line.kind === 'vertical').toBe(throughInfinity);
            expect(onCurve(E, R, p)).toBe(true);
            // The line meets the curve only in P, Q and R.
            const hits = linePoints(line, p).filter((S) => onCurve(E, S, p));
            const same = (A: Point, B: Point) => (A === null || B === null ? A === B : A.x === B.x && A.y === B.y);
            for (const S of hits) expect([P, Q, R].some((T) => same(S, T))).toBe(true);
            expect(linePoints(line, p).length).toBe(p);
          }
        }
      }
    }
  });

  it('negation is the flip in a vertical line', () => {
    const E = getCurve('14a').curve;
    for (const P of listPoints(E, 11)) {
      const M = negatePoint(E, P, 11);
      expect(addPoints(E, P, M, 11)).toBeNull();
      if (P && M) expect(M.x).toBe(P.x);
    }
  });

  it('a grid point is a solution exactly when p divides F(x, y)', () => {
    for (const { curve: E } of CURVES) {
      for (const p of [3, 7, 19]) {
        for (let x = 0; x < p; x++) {
          for (let y = 0; y < p; y++) {
            expect(curveValue(E, x, y) % p === 0).toBe(onCurve(E, { x, y }, p));
          }
        }
      }
    }
  });

  it('has a singular point exactly at the primes dividing the discriminant, which divide the conductor', () => {
    for (const { curve: E, conductor } of CURVES) {
      for (const p of primesUpTo(40)) {
        const singular = singularPoints(E, p);
        if (discriminant(E) % p === 0) {
          expect(singular.length).toBe(1);
          expect(conductor % p).toBe(0);
        } else {
          expect(singular.length).toBe(0);
          expect(conductor % p).not.toBe(0);
        }
      }
    }
  });
});

describe('F_(p²) and F_(p³)', () => {
  const cases: Array<[number, number]> = [
    [2, 2],
    [3, 2],
    [5, 2],
    [7, 2],
    [13, 2],
    [2, 3],
    [3, 3],
    [5, 3],
    [7, 3],
  ];

  it('are fields: inverses exist, x^(p^k) = x, and the laws hold', () => {
    for (const [p, k] of cases) {
      const F = extensionField(p, k);
      expect(F.q).toBe(p ** k);
      expect(F.modulus.length).toBe(k + 1);
      expect(F.modulus[k]).toBe(1);
      expect(F.inv(0)).toBeNull();
      for (let a = 0; a < F.q; a++) {
        expect(F.pow(a, F.q)).toBe(a);
        expect(F.add(a, F.neg(a))).toBe(0);
        expect(F.element(F.coefficients(a))).toBe(a);
        if (a !== 0) {
          const inverse = F.inv(a) as number;
          expect(F.mul(a, inverse)).toBe(1);
        }
      }
      // Commutativity, associativity and distributivity on a spread of triples.
      const step = Math.max(1, Math.floor(F.q / 12));
      for (let a = 1; a < F.q; a += step) {
        for (let b = 2; b < F.q; b += step) {
          expect(F.mul(a, b)).toBe(F.mul(b, a));
          expect(F.sub(F.add(a, b), b)).toBe(a);
          for (let c = 0; c < F.q; c += step) {
            expect(F.mul(F.mul(a, b), c)).toBe(F.mul(a, F.mul(b, c)));
            expect(F.mul(a, F.add(b, c))).toBe(F.add(F.mul(a, b), F.mul(a, c)));
          }
        }
      }
    }
  });

  it('contain F_p as the fixed points of Frobenius, with ordinary arithmetic modulo p', () => {
    for (const [p, k] of cases) {
      const F = extensionField(p, k);
      const fixed: number[] = [];
      for (let a = 0; a < F.q; a++) if (F.frobenius(a) === a) fixed.push(a);
      expect(fixed).toEqual(Array.from({ length: p }, (_, i) => i));
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) {
          expect(F.add(a, b)).toBe((a + b) % p);
          expect(F.mul(a, b)).toBe((a * b) % p);
        }
      }
      // Frobenius respects both operations.
      for (let a = 0; a < F.q; a += 3) {
        for (let b = 0; b < F.q; b += 5) {
          expect(F.frobenius(F.add(a, b))).toBe(F.add(F.frobenius(a), F.frobenius(b)));
          expect(F.frobenius(F.mul(a, b))).toBe(F.mul(F.frobenius(a), F.frobenius(b)));
        }
      }
    }
  });

  it('the generator t is a root of the chosen irreducible polynomial, which has no root in F_p', () => {
    for (const [p, k] of cases) {
      const F = extensionField(p, k);
      const f = irreduciblePolynomial(p, k);
      const evaluate = (x: number) => f.reduceRight((acc, c) => F.add(F.mul(acc, x), c), 0);
      expect(evaluate(p)).toBe(0); // the element t is stored as the number p
      for (let x = 0; x < p; x++) expect(evaluate(x)).not.toBe(0);
    }
  });
});

describe('point counts over extension fields', () => {
  it('brute force over F_(p²) and F_(p³) equals the prediction from a_p alone', () => {
    const runs: Array<[string, number, number]> = [
      ['11a', 2, 2],
      ['11a', 3, 2],
      ['11a', 5, 2],
      ['11a', 7, 2],
      ['11a', 13, 2],
      ['11a', 2, 3],
      ['11a', 3, 3],
      ['11a', 5, 3],
      ['11a', 7, 3],
      ['14a', 3, 2],
      ['14a', 5, 3],
      ['14a', 11, 2],
      ['15a', 2, 3],
      ['15a', 7, 2],
      ['27a', 2, 2],
      ['27a', 5, 3],
      ['32a', 3, 3],
      ['32a', 7, 2],
      ['36a', 5, 2],
      ['37a', 2, 3],
      ['37a', 3, 2],
      ['37a', 7, 3],
      ['389a', 5, 2],
      ['5077a', 3, 3],
    ];
    for (const [label, p, k] of runs) {
      expect(isGood(label, p)).toBe(true);
      const E = getCurve(label).curve;
      const ap = traceOfFrobenius(E, p);
      const brute = countPointsBruteForce(E, extensionField(p, k));
      expect(brute).toBe(pointsOverExtension(p, ap, k));
      expect(BigInt(brute)).toBe(extensionCounts(p, ap, k)[k]);
    }
  });

  it('the resumable counter gives the same answer in slices', () => {
    const E = getCurve('11a').curve;
    const F = extensionField(5, 2);
    const counter = createPointCounter(E, F);
    let steps = 0;
    while (counter.step(3)) steps++;
    expect(steps).toBeGreaterThan(5);
    expect(counter.xDone).toBe(25);
    expect(counter.pairsTried).toBe(625);
    expect(counter.count).toBe(countPointsBruteForce(E, F));
    expect(1 + counter.perX.reduce((a, b) => a + b, 0)).toBe(counter.count);
    // The points with both coordinates in F_5 are among them.
    let inBase = 1;
    for (let x = 0; x < 5; x++) inBase += counter.perX[x] === 0 ? 0 : listPoints(E, 5).filter((P) => P && P.x === x).length;
    expect(inBase).toBe(countPoints(E, 5));
  });

  it('exact counts agree with the floating-point recurrence and with the complex roots', () => {
    for (const label of ['11a', '37a', '32a']) {
      const E = getCurve(label).curve;
      for (const p of [2, 3, 5, 7, 13, 29, 31]) {
        if (!isGood(label, p)) continue;
        const ap = traceOfFrobenius(E, p);
        const counts = extensionCounts(p, ap, 8);
        const sums = powerSums(p, ap, 8);
        const alpha = frobeniusRoot(p, ap);
        expect(Math.hypot(alpha.re, alpha.im)).toBeCloseTo(Math.sqrt(p), 10);
        expect(2 * alpha.re).toBeCloseTo(ap, 10);
        expect(counts[0]).toBe(BigInt(0));
        expect(Number(counts[1])).toBe(countPoints(E, p));
        for (let k = 1; k <= 8; k++) {
          expect(Number(counts[k])).toBe(pointsOverExtension(p, ap, k));
          const power = frobeniusPower(p, ap, k);
          expect(Math.hypot(power.re, power.im) / p ** (k / 2)).toBeCloseTo(1, 9);
          expect((2 * power.re) / p ** (k / 2)).toBeCloseTo(Number(sums[k]) / p ** (k / 2), 7);
        }
      }
    }
  });
});

describe('the zeta function of a curve over F_p', () => {
  it('exp(Σ N_k T^k / k) = (1 − a_pT + pT²) / ((1 − T)(1 − pT)) to 12 terms', () => {
    for (const { label, curve: E } of CURVES) {
      for (const p of [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31]) {
        if (!isGood(label, p)) continue;
        const ap = traceOfFrobenius(E, p);
        const fromCounts = zetaSeriesFromCounts(extensionCounts(p, ap, 12), 12);
        expect(fromCounts).toEqual(zetaSeriesRational(p, ap, 12));
        expect(fromCounts[0]).toBe(BigInt(1));
        // z₁ = N₁: the number of points over F_p.
        expect(Number(fromCounts[1])).toBe(countPoints(E, p));
      }
    }
  });

  it('the first three coefficients need only the brute-force counts', () => {
    const E = getCurve('11a').curve;
    const p = 5;
    const ap = traceOfFrobenius(E, p);
    const counts = [0, countPoints(E, p), countPointsBruteForce(E, extensionField(p, 2)), countPointsBruteForce(E, extensionField(p, 3))];
    expect(counts).toEqual([0, 5, 35, 140]);
    const z = zetaSeriesFromCounts(counts.map((c) => BigInt(c)), 3);
    expect(z).toEqual(zetaSeriesRational(p, ap, 3));
    expect(z.map(Number)).toEqual([1, 5, 30, 155]);
  });

  it('rejects counts that no curve could have', () => {
    expect(() => zetaSeriesFromCounts([0, 5, 26].map((c) => BigInt(c)), 2)).toThrow();
  });
});

describe('Hasse’s interval', () => {
  it('hasseBound is ⌊2√p⌋', () => {
    for (const p of primesUpTo(2000)) {
      const t = hasseBound(p);
      expect(t * t).toBeLessThanOrEqual(4 * p);
      expect((t + 1) * (t + 1)).toBeGreaterThan(4 * p);
    }
  });

  it('every curve in the catalogue obeys |a_p| ≤ 2√p, and CM curves are supersingular at half the primes', () => {
    const primes = primesUpTo(1500);
    for (const { curve: E, cm } of CURVES) {
      const records = primes.map((p) => ({ p, ap: traceOfFrobenius(E, p), bad: discriminant(E) % p === 0 }));
      const summary = summariseTraces(records);
      expect(summary.violations).toBe(0);
      expect(summary.maxRatio).toBeLessThan(1);
      expect(summary.good).toBe(records.filter((r) => !r.bad).length);
      if (cm) {
        expect(summary.supersingular / summary.good).toBeGreaterThan(0.45);
        for (const r of records) {
          if (r.bad || r.p < 5) continue;
          const inert = cm === -3 ? r.p % 3 === 2 : r.p % 4 === 3;
          expect(r.ap === 0).toBe(inert);
        }
      } else {
        expect(summary.supersingular / summary.good).toBeLessThan(0.1);
      }
    }
  });

  it('the census counts every non-singular y² = x³ + ax + b, in agreement with countPoints', () => {
    for (const p of [5, 7, 13]) {
      const census = createCurveCensus(p);
      while (census.step(2));
      expect(census.aDone).toBe(p);
      expect(census.outside).toBe(0);
      // Exactly p of the p² pairs (a, b) are singular.
      expect(census.curves).toBe(p * p - p);
      const direct = new Array(census.hi - census.lo + 1).fill(0);
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) {
          if ((4 * a * a * a + 27 * b * b) % p === 0) continue;
          direct[countPoints({ a1: 0, a2: 0, a3: 0, a4: a, a6: b }, p) - census.lo]++;
        }
      }
      expect(Array.from(census.counts)).toEqual(direct);
    }
  });

  it('every whole number in the Hasse interval is attained for p = 5, 7, 11, 13, 37', () => {
    for (const p of [5, 7, 11, 13, 37]) {
      const census = createCurveCensus(p);
      census.step(Infinity);
      expect(census.hi - census.lo).toBe(2 * hasseBound(p));
      expect(missingCounts(census)).toEqual([]);
      expect(census.outside).toBe(0);
      // The distribution is symmetric about p + 1: a quadratic twist turns a_p into −a_p.
      const c = Array.from(census.counts);
      expect(c).toEqual([...c].reverse());
    }
  });

  it('and for every prime the demo offers', () => {
    for (const p of primesUpTo(151)) {
      if (p < 5) continue;
      const census = createCurveCensus(p);
      census.step(Infinity);
      expect(missingCounts(census)).toEqual([]);
      expect(census.outside).toBe(0);
    }
  });
});
