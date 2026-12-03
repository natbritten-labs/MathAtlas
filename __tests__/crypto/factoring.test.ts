import { describe, expect, it, vi } from 'vitest';
import { gcd, isProbablePrime, isSquare, isqrt, mod, modPow } from '@/lib/crypto/bigint';
import { seededRng } from '@/lib/crypto/random';
import {
  AGE_OF_UNIVERSE_S,
  bitMatrix,
  combineSquares,
  digitCount,
  eliminateGF2,
  FACTORING_RECORDS,
  factorBase,
  FERMAT_TYPICAL,
  fermat,
  fitHeuristic,
  floydGcdTrace,
  formatDuration,
  getBitAt,
  heuristicCost,
  log2Big,
  makeSemiprime,
  parseNumber,
  perfectPowerBase,
  pollardPMinus1,
  pollardRho,
  predictLog10Seconds,
  primesUpTo,
  qsBaseSize,
  quadraticSieve,
  rescaleLog10Seconds,
  rhoExpected,
  rhoWalk,
  RSA_2048_DIGITS,
  runFactorer,
  scientific,
  sieveWindow,
  smoothPrime,
  squareRootStep,
  trialDivision,
  type Factorer,
} from '@/lib/crypto/factoring';

vi.setConfig({ testTimeout: 30_000 });

const ZERO = BigInt(0);
const ONE = BigInt(1);

function nonTrivial(n: bigint, f: bigint | null): boolean {
  return f !== null && f > ONE && f < n && n % f === ZERO;
}

function isSmooth(m: bigint, bound: number): boolean {
  for (const q of primesUpTo(bound)) while (m % BigInt(q) === ZERO) m /= BigInt(q);
  return m === ONE;
}

describe('every method finds a factor of seeded semiprimes in its range', () => {
  it('trial division', () => {
    for (let s = 0; s < 20; s++) {
      const { n, p } = makeSemiprime(seededRng(s), 10);
      const t = trialDivision(n);
      const f = runFactorer(t);
      expect(f).toBe(p);
      expect(t.status).toBe('found');
      // Every odd d from 3 to p was tried once.
      expect(t.ops).toBe(Number((p - BigInt(3)) / BigInt(2)) + 1);
    }
  });

  it('trial division gives the same answers in its BigInt branch', () => {
    for (let s = 0; s < 10; s++) {
      const { n, p } = makeSemiprime(seededRng(30 + s), 10);
      const fast = trialDivision(n);
      const slow = trialDivision(n, 101);
      expect(runFactorer(slow)).toBe(p);
      expect(runFactorer(fast)).toBe(p);
      expect(slow.ops).toBe(fast.ops);
    }
  });

  it('Fermat is instant for close primes', () => {
    for (let s = 0; s < 20; s++) {
      const { n, p, q } = makeSemiprime(seededRng(s), 30, 'close');
      expect(digitCount(n)).toBe(30);
      expect(q - p).toBeLessThan(BigInt(3000));
      const f = fermat(n);
      expect(nonTrivial(n, runFactorer(f, 1000))).toBe(true);
      expect(f.ops).toBeLessThanOrEqual(2);
    }
  });

  it('Fermat factors balanced semiprimes at small sizes', () => {
    for (let s = 0; s < 10; s++) {
      const { n } = makeSemiprime(seededRng(50 + s), 10);
      expect(nonTrivial(n, runFactorer(fermat(n), 5e6))).toBe(true);
    }
  });

  it('Pollard’s rho factors 20-digit semiprimes in about √p iterations', () => {
    let total = 0;
    let expected = 0;
    for (let s = 0; s < 12; s++) {
      const { n, p } = makeSemiprime(seededRng(100 + s), 20);
      const r = pollardRho(n, s + 1);
      expect(nonTrivial(n, runFactorer(r, 1e7))).toBe(true);
      total += r.ops;
      expected += rhoExpected(Number(p));
    }
    // Within a factor of four of the birthday estimate on average (Brent overshoots by up to 2×).
    expect(total / expected).toBeGreaterThan(0.25);
    expect(total / expected).toBeLessThan(4);
  });

  it('p − 1 succeeds when p − 1 is smooth and fails within budget otherwise', () => {
    for (let s = 0; s < 10; s++) {
      const rng = seededRng(200 + s);
      const { n, p, q } = makeSemiprime(rng, 30, 'smooth');
      expect(digitCount(n)).toBe(30);
      const f = pollardPMinus1(n, 1000);
      const found = runFactorer(f);
      expect(found === p || found === q).toBe(true);
      expect(isSmooth((found as bigint) - ONE, 1000)).toBe(true);
      expect(f.ops).toBeLessThanOrEqual(primesUpTo(1000).length);
    }
    let failures = 0;
    for (let s = 0; s < 10; s++) {
      const { n } = makeSemiprime(seededRng(300 + s), 30);
      const f = pollardPMinus1(n, 1000);
      const found = runFactorer(f);
      if (found === null) {
        failures++;
        expect(f.status).toBe('failed');
        expect(f.note).toMatch(/1,000/);
      } else expect(nonTrivial(n, found)).toBe(true);
    }
    // A random 15-digit prime has a 1000-smooth p − 1 only rarely.
    expect(failures).toBeGreaterThanOrEqual(9);
  });

  it('smoothPrime plants a smooth p − 1', () => {
    const rng = seededRng(9);
    for (let i = 0; i < 5; i++) {
      const p = smoothPrime(rng, 40, 1000);
      expect(isProbablePrime(p)).toBe(true);
      expect(p.toString(2).length).toBe(40);
      expect(isSmooth(p - ONE, 1000)).toBe(true);
    }
  });
});

