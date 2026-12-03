import { describe, expect, it, vi } from 'vitest';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  CURVE_DEGREE,
  DERANDOMISATION_INPUTS,
  DERANDOMISATION_PRIME,
  FERMAT_PASSES,
  IDENTITY_PRESETS,
  MILLER_RABIN_PASSES,
  SAMPLE_SIZE,
  SEED_COUNT,
  TEST_THRESHOLD,
  advanceCurveSolver,
  baseVerdict,
  chernoffBoundLog10,
  coinRowOutcomes,
  countAgreements,
  countMajorityErrors,
  countProbablyPrime,
  createCurveSolver,
  curveCoefficients,
  curveExpr,
  curveInput,
  decompose,
  degreeBound,
  detMod,
  edmondsSubstitution,
  evalExpr,
  evaluateTree,
  expand,
  expansionEval,
  expansionTerms,
  findPerfectMatching,
  formatExpr,
  gcdBig,
  generatorBytes,
  generatorPoint,
  generatorReport,
  identityTest,
  isFooled,
  majorityErrorLog10,
  majorityIsWrong,
  millerRabinErrorBound,
  millerRabinRun,
  modPowBig,
  operationCount,
  parseExpr,
  probablyPrime,
  randomBase,
  randomBipartite,
  randomPoint,
  runsForError,
  sameExpansion,
  schwartzZippelBound,
  seedOutcomes,
  variablesOf,
  witnessCensus,
  type Expr,
} from '@/lib/pnp/randomized';

const PRIMES = [5, 17, 101, 10_007, 1_000_003];