describe('degenerate inputs', () => {
  const makers: ((n: bigint) => Factorer)[] = [trialDivision, fermat, (n) => pollardRho(n, 1), (n) => pollardPMinus1(n), (n) => quadraticSieve(n)];
  it('prime, tiny and even n end at once without throwing', () => {
    for (const make of makers) {
      for (const n of [ZERO, ONE, BigInt(3), BigInt(97), BigInt('1000000007')]) {
        const f = make(n);
        expect(runFactorer(f, 10)).toBeNull();
        expect(f.status).toBe('failed');
        expect(f.note.length).toBeGreaterThan(0);
      }
      const even = make(BigInt(1000006));
      expect(runFactorer(even, 10)).toBe(BigInt(2));
    }
  });

  it('progress stays in [0, 1] with no NaN', () => {
    for (const make of makers) {
      for (const n of [BigInt(4), BigInt(15), BigInt(1649)]) {
        const f = make(n);
        expect(Number.isFinite(f.progress())).toBe(true);
        runFactorer(f, 1e6);
        expect(f.progress()).toBeGreaterThanOrEqual(0);
        expect(f.progress()).toBeLessThanOrEqual(1);
      }
    }
  });

  it('perfect powers: the sieve returns the root', () => {
    const p = BigInt(1000003);
    expect(perfectPowerBase(p * p)).toBe(p);
    expect(perfectPowerBase(p * p * p)).toBe(p);
    expect(perfectPowerBase(p * BigInt(1000033))).toBeNull();
    expect(runFactorer(quadraticSieve(p * p))).toBe(p);
    expect(runFactorer(fermat(p * p))).toBe(p);
  });

  it('parses typed numbers', () => {
    expect(parseNumber('1 649')).toBe(BigInt(1649));
    expect(parseNumber('1,000,003')).toBe(BigInt(1000003));
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('12a')).toBeNull();
    expect(parseNumber('-5')).toBeNull();
    expect(parseNumber('1.5')).toBeNull();
  });

  it('rhoWalk rejects bad moduli', () => {
    expect(rhoWalk(1, 1, 2)).toBeNull();
    expect(rhoWalk(2.5, 1, 2)).toBeNull();
    expect(rhoWalk(2 ** 26 + 1, 1, 2)).toBeNull();
  });
});

describe('the rho shape', () => {
  it('tail and cycle lengths agree with a direct check, and Floyd meets on the cycle', () => {
    for (const p of [11, 101, 997, 7919, 104729]) {
      for (const c of [1, 2, 5]) {
        const w = rhoWalk(p, c, 2);
        expect(w).not.toBeNull();
        if (!w) continue;
        const f = (x: number) => (x * x + c) % p;
        // The next value after the last one is the first repeat, at index μ.
        expect(f(w.xs[w.xs.length - 1])).toBe(w.xs[w.mu]);
        expect(new Set(w.xs).size).toBe(w.xs.length);
        // Floyd: x_i = x_2i at i = floyd, and at no smaller i ≥ 1.
        let tortoise = 2 % p;
        let hare = 2 % p;
        let i = 0;
        do {
          tortoise = f(tortoise);
          hare = f(f(hare));
          i++;
        } while (tortoise !== hare);
        expect(w.floyd).toBe(i);
        // About √(πp/2) values before the first repeat, within a generous factor.
        expect(w.xs.length).toBeLessThan(8 * rhoExpected(p) + 10);
      }
    }
  });
});

describe('Floyd’s gcd trace', () => {
  it('first lights up at the step where the walk mod p meets itself', () => {
    const q = BigInt(1000003);
    for (const p of [101, 211, 997, 4999]) {
      for (const c of [1, 3]) {
        const walkP = rhoWalk(p, c, 2) as NonNullable<ReturnType<typeof rhoWalk>>;
        const walkQ = rhoWalk(1000003, c, 2) as NonNullable<ReturnType<typeof rhoWalk>>;
        const rows = floydGcdTrace(BigInt(p) * q, c, 2);
        const last = rows[rows.length - 1];
        expect(last.i).toBe(Math.min(walkP.floyd, walkQ.floyd));
        if (walkP.floyd < walkQ.floyd) expect(last.g).toBe(BigInt(p));
        for (const r of rows.slice(0, -1)) expect(r.g).toBe(ONE);
      }
    }
    expect(floydGcdTrace(BigInt(3), 1, 2)).toEqual([]);
  });
});

describe('combining squares by hand', () => {
  it('41 and 43 for 1649 give 17; a non-square product says so', () => {
    const n = BigInt(1649);
    const r = combineSquares(n, [BigInt(41), BigInt(43)]);
    expect(r).toEqual({ product: BigInt(6400), square: true, x: BigInt(114), y: BigInt(80), g: BigInt(17) });
    const s = combineSquares(n, [BigInt(42)]);
    expect(s?.square).toBe(false);
    expect(s?.g).toBeNull();
    expect(combineSquares(n, [])).toBeNull();
    // 41 alone: 32 is not a square.
    expect(combineSquares(n, [BigInt(41)])?.square).toBe(false);
  });
});