function isPrimeByDivision(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

// Exhaustive checks here take about a second locally and several on CI runners.
vi.setConfig({ testTimeout: 30_000 });

describe('expressions', () => {
  it('parses ordinary notation, including juxtaposition and both kinds of minus', () => {
    const env = { x: 7, y: 3, x1: 4 };
    expect(evalExpr(parseExpr('2xy + x^2'), env, 101)).toBe((2 * 7 * 3 + 49) % 101);
    expect(evalExpr(parseExpr('(x − y)(x + y) - x²'), env, 101)).toBe(101 - 9);
    expect(evalExpr(parseExpr('-x1^3 + x₁·2'), env, 101)).toBe((((-64 + 8) % 101) + 101) % 101);
    expect(evalExpr(parseExpr('(x+1)^2^2'), env, 10_007)).toBe(8 ** 4);
    expect(variablesOf(parseExpr('y + x2 x10 + x1 + a'))).toEqual(['a', 'y', 'x1', 'x2', 'x10']);
  });

  it('rejects text that is not an expression, with a message', () => {
    for (const bad of ['', 'x +', '(x + y', 'x + y)', 'x ^ y', 'x $ y', '2^99', '1234567890123']) {
      expect(() => parseExpr(bad), bad).toThrow(Error);
    }
  });

  it('formats an expression so that it parses back to the same polynomial', () => {
    const samples = ['(x+y)^2', 'x^2-y^2+x(x-1)(x-2)(x-3)(x-4)y', '-(x+y)(x-2y)^3 - 4', 'x1 x2 - 3 x1^2 (x2 - x1)', 'x - (y - (x - 2))·5'];
    for (const text of samples) {
      const expr = parseExpr(text);
      expect(sameExpansion(expr, parseExpr(formatExpr(expr))), formatExpr(expr)).toBe(true);
    }
    expect(formatExpr(parseExpr('x^2-y^2+x(x-1)y'))).toBe('x² − y² + x(x − 1)y');
    expect(formatExpr(parseExpr('2*x1*3'))).toBe('2x₁·3');
  });

  it('evaluates modulo p exactly as the fully expanded polynomial does', () => {
    const rng = mulberry32(11);
    const exprs: Expr[] = [
      ...IDENTITY_PRESETS.filter((preset) => preset.id !== 'product').flatMap((preset) => [preset.left, preset.right]),
      parseExpr('(x+y+z)^5 - (x-y)^3 (z+2)^2'),
      parseExpr('(a+b)(a-b)(a^2+b^2) - a^4'),
    ];
    for (const expr of exprs) {
      const expanded = expand(expr);
      expect(expanded).not.toBeNull();
      const names = variablesOf(expr);
      for (const p of PRIMES) {
        for (let t = 0; t < 20; t++) {
          const env = randomPoint(names, p, rng);
          expect(evalExpr(expr, env, p)).toBe(expansionEval(expanded!, env, p));
          expect(evaluateTree(expr, env, p).value).toBe(evalExpr(expr, env, p));
        }
      }
    }
  });

  it('bounds the degree and counts the terms of an expansion', () => {
    expect(degreeBound(parseExpr('(x+y)^2 (x - 1)'))).toBe(3);
    expect(expansionTerms(parseExpr('(x+y)^2 (x - 1)'))).toBe(8);
    const product = IDENTITY_PRESETS.find((preset) => preset.id === 'product')!;
    expect(degreeBound(product.left)).toBe(20);
    expect(expansionTerms(product.left)).toBe(2 ** 20);
    expect(operationCount(product.left)).toBe(39);
    expect(expand(product.left)).toBeNull();
    const vandermonde = IDENTITY_PRESETS.find((preset) => preset.id === 'vandermonde')!;
    expect(expansionTerms(vandermonde.left)).toBe(24);
    expect(degreeBound(vandermonde.left)).toBe(12);
    expect(degreeBound(vandermonde.right)).toBe(6);
    // The degree read off the tree is never below the true degree of the expansion.
    for (const preset of IDENTITY_PRESETS) {
      for (const side of [preset.left, preset.right]) {
        const expanded = expand(side);
        if (!expanded) continue;
        const degree = Math.max(0, ...[...expanded.keys()].map((key) => (key === '' ? 0 : key.split(' ').reduce((d, part) => d + Number(part.split('^')[1]), 0))));
        expect(degreeBound(side)).toBeGreaterThanOrEqual(degree);
      }
    }
  });

  it('computes determinants modulo p', () => {
    expect(detMod([[1, 2], [3, 4]], 101)).toBe(99);
    expect(detMod([[2, 0, 1], [1, 3, 2], [1, 1, 2]], 10_007)).toBe(6);
    expect(detMod([[2, 0, 1], [1, 3, 2], [1, 1, 1]], 10_007)).toBe(0);
    expect(detMod([[0, 2, 1], [1, 3, 2], [1, 1, 3]], 10_007)).toBe(10_007 - 4);
    expect(detMod([[1, 2, 3], [4, 5, 6], [7, 8, 9]], 1_000_003)).toBe(0);
    expect(detMod([[0, 1], [1, 0]], 17)).toBe(16);
  });
});

describe('the Schwartz–Zippel identity test', () => {
  it('marks each preset correctly: expansion agrees with the stated answer', () => {
    for (const preset of IDENTITY_PRESETS) {
      const same = sameExpansion(preset.left, preset.right);
      if (preset.id === 'product') expect(same).toBeNull();
      else expect(same, preset.name).toBe(preset.identical);
    }
  });

  it('never separates identical presets, and catches every other preset at some point', () => {
    const rng = mulberry32(5);
    for (const preset of IDENTITY_PRESETS) {
      const names = variablesOf(preset.left, preset.right);
      for (const p of PRIMES) {
        const trials = 300;
        const agreements = countAgreements(preset.left, preset.right, p, trials, rng);
        if (preset.identical) expect(agreements, `${preset.name} mod ${p}`).toBe(trials);
      }
      if (!preset.identical) {
        let caught = false;
        for (let t = 0; t < 200 && !caught; t++) {
          caught = !identityTest(preset.left, preset.right, randomPoint(names, 1_000_003, rng), 1_000_003).agree;
        }
        expect(caught, preset.name).toBe(true);
      }
    }
  });

  it('is fooled no more often than d/p, and visibly often when p = 5', () => {
    const rng = mulberry32(2026);
    const trials = 20_000;
    let fooledAtFive = 0;
    for (const preset of IDENTITY_PRESETS.filter((candidate) => !candidate.identical)) {
      const degree = Math.max(degreeBound(preset.left), degreeBound(preset.right));
      for (const p of [5, 17, 101]) {
        const rate = countAgreements(preset.left, preset.right, p, trials, rng) / trials;
        const bound = schwartzZippelBound(degree, p);
        const slack = 4 * Math.sqrt((bound * (1 - bound)) / trials) + 1e-9;
        expect(rate, `${preset.name} mod ${p}`).toBeLessThanOrEqual(bound + slack);
        if (p === 5) fooledAtFive = Math.max(fooledAtFive, rate);
      }
    }
    expect(fooledAtFive).toBeGreaterThan(0.9);
    // Modulo 5 the hidden term x(x − 1)(x − 2)(x − 3)(x − 4)y is zero everywhere: the test is always fooled.
    const hidden = IDENTITY_PRESETS.find((preset) => preset.id === 'vanishing')!;
    expect(countAgreements(hidden.left, hidden.right, 5, 500, rng)).toBe(500);
    expect(schwartzZippelBound(6, 5)).toBe(1);
  });

  it('matches the exact false-agreement rate where that is easy to work out', () => {
    // Twenty factors, one sign flipped: the sides agree exactly when some factor other than the 13th, or y₁₃, is zero.
    const preset = IDENTITY_PRESETS.find((candidate) => candidate.id === 'product')!;
    const rng = mulberry32(8);
    const trials = 20_000;
    for (const p of [17, 101]) {
      const exact = 1 - (1 - 1 / p) ** 20;
      const rate = countAgreements(preset.left, preset.right, p, trials, rng) / trials;
      expect(Math.abs(rate - exact)).toBeLessThan(4 * Math.sqrt((exact * (1 - exact)) / trials));
    }
  });
});

describe('perfect matchings by one determinant', () => {
  it('agrees with exhaustive search on 200 random bipartite graphs', () => {
    const rng = mulberry32(77);
    const p = 1_000_003;
    let withMatching = 0;
    for (let trial = 0; trial < 200; trial++) {
      const adj = randomBipartite(5, 0.2 + 0.4 * rng(), rng);
      const { matching } = findPerfectMatching(adj);
      const determinant = detMod(edmondsSubstitution(adj, p, rng), p);
      expect(determinant !== 0).toBe(matching !== null);
      if (matching) {
        withMatching++;
        expect(new Set(matching).size).toBe(5);
        matching.forEach((col, row) => expect(adj[row][col]).toBe(true));
      }
    }
    expect(withMatching).toBeGreaterThan(30);
    expect(withMatching).toBeLessThan(170);
  });

  it('never reports a matching that is not there, even in a tiny field', () => {
    const rng = mulberry32(3);
    let missed = 0;
    for (let trial = 0; trial < 300; trial++) {
      const adj = randomBipartite(5, 0.45, rng);
      const { matching } = findPerfectMatching(adj);
      const determinant = detMod(edmondsSubstitution(adj, 5, rng), 5);
      if (!matching) expect(determinant).toBe(0);
      else if (determinant === 0) missed++;
    }
    // With p = 5 and degree 5 the bound d/p says nothing, and matchings really are missed.
    expect(missed).toBeGreaterThan(0);
  });
});

describe('primality tests', () => {
  const bothPass = FERMAT_PASSES | MILLER_RABIN_PASSES;

  it('never rejects a prime', () => {
    for (let n = 5; n < 5000; n += 2) {
      if (!isPrimeByDivision(n)) continue;
      const census = witnessCensus(n, 2, n - 1);
      expect(census.millerRabinPasses, String(n)).toBe(census.bases);
      expect(census.fermatPasses, String(n)).toBe(census.bases);
    }
    // 2³¹ − 1, 2⁶¹ − 1, 2⁸⁹ − 1, 2¹⁰⁷ − 1 and 2¹²⁷ − 1 are Mersenne primes.
    const large = [BigInt(2) ** BigInt(31) - BigInt(1), BigInt(2) ** BigInt(61) - BigInt(1), BigInt(2) ** BigInt(89) - BigInt(1), BigInt(2) ** BigInt(107) - BigInt(1), BigInt(2) ** BigInt(127) - BigInt(1), BigInt('360000000000185400000000022879')];
    for (const n of large) {
      for (let a = BigInt(2); a <= BigInt(200); a++) expect(baseVerdict(n, a), `${n} base ${a}`).toBe(bothPass);
      expect(probablyPrime(n, 10, mulberry32(1))).toBe(true);
    }
  });

  it('uses numbers whose status is proved, not assumed', () => {
    // The 30-digit prime, by Lucas's test: N − 1 = 2 · 3² · q₁ · q₂ and 3 has order exactly N − 1.
    const n = BigInt('360000000000185400000000022879');
    const q1 = 100000000000031;
    const q2 = 200000000000041;
    expect(BigInt(2) * BigInt(9) * BigInt(q1) * BigInt(q2)).toBe(n - BigInt(1));
    expect(modPowBig(BigInt(3), n - BigInt(1), n)).toBe(BigInt(1));
    for (const q of [BigInt(2), BigInt(3), BigInt(q1), BigInt(q2)]) expect(modPowBig(BigInt(3), (n - BigInt(1)) / q, n)).not.toBe(BigInt(1));
    // The product of two 15-digit primes.
    expect(BigInt(314159265359057) * BigInt(271828182845909)).toBe(BigInt('85397342226758191544988547813'));
    expect(294409).toBe(37 * 73 * 109);
  });

  it('proves the 15-digit primes by trial division', () => {
    for (const q of [100000000000031, 200000000000041, 314159265359057, 271828182845909]) {
      let prime = q % 2 === 1 && q % 3 !== 0;
      for (let d = 5; prime && d * d <= q; d += 6) if (q % d === 0 || q % (d + 2) === 0) prime = false;
      expect(prime, String(q)).toBe(true);
    }
  });

  it('finds witnesses among at least three quarters of the bases of every odd composite below 3,000', () => {
    for (let n = 9; n < 3000; n += 2) {
      if (isPrimeByDivision(n)) continue;
      const census = witnessCensus(n, 2, n - 1);
      expect(census.bases).toBe(n - 3);
      expect(census.millerRabinPasses * 4, String(n)).toBeLessThanOrEqual(census.bases);
      // A base that fools Miller–Rabin fools Fermat as well.
      expect(census.fermatPasses).toBeGreaterThanOrEqual(census.millerRabinPasses);
    }
  });

  it('shows Carmichael numbers fooling the Fermat test for every coprime base', () => {
    for (const n of [561, 1105, 1729, 294409]) {
      let coprime = 0;
      let fermatPasses = 0;
      let strongPasses = 0;
      for (let a = 2; a < n - 1; a++) {
        const verdict = baseVerdict(BigInt(n), BigInt(a));
        const passes = (verdict & FERMAT_PASSES) !== 0;
        expect(passes, `${n} base ${a}`).toBe(gcd(a, n) === 1);
        if (gcd(a, n) === 1) coprime++;
        if (passes) fermatPasses++;
        if (verdict & MILLER_RABIN_PASSES) strongPasses++;
      }
      expect(fermatPasses).toBe(coprime);
      expect(fermatPasses).toBeGreaterThan((n - 3) / 2);
      expect(strongPasses * 4).toBeLessThanOrEqual(n - 3);
    }
    // 561 has exactly ten strong liars, eight of them strictly between 1 and 560.
    expect(witnessCensus(561, 2, 560).millerRabinPasses).toBe(8);
  });

  it('gives the same verdicts by BigInt and by the fast path', () => {
    for (const n of [BigInt(561), BigInt(1729), BigInt(2047), BigInt(3277), BigInt(4999), BigInt(294409)]) {
      for (let a = BigInt(2); a < BigInt(300); a++) {
        const run = millerRabinRun(n, a);
        const verdict = baseVerdict(n, a);
        expect((verdict & MILLER_RABIN_PASSES) !== 0).toBe(run.passes);
        expect((verdict & FERMAT_PASSES) !== 0).toBe(run.chain[run.s] === BigInt(1));
        expect(run.chain[run.s]).toBe(modPowBig(a, n - BigInt(1), n));
      }
    }
  });

  it('exposes a square root of 1 that is not ±1, and with it a factor', () => {
    expect(decompose(BigInt(561))).toEqual({ d: BigInt(35), s: 4 });
    const run = millerRabinRun(BigInt(561), BigInt(2));
    expect(run.chain).toEqual([BigInt(263), BigInt(166), BigInt(67), BigInt(1), BigInt(1)]);
    expect(run.passes).toBe(false);
    expect(run.reason).toBe('hidden-root');
    expect(run.index).toBe(2);
    expect(run.factor).toBe(BigInt(33));
    expect(gcdBig(BigInt(561), run.factor!)).toBe(BigInt(33));
    // Every hidden root gives a proper factor.
    for (const n of [BigInt(561), BigInt(1729), BigInt(294409), BigInt('85397342226758191544988547813')]) {
      for (let a = BigInt(2); a < BigInt(60); a++) {
        const r = millerRabinRun(n, a);
        if (r.reason !== 'hidden-root') continue;
        expect(r.factor! > BigInt(1) && r.factor! < n && n % r.factor! === BigInt(0)).toBe(true);
      }
    }
    expect(millerRabinRun(BigInt(97), BigInt(5)).passes).toBe(true);
    expect(millerRabinRun(BigInt(15), BigInt(2)).reason).toBe('never-one');
  });

  it('draws bases uniformly from 2 … n − 2', () => {
    const rng = mulberry32(4);
    const counts = new Array<number>(12).fill(0);
    for (let t = 0; t < 9000; t++) counts[Number(randomBase(BigInt(11), rng))]++;
    expect(counts.slice(0, 2).concat(counts.slice(10))).toEqual([0, 0, 0, 0]);
    for (const count of counts.slice(2, 10)) expect(Math.abs(count - 1125)).toBeLessThan(150);
    const big = BigInt('85397342226758191544988547813');
    for (let t = 0; t < 200; t++) {
      const a = randomBase(big, rng);
      expect(a >= BigInt(2) && a <= big - BigInt(2)).toBe(true);
    }
  });

  it('errs on a composite no more often than 4^(−k), while the Fermat test is fooled by 561 most of the time', () => {
    const rng = mulberry32(99);
    const trials = 20_000;
    for (const n of [BigInt(561), BigInt(1729), BigInt(294409)]) {
      const liars = witnessCensus(Number(n), 2, Number(n) - 1).millerRabinPasses / (Number(n) - 3);
      for (const k of [1, 2]) {
        const rate = countProbablyPrime(n, k, trials, rng, 'miller-rabin') / trials;
        const exact = liars ** k;
        expect(Math.abs(rate - exact)).toBeLessThan(4 * Math.sqrt((exact * (1 - exact)) / trials) + 1e-9);
        expect(exact).toBeLessThanOrEqual(millerRabinErrorBound(k));
      }
    }
    expect(countProbablyPrime(BigInt(561), 1, trials, rng, 'fermat') / trials).toBeGreaterThan(0.5);
    expect(countProbablyPrime(BigInt('85397342226758191544988547813'), 1, 300, rng, 'miller-rabin')).toBe(0);
    expect(millerRabinErrorBound(10)).toBeCloseTo(2 ** -20, 12);
  });
});

describe('amplification by majority vote', () => {
  it('matches the binomial tail computed term by term', () => {
    const choose = (n: number, k: number) => {
      let c = 1;
      for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
      return c;
    };
    for (const p of [0.55, 0.6, 2 / 3, 0.9]) {
      for (const k of [1, 3, 9, 25, 51]) {
        let tail = 0;
        for (let j = 0; j <= Math.floor(k / 2); j++) tail += choose(k, j) * p ** j * (1 - p) ** (k - j);
        expect(10 ** majorityErrorLog10(p, k)).toBeCloseTo(tail, 10);
      }
    }
    expect(10 ** majorityErrorLog10(0.6, 1)).toBeCloseTo(0.4, 12);
    expect(10 ** majorityErrorLog10(0.6, 2)).toBeCloseTo(0.64, 12); // a tie counts as wrong
  });

  it('lies under the Chernoff bound and falls exponentially', () => {
    for (const p of [0.51, 0.6, 2 / 3, 0.8, 0.95]) {
      for (let k = 1; k <= 1201; k += 20) {
        expect(majorityErrorLog10(p, k)).toBeLessThanOrEqual(chernoffBoundLog10(p, k) + 1e-12);
      }
      expect(majorityErrorLog10(p, 801)).toBeLessThan(majorityErrorLog10(p, 401));
    }
    expect(Number.isFinite(majorityErrorLog10(0.9, 5001))).toBe(true);
    expect(majorityErrorLog10(0.9, 5001)).toBeLessThan(-300);
  });

  it('agrees with simulation', () => {
    const rng = mulberry32(31);
    const trials = 20_000;
    for (const [p, k] of [[0.6, 1], [0.6, 15], [0.6, 41], [0.75, 9]] as const) {
      const exact = 10 ** majorityErrorLog10(p, k);
      const rate = countMajorityErrors(p, k, trials, rng) / trials;
      expect(Math.abs(rate - exact)).toBeLessThan(4 * Math.sqrt((exact * (1 - exact)) / trials));
    }
  });

  it('finds how many runs reach a target error', () => {
    const k = runsForError(0.6, -30);
    expect(k % 2).toBe(1);
    expect(majorityErrorLog10(0.6, k)).toBeLessThanOrEqual(-30);
    expect(majorityErrorLog10(0.6, k - 2)).toBeGreaterThan(-30);
    expect(runsForError(0.6, Math.log10(0.5))).toBe(1);
    // Bisection finds the same answer as walking up through every odd k.
    for (const [p, target] of [[0.6, -3], [0.75, -6], [0.9, -12], [0.55, -2], [0.6, Math.log10(0.4) - 1e-9]] as const) {
      let walk = 1;
      while (majorityErrorLog10(p, walk) > target) walk += 2;
      expect(runsForError(p, target)).toBe(walk);
    }
  });
});

describe('toy generators and derandomisation', () => {
  const lcgNemesis = DERANDOMISATION_INPUTS.find((input) => input.id === 'against-lcg')!;

  it('stretches each seed deterministically', () => {
    for (const id of ['lcg-low', 'xorshift'] as const) {
      const bytes = generatorBytes(id, 37, 64);
      expect(bytes).toEqual(generatorBytes(id, 37, 64));
      expect(bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte < 256)).toBe(true);
      expect(generatorPoint(id, 37)).toEqual(bytes.slice(0, 2));
      expect(new Set(Array.from({ length: SEED_COUNT }, (_, seed) => generatorPoint(id, seed).join(','))).size).toBe(SEED_COUNT);
    }
  });

  it('puts every output of the low-byte generator on four lines', () => {
    for (let seed = 0; seed < SEED_COUNT; seed++) {
      const [x, y] = generatorPoint('lcg-low', seed);
      expect((x + 3 * y - 75) % 256).toBe(0);
      expect([0, 1, 2, 3]).toContain((x + 3 * y - 75) / 256);
    }
    const stream = generatorBytes('lcg-low', 200, 400);
    for (let i = 0; i + 1 < stream.length; i++) expect((stream[i] + 3 * stream[i + 1] - 75) % 256).toBe(0);
  });

  it('fails the weak generator on the runs and serial tests, and passes the other on all three', () => {
    const weak = generatorReport('lcg-low');
    expect(weak.fails).toBe(true);
    expect(Math.abs(weak.runs)).toBeGreaterThan(TEST_THRESHOLD);
    expect(weak.serial).toBeGreaterThan(TEST_THRESHOLD);
    expect(weak.frequency).toBe(0); // every byte value equally often: too even to be chance, but not a failure
    const better = generatorReport('xorshift');
    expect(better.fails).toBe(false);
    for (const z of [better.frequency, better.runs, better.serial]) expect(Math.abs(z)).toBeLessThan(TEST_THRESHOLD);
  });

  it('reproduces the per-seed outcomes exactly', () => {
    for (const input of DERANDOMISATION_INPUTS) {
      for (const id of ['lcg-low', 'xorshift'] as const) {
        const outcomes = seedOutcomes(input, id);
        for (let seed = 0; seed < SEED_COUNT; seed++) {
          const [x, y] = generatorPoint(id, seed);
          const wrong = identityTest(input.left, input.right, { x, y }, DERANDOMISATION_PRIME).agree !== input.identical;
          expect(outcomes[seed]).toBe(wrong ? 1 : 0);
        }
      }
    }
  });

  it('labels the inputs correctly', () => {
    for (const input of DERANDOMISATION_INPUTS) {
      expect(sameExpansion(input.left, input.right), input.name).toBe(input.identical);
      const difference = expand({ kind: 'add', terms: [input.left, { kind: 'neg', arg: input.right }] })!;
      const degree = Math.max(0, ...[...difference.keys()].map((key) => key.split(' ').reduce((d, part) => d + Number(part.split('^')[1] ?? 0), 0)));
      expect(degree, input.name).toBe(input.degree);
      expect(variablesOf(input.left, input.right).every((name) => name === 'x' || name === 'y')).toBe(true);
    }
  });

  it('enumerates all 65,536 coin sequences: true coins err within the Schwartz–Zippel bound', () => {
    for (const input of DERANDOMISATION_INPUTS) {
      let fooled = 0;
      for (let y = 0; y < SAMPLE_SIZE; y++) for (const outcome of coinRowOutcomes(input, y)) fooled += outcome;
      expect(fooled / SAMPLE_SIZE ** 2, input.name).toBeLessThanOrEqual(schwartzZippelBound(input.degree, SAMPLE_SIZE));
      expect(fooled * 2).toBeLessThan(SAMPLE_SIZE ** 2); // the majority over all coins is right
      if (input.identical) expect(fooled).toBe(0);
      else expect(fooled).toBeGreaterThan(0);
    }
  });

  it('lets the weak generator be fooled on every seed by the input built against it, and only by that one', () => {
    for (const input of DERANDOMISATION_INPUTS) {
      const weak = seedOutcomes(input, 'lcg-low');
      const better = seedOutcomes(input, 'xorshift');
      expect(majorityIsWrong(better), input.name).toBe(false);
      expect(majorityIsWrong(weak), input.name).toBe(input.id === 'against-lcg');
    }
    expect(seedOutcomes(lcgNemesis, 'lcg-low').every((outcome) => outcome === 1)).toBe(true);
    expect(isFooled(lcgNemesis, ...generatorPoint('xorshift', 0))).toBe(false);
  });

  it('builds a curve of degree at most 22 through every output of the better generator, which fools it on every seed', () => {
    const points = Array.from({ length: SEED_COUNT }, (_, seed) => generatorPoint('xorshift', seed));
    const solver = createCurveSolver(points);
    expect(solver.monomials.length).toBe(((CURVE_DEGREE + 1) * (CURVE_DEGREE + 2)) / 2);
    let slices = 0;
    while (advanceCurveSolver(solver, 20)) slices++;
    expect(slices).toBe(12);
    expect(solver.done).toBe(SEED_COUNT);
    const coefficients = curveCoefficients(solver);
    expect(coefficients.some((c) => c !== 0)).toBe(true);
    const curve = curveExpr(solver, coefficients);
    expect(degreeBound(curve)).toBeLessThanOrEqual(CURVE_DEGREE);
    // The Horner form is the polynomial with those coefficients.
    const rng = mulberry32(6);
    for (let t = 0; t < 30; t++) {
      const env = randomPoint(['x', 'y'], DERANDOMISATION_PRIME, rng);
      let direct = 0;
      solver.monomials.forEach(([i, j], c) => {
        direct = (direct + coefficients[c] * evalExpr(parseExpr(`x^${i} y^${j}`), env, DERANDOMISATION_PRIME)) % DERANDOMISATION_PRIME;
      });
      expect(evalExpr(curve, env, DERANDOMISATION_PRIME)).toBe(direct);
    }
    const input = curveInput(curve);
    expect(seedOutcomes(input, 'xorshift').every((outcome) => outcome === 1)).toBe(true);
    expect(majorityIsWrong(seedOutcomes(input, 'xorshift'))).toBe(true);
    expect(majorityIsWrong(seedOutcomes(input, 'lcg-low'))).toBe(false);
    // True coins are still fine: the curve meets the 256 × 256 square in at most 22/256 of its points.
    let fooled = 0;
    for (let y = 0; y < SAMPLE_SIZE; y++) for (const outcome of coinRowOutcomes(input, y)) fooled += outcome;
    expect(fooled).toBeGreaterThanOrEqual(SEED_COUNT);
    expect(fooled / SAMPLE_SIZE ** 2).toBeLessThanOrEqual(schwartzZippelBound(CURVE_DEGREE, SAMPLE_SIZE));
  });
});