describe('the quadratic sieve', () => {
  it('factors the classic 1649 = 17 · 97 from 41² ≡ 32 and 43² ≡ 200', () => {
    const qs = quadraticSieve(BigInt(1649), { factorBaseBound: 7, extra: 1 });
    expect(runFactorer(qs, 1e7)).toBe(BigInt(17));
    expect(qs.state.base.map((b) => b.p)).toEqual([2, 5, 7]);
    const [a, b] = qs.state.relations;
    expect(a.X).toBe(BigInt(41));
    expect(a.value).toBe(BigInt(32));
    expect(b.X).toBe(BigInt(43));
    expect(b.value).toBe(BigInt(200));
    const first = qs.state.attempts[0];
    expect(first.rows).toEqual([0, 1]);
    expect(first.x).toBe(BigInt(41 * 43) % BigInt(1649));
    expect(first.y).toBe(BigInt(80));
    expect(first.g).toBe(BigInt(17));
  });

  it('factors random 15–25 digit semiprimes, quickly', () => {
    const start = performance.now();
    for (let s = 0; s < 12; s++) {
      const digits = 15 + (s % 11);
      const { n } = makeSemiprime(seededRng(400 + s), digits);
      const qs = quadraticSieve(n);
      expect(nonTrivial(n, runFactorer(qs, Infinity, 1e6))).toBe(true);
      expect(qs.status).toBe('found');
      expect(qs.state.relations.length).toBeGreaterThanOrEqual(qs.state.base.length + 1);
    }
    expect(performance.now() - start).toBeLessThan(4000);
  });

  it('factors a 30-digit semiprime with the large prime variation', () => {
    const { n } = makeSemiprime(seededRng(7), 30);
    const qs = quadraticSieve(n);
    expect(nonTrivial(n, runFactorer(qs, Infinity, 1e6))).toBe(true);
    expect(qs.state.relations.some((r) => r.largePrime > 0)).toBe(true);
  });

  it('every relation is a true congruence X² ≡ value with value = ±∏ pᵉ', () => {
    const { n } = makeSemiprime(seededRng(11), 24);
    const qs = quadraticSieve(n);
    runFactorer(qs, Infinity, 1e6);
    const { base, relations } = qs.state;
    for (const r of relations) {
      expect(mod(r.X * r.X - r.value, n)).toBe(ZERO);
      let v = r.exponents[0] % 2 ? -ONE : ONE;
      base.forEach((b, i) => {
        v *= BigInt(b.p) ** BigInt(r.exponents[i + 1]);
      });
      expect(v).toBe(r.value);
    }
  });

  it('the GF(2) dependencies multiply to exact squares, and give x² ≡ y² (mod n)', () => {
    const { n } = makeSemiprime(seededRng(12), 18);
    const qs = quadraticSieve(n);
    runFactorer(qs, Infinity, 1e6);
    const { base, relations } = qs.state;
    const { dependencies } = eliminateGF2(bitMatrix(relations.map((r) => r.exponents), base.length + 1));
    expect(dependencies.length).toBeGreaterThanOrEqual(relations.length - base.length - 1);
    for (const rows of dependencies) {
      let product = ONE;
      for (const r of rows) product *= relations[r].value;
      expect(product > ZERO).toBe(true);
      expect(isSquare(product)).toBe(true);
      const { x, y, g } = squareRootStep(n, base, relations, rows);
      expect(mod(x * x - y * y, n)).toBe(ZERO);
      // y is √product reduced mod n.
      expect(y).toBe(isqrt(product) % n);
      expect(g).toBe(gcd(mod(x - y, n), n));
    }
  });

  it('elimination on a small hand matrix', () => {
    // Rows 0 + 1 = row 2, and row 3 is zero on its own.
    const m = bitMatrix(
      [
        [1, 0, 1],
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0],
      ],
      3,
    );
    expect(getBitAt(m, 0, 2)).toBe(1);
    expect(getBitAt(m, 3, 0)).toBe(0);
    const { dependencies, steps } = eliminateGF2(m, true);
    expect(dependencies).toEqual([[0, 1, 2], [3]]);
    expect(steps[0]).toMatchObject({ col: 0, pivot: 0, xored: [2] });
    expect(steps[0].snapshot?.length).toBe(4);
  });

  it('factor base: residues only, roots correct, and small factors caught', () => {
    const n = BigInt('1000000016000000063'); // 1000000007 · 1000000009
    const m = isqrt(n) + ONE;
    const { base, factor } = factorBase(n, m, 40);
    expect(factor).toBeNull();
    expect(base.length).toBe(40);
    for (const b of base) {
      const P = BigInt(b.p);
      for (const r of [b.r1, b.r2]) expect(mod((BigInt(r) + m) ** BigInt(2) - n, P)).toBe(ZERO);
      if (b.p > 2) expect(modPow(mod(n, P), (P - ONE) / BigInt(2), P)).toBe(ONE);
    }
    expect(factorBase(BigInt(13 * 1000003), BigInt(3607), 20).factor).toBe(BigInt(13));
  });

  it('sieveWindow marks the smooth values and its totals add the logs of the primes that hit', () => {
    const { n } = makeSemiprime(seededRng(3), 12);
    const qs = quadraticSieve(n);
    runFactorer(qs, Infinity, 1e6);
    const { base, m } = qs.state;
    const cells = sieveWindow(n, m, base, -20, 60);
    expect(cells).toHaveLength(60);
    for (const c of cells) {
      expect(c.total).toBe(c.hits.reduce((s, j) => s + base[j].logp, 0));
      expect(Number.isFinite(c.log2g)).toBe(true);
      for (const j of c.hits) expect(c.g % BigInt(base[j].p)).toBe(ZERO);
    }
    const smoothXs = new Set(qs.state.relations.filter((r) => r.largePrime === 0).map((r) => r.x));
    for (const c of cells) if (smoothXs.has(c.x)) expect(c.smooth).toBe(true);
  });

  it('base sizes grow with the number', () => {
    for (let d = 4; d < 40; d++) expect(qsBaseSize(d + 1)).toBeGreaterThanOrEqual(qsBaseSize(d));
  });
});

describe('making numbers', () => {
  it('semiprimes have the asked number of digits and prime factors', () => {
    for (const kind of ['balanced', 'close', 'smooth'] as const) {
      for (const d of [8, 12, 20, 34]) {
        const { n, p, q } = makeSemiprime(seededRng(d), d, kind);
        expect(digitCount(n)).toBe(d);
        expect(p * q).toBe(n);
        expect(p < q).toBe(true);
        expect(isProbablePrime(p) && isProbablePrime(q)).toBe(true);
      }
    }
  });
});

describe('costs and records', () => {
  it('records: years increase with digits and each has a source', () => {
    for (let i = 1; i < FACTORING_RECORDS.length; i++) {
      expect(FACTORING_RECORDS[i].year).toBeGreaterThanOrEqual(FACTORING_RECORDS[i - 1].year);
      expect(FACTORING_RECORDS[i].digits).toBeGreaterThan(FACTORING_RECORDS[i - 1].digits);
    }
    for (const r of FACTORING_RECORDS) {
      expect(r.source.length).toBeGreaterThan(10);
      // Bits and digits agree: a b-bit number has ⌈b log₁₀ 2⌉ digits or one fewer.
      expect(Math.abs(Math.ceil(r.bits * Math.log10(2)) - r.digits)).toBeLessThanOrEqual(1);
    }
    expect(Math.ceil(2048 * Math.log10(2))).toBe(RSA_2048_DIGITS);
  });

  it('cost functions are monotone and GNFS beats QS for large n', () => {
    for (const m of ['trial', 'rho', 'qs', 'gnfs'] as const) {
      let last = -Infinity;
      for (let d = 1; d <= 700; d++) {
        const c = heuristicCost(m, d) as number;
        expect(c).toBeGreaterThan(last);
        last = c;
      }
    }
    for (const d of [150, 250, 617]) expect(heuristicCost('gnfs', d) as number).toBeLessThan(heuristicCost('qs', d) as number);
    expect(heuristicCost('gnfs', 50) as number).toBeGreaterThan(heuristicCost('qs', 50) as number);
    expect(heuristicCost('qs', 0)).toBeNull();
    expect(heuristicCost('gnfs', Number.NaN)).toBeNull();
    // RSA-2048 against RSA-250 by the GNFS heuristic: about 10¹¹ times the work.
    const ratio = (heuristicCost('gnfs', 617) as number) - (heuristicCost('gnfs', 250) as number);
    expect(ratio).toBeGreaterThan(10);
    expect(ratio).toBeLessThan(12.5);
  });

  it('fits c in time = c · L(n) and extrapolates', () => {
    const log10c = -8;
    const pts = [12, 16, 20, 24].map((d) => ({ digits: d, seconds: 10 ** (log10c + (heuristicCost('qs', d) as number)) }));
    expect(fitHeuristic(pts) as number).toBeCloseTo(log10c, 10);
    expect(fitHeuristic([])).toBeNull();
    expect(fitHeuristic([{ digits: 10, seconds: 0 }])).toBeNull();
    expect(predictLog10Seconds(log10c, 20) as number).toBeCloseTo(Math.log10(pts[2].seconds), 10);
    expect(predictLog10Seconds(log10c, 0)).toBeNull();
    // Rescaling by a method's growth: from 30 to 617 digits by the number field sieve, and back.
    const up = rescaleLog10Seconds(-1, 30, 617, 'gnfs') as number;
    expect(up).toBeCloseTo(-1 + (heuristicCost('gnfs', 617) as number) - (heuristicCost('gnfs', 30) as number), 10);
    expect(rescaleLog10Seconds(up, 617, 30, 'gnfs') as number).toBeCloseTo(-1, 10);
    expect(rescaleLog10Seconds(Number.NaN, 30, 617, 'gnfs')).toBeNull();
    expect(rescaleLog10Seconds(1, 0, 617, 'gnfs')).toBeNull();
    expect(AGE_OF_UNIVERSE_S).toBeCloseTo(4.35e17, -16);
  });

  it('formats durations and powers of ten', () => {
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(Number.NaN)).toBe('—');
    expect(formatDuration(Math.log10(3.2))).toBe('3.20 seconds');
    expect(formatDuration(Math.log10(90))).toBe('1.5 minutes');
    expect(formatDuration(Math.log10(7200))).toBe('2.0 hours');
    expect(formatDuration(Math.log10(365.25 * 86400 * 1e12))).toBe('1.0 × 10¹² years');
    expect(scientific(3.5)).toBe('3.2 × 10³');
    expect(scientific(-2)).toBe('1.0 × 10⁻²');
    expect(scientific(Infinity)).toBe('—');
    expect(log2Big(BigInt(1) << BigInt(2000))).toBeCloseTo(2000, 6);
    expect(log2Big(ZERO)).toBe(-Infinity);
  });

  it('the Fermat constant matches a numerical integral', () => {
    // Midpoint rule for E[(√q − √p)² / (2√(pq))] with p, q uniform on [1, 2].
    const N = 400;
    let sum = 0;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const p = 1 + (i + 0.5) / N;
        const q = 1 + (j + 0.5) / N;
        sum += (Math.sqrt(q) - Math.sqrt(p)) ** 2 / (2 * Math.sqrt(p * q));
      }
    }
    expect(sum / (N * N)).toBeCloseTo(FERMAT_TYPICAL, 3);
  });
});
