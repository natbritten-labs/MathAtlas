import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/rh/numerics';
import { chebyshevPsi, li, primeCounts, primeFlags } from '@/lib/rh/primes';
import {
  CHEBYSHEV_LOWER,
  CHEBYSHEV_UPPER,
  KNOWN_PRIME_COUNTS,
  MAX_PRIME_COUNT_X,
  NORMALISED_PI_RANGE,
  NORMALISED_PSI_RANGE,
  advanceErrorScan,
  advancePrimeCountJob,
  advancePrimeTable,
  advanceRandomScan,
  chebyshevTheta,
  columnOf,
  columnStart,
  countPrimes,
  digitsCorrect,
  lcmUpTo,
  legendrePhi,
  legendrePi,
  legendreTerms,
  lnBigInt,
  makeErrorScan,
  makeLiStepper,
  makePrimeCountJob,
  makePrimeTable,
  makeRandomScan,
  primeCount,
  primeCountProgress,
  stepLi,
  type LogColumns,
} from '@/lib/rh/prime-counting';

vi.setConfig({ testTimeout: 30_000 });

const LIMIT = 1e7;
const counts = primeCounts(LIMIT);
const table = makePrimeTable(LIMIT);
advancePrimeTable(table);

describe('the sieve in slices', () => {
  it('agrees with the plain sieve at every number, whatever the slicing', () => {
    const sliced = makePrimeTable(300_000);
    let slices = 0;
    while (advancePrimeTable(sliced, 0)) {
      slices++;
      // Part-way through, everything up to `sieved` is already right.
      expect(countPrimes(sliced, sliced.sieved)).toBe(counts[sliced.sieved]);
    }
    expect(slices).toBeGreaterThan(1);
    const flags = primeFlags(300_000);
    for (let n = 0; n <= 300_000; n++) {
      if (sliced.flags[n] !== flags[n]) throw new Error(`flag differs at ${n}`);
      if (countPrimes(sliced, n) !== counts[n]) throw new Error(`count differs at ${n}`);
    }
  });

  it('counts 664 579 primes up to ten million', () => {
    expect(table.done).toBe(true);
    expect(countPrimes(table, 1e7)).toBe(664579);
    expect(countPrimes(table, 1e6)).toBe(78498);
    expect(countPrimes(table, 1023)).toBe(counts[1023]);
    expect(countPrimes(table, 1024)).toBe(counts[1024]);
    expect(countPrimes(table, 99.9)).toBe(25);
    expect(countPrimes(table, 1)).toBe(0);
  });
});

describe('Legendre’s inclusion–exclusion', () => {
  it('leaves 22 numbers up to 100 with no factor 2, 3, 5 or 7, and so 25 primes', () => {
    const terms = legendreTerms(100, [2, 3, 5, 7]);
    expect(terms).toHaveLength(16);
    const bySize = [0, 0, 0, 0, 0];
    for (const t of terms) bySize[t.size] += t.multiples;
    expect(bySize).toEqual([100, 117, 45, 6, 0]);
    const signed = terms.reduce((sum, t) => sum + (t.size % 2 ? -t.multiples : t.multiples), 0);
    expect(signed).toBe(22);
    expect(legendrePhi(100, [2, 3, 5, 7])).toBe(22);
    expect(legendrePi(100)).toBe(25);
  });

  it('matches a direct count for any subset of the primes', () => {
    for (const primes of [[], [2], [3, 7], [2, 3, 5], [2, 5, 7]]) {
      let direct = 0;
      for (let n = 1; n <= 100; n++) if (primes.every((p) => n % p !== 0)) direct++;
      expect(legendrePhi(100, primes)).toBe(direct);
    }
  });

  it('gives π(x) for every x up to 3000', () => {
    for (let x = 0; x <= 3000; x++) expect(legendrePi(x)).toBe(counts[x]);
  });
});

describe('the dynamic programme over ⌊x/k⌋', () => {
  it('matches the sieve for every x up to 2000', () => {
    for (let x = 0; x <= 2000; x++) {
      if (primeCount(x) !== counts[x]) throw new Error(`π(${x}) is wrong`);
    }
  });

  it('matches the sieve at awkward larger x', () => {
    for (const x of [9999, 10000, 65536, 999983, 1e6, 3162277, 9999991, 1e7]) expect(primeCount(x)).toBe(counts[x]);
    // Just below, at and above a square, where the two tables meet.
    for (const x of [1000 * 1000 - 1, 1000 * 1000, 1000 * 1001, 1009 * 1009 - 1, 1009 * 1009]) {
      expect(primeCount(x)).toBe(counts[x]);
    }
  });

  it('finds the known values of π(10⁸), π(10⁹), π(10¹⁰) and π(10¹¹)', () => {
    expect(primeCount(1e8)).toBe(5761455);
    expect(primeCount(1e9)).toBe(50847534);
    expect(primeCount(1e10)).toBe(455052511);
    expect(primeCount(1e11)).toBe(4118054813);
    for (const x of [1e8, 1e9, 1e10, 1e11]) expect(KNOWN_PRIME_COUNTS[x]).toBe(primeCount(x));
  });

  it('finds π(10¹²) = 37 607 912 018', () => {
    expect(primeCount(1e12)).toBe(37607912018);
    expect(KNOWN_PRIME_COUNTS[1e12]).toBe(37607912018);
    expect(MAX_PRIME_COUNT_X).toBe(1e13);
    expect(() => makePrimeCountJob(2e13)).toThrow();
  });

  it('gives the same answer in slices, with progress that only rises', () => {
    const job = makePrimeCountJob(1e9);
    let slices = 0;
    let progress = 0;
    while (advancePrimeCountJob(job, 0.2)) {
      slices++;
      const next = primeCountProgress(job);
      expect(next).toBeGreaterThanOrEqual(progress);
      expect(next).toBeLessThan(1);
      progress = next;
    }
    expect(slices).toBeGreaterThan(3);
    expect(job.done).toBe(true);
    expect(primeCountProgress(job)).toBe(1);
    expect(job.survivors).toBe(50847534);
    // 31 622 is ⌊√10⁹⌋: the tables hold about 2√x numbers, and 3401 primes were used.
    expect(job.root).toBe(31622);
    expect(job.primesUsed).toBe(counts[31622]);
    // The predicted amount of work is within 15% of what was done.
    expect(job.work / job.estimatedWork).toBeGreaterThan(0.85);
    expect(job.work / job.estimatedWork).toBeLessThan(1.15);
  });

  it('records survivors that fall from x − 1 to π(x)', () => {
    const job = makePrimeCountJob(1e6);
    advancePrimeCountJob(job);
    const trace = job.trace;
    // After sieving by 2: the odd numbers from 3 to 999 999, and 2 itself.
    expect(trace[0]).toBe(2);
    expect(trace[1]).toBe(500000);
    for (let i = 3; i < trace.length; i += 2) expect(trace[i]).toBeLessThan(trace[i - 2]);
    // Each recorded value is a direct count of numbers that are prime or have no factor ≤ p.
    const flags = primeFlags(1e6);
    const least = new Uint32Array(1e6 + 1);
    for (let p = 2; p <= 1e6; p++) if (flags[p]) for (let m = p; m <= 1e6; m += p) if (!least[m]) least[m] = p;
    for (const i of [2, 10, trace.length - 2]) {
      const p = trace[i];
      let direct = 0;
      for (let n = 2; n <= 1e6; n++) if (least[n] === n || least[n] > p) direct++;
      expect(trace[i + 1]).toBe(direct);
    }
    expect(job.survivors).toBe(78498);
  });
});

describe('Chebyshev', () => {
  it('ψ(n) is the logarithm of lcm(1, …, n), exactly computed, for n ≤ 60', () => {
    const psi = chebyshevPsi(60);
    expect(lcmUpTo(10)).toBe(BigInt(2520));
    expect(lcmUpTo(20)).toBe(BigInt(232792560));
    for (let n = 1; n <= 60; n++) {
      // An independent lcm by Euclid's algorithm.
      let slow = BigInt(1);
      for (let m = 2; m <= n; m++) {
        let a = slow;
        let b = BigInt(m);
        while (b > BigInt(0)) [a, b] = [b, a % b];
        slow = (slow / a) * BigInt(m);
      }
      expect(lcmUpTo(n)).toBe(slow);
      expect(lnBigInt(slow)).toBeCloseTo(psi[n], 10);
      if (n <= 40) expect(Math.log(Number(slow))).toBeCloseTo(psi[n], 10);
    }
  });

  it('θ counts primes only, and ψ − θ is the prime powers, about √x', () => {
    const theta = chebyshevTheta(1e6);
    const psi = chebyshevPsi(1e6);
    expect(theta[10]).toBeCloseTo(Math.log(210), 12);
    // ψ(x) = θ(x) + θ(x^(1/2)) + θ(x^(1/3)) + …
    for (const x of [100, 5000, 1e6]) {
      let sum = 0;
      for (let k = 1; 2 ** k <= x; k++) {
        let r = Math.floor(Math.pow(x, 1 / k));
        while ((r + 1) ** k <= x) r++;
        while (r ** k > x) r--;
        sum += theta[r];
      }
      expect(psi[x]).toBeCloseTo(sum, 6);
    }
    expect((psi[1e6] - theta[1e6]) / 1000).toBeGreaterThan(0.9);
    expect((psi[1e6] - theta[1e6]) / 1000).toBeLessThan(1.2);
    // The prime number theorem in Chebyshev's form: ψ(x)/x is within 0.1% of 1 at a million.
    expect(Math.abs(psi[1e6] / 1e6 - 1)).toBeLessThan(1e-3);
  });

  it('π(x) ln x / x lies between Chebyshev’s constants from 96 098 to ten million', () => {
    expect(CHEBYSHEV_LOWER).toBeCloseTo(0.92129, 5);
    expect(CHEBYSHEV_UPPER).toBeCloseTo(1.10555, 5);
    let lastOutside = 0;
    let lowest = Infinity;
    for (let x = 1000; x <= LIMIT; x++) {
      const ratio = (counts[x] * Math.log(x)) / x;
      if (ratio >= CHEBYSHEV_UPPER) lastOutside = x;
      if (ratio < lowest) lowest = ratio;
    }
    // "Sufficiently large" matters: at 10⁴ the ratio is still 1.13.
    expect((counts[1e4] * Math.log(1e4)) / 1e4).toBeGreaterThan(1.13);
    expect(lastOutside).toBe(96097);
    expect(lowest).toBeGreaterThan(1.07);
  });

  it('counts matching leading digits', () => {
    expect(digitsCorrect(664918.4, 664579)).toBe(3);
    expect(digitsCorrect(664579.4, 664579)).toBe(6);
    expect(digitsCorrect(99.6, 100)).toBe(3);
    expect(digitsCorrect(5.1, 4)).toBe(0);
    expect(digitsCorrect(1001, 999)).toBe(0);
  });
});

describe('the error, scanned', () => {
  const columns: LogColumns = { from: 100, to: LIMIT, count: 600 };
  const scan = makeErrorScan(table, columns);
  advanceErrorScan(scan);

  it('steps li(n) to nine decimal places without summing the series', () => {
    const stepper = makeLiStepper(100);
    let worst = 0;
    for (let n = 101; n <= 200_000; n++) {
      stepLi(stepper);
      if (n % 997 === 0 || n === 65535) worst = Math.max(worst, Math.abs(stepper.value - li(n)));
    }
    expect(stepper.n).toBe(200_000);
    expect(worst).toBeLessThan(1e-9);
    expect(Math.abs(scan.stepper.value - li(LIMIT))).toBeLessThan(1e-8);
  });

  it('puts every x in a column, and every column holds an integer', () => {
    expect(columnOf(columns, 100)).toBe(0);
    expect(columnOf(columns, LIMIT)).toBe(599);
    expect(columnStart(columns, 0)).toBeCloseTo(100, 9);
    expect(columnStart(columns, 600)).toBeCloseTo(LIMIT, 3);
    expect(columnOf(columns, columnStart(columns, 300.5))).toBe(300);
    for (let c = 0; c < columns.count; c++) expect(Number.isFinite(scan.raw.min[c])).toBe(true);
  });

  it('agrees with the tables: π, ψ and the extremes of π − li', () => {
    expect(scan.done).toBe(true);
    expect(scan.pi).toBe(664579);
    const psi = chebyshevPsi(1e6);
    const partial = makeErrorScan(table, { from: 100, to: 1e6, count: 50 });
    advanceErrorScan(partial);
    expect(partial.psi).toBeCloseTo(psi[1e6], 6);
    // Direct extremes over the last column of the short scan.
    let min = Infinity;
    let max = -Infinity;
    for (let n = 2; n <= 1e6; n++) {
      if (columnOf(partial.columns, n) !== 49 || n <= 100) continue;
      const l = li(n);
      min = Math.min(min, counts[n - 1] - l);
      max = Math.max(max, counts[n] - l);
    }
    expect(partial.raw.min[49]).toBeCloseTo(min, 7);
    expect(partial.raw.max[49]).toBeCloseTo(max, 7);
  });

  it('gives the same envelope in slices as in one go', () => {
    const sliced = makeErrorScan(table, columns);
    let slices = 0;
    while (advanceErrorScan(sliced, 0)) slices++;
    expect(slices).toBeGreaterThan(100);
    expect(Array.from(sliced.normalised.min)).toEqual(Array.from(scan.normalised.min));
    expect(Array.from(sliced.runningMax)).toEqual(Array.from(scan.runningMax));
    expect(sliced.record).toEqual(scan.record);
  });

  it('waits for the sieve when the sieve is behind', () => {
    const slow = makePrimeTable(1e6);
    advancePrimeTable(slow, 0);
    const waiting = makeErrorScan(slow, { from: 100, to: 1e6, count: 100 });
    expect(advanceErrorScan(waiting)).toBe(true);
    expect(waiting.n).toBe(slow.sieved);
    advancePrimeTable(slow);
    expect(advanceErrorScan(waiting)).toBe(false);
    expect(waiting.pi).toBe(78498);
  });

  it('π(x) stays below li(x) from 100 to ten million, by at most 347', () => {
    expect(scan.highest.value).toBeLessThan(0);
    expect(scan.runningMax[599]).toBeGreaterThan(346);
    expect(scan.runningMax[599]).toBeLessThan(348);
    expect(counts[LIMIT] - li(LIMIT)).toBeCloseTo(-339.405, 2);
  });

  it('the normalised errors stay inside the ranges the chart displays', () => {
    let lo = Infinity;
    let hi = -Infinity;
    let psiLo = Infinity;
    let psiHi = -Infinity;
    for (let c = 0; c < columns.count; c++) {
      lo = Math.min(lo, scan.normalised.min[c]);
      hi = Math.max(hi, scan.normalised.max[c]);
      psiLo = Math.min(psiLo, scan.psiNormalised.min[c]);
      psiHi = Math.max(psiHi, scan.psiNormalised.max[c]);
    }
    expect(lo).toBeGreaterThan(NORMALISED_PI_RANGE[0]);
    expect(hi).toBeLessThan(NORMALISED_PI_RANGE[1]);
    expect(psiLo).toBeGreaterThan(NORMALISED_PSI_RANGE[0]);
    expect(psiHi).toBeLessThan(NORMALISED_PSI_RANGE[1]);
    // The record: (π − li) ln x/√x reaches −2.74 just below the prime 1423.
    expect(scan.record.at).toBe(1423);
    expect(scan.record.value).toBeCloseTo(-2.742, 3);
    expect(scan.record.value).toBeCloseTo(((counts[1422] - li(1423)) * Math.log(1423)) / Math.sqrt(1423), 9);
    // ψ(x) − x is centred on zero; π(x) − li(x), normalised, sits below −0.6 throughout.
    expect(psiLo).toBeLessThan(-0.5);
    expect(psiHi).toBeGreaterThan(0.5);
    expect(hi).toBeLessThan(-0.6);
  });

  it('Cramér’s model misses by the same order: within a factor of ten of the primes, and below √x', () => {
    const primesWorst = scan.runningMax[599];
    for (const seed of [1, 2, 3]) {
      const random = makeRandomScan(seed, columns);
      let slices = 0;
      while (advanceRandomScan(random, 0)) slices++;
      expect(slices).toBeGreaterThan(100);
      const worst = random.runningMax[599];
      expect(worst).toBeGreaterThan(primesWorst / 10);
      expect(worst).toBeLessThan(primesWorst * 10);
      expect(worst).toBeLessThan(Math.sqrt(LIMIT));
      // About 664 918 "primes", give or take a few standard deviations of √(x/ln x) ≈ 788.
      expect(Math.abs(random.count - li(LIMIT))).toBeLessThan(4 * Math.sqrt(LIMIT / Math.log(LIMIT)));
      // The fair coin beside it: its largest miss is of order √n as well.
      expect(random.coinRunningMax[599]).toBeGreaterThan(Math.sqrt(LIMIT) / 10);
      expect(random.coinRunningMax[599]).toBeLessThan(Math.sqrt(LIMIT) * 3);
      // The model's ψ misses by a few √x.
      expect(Math.abs(random.weighted - LIMIT) / Math.sqrt(LIMIT)).toBeLessThan(4 * Math.sqrt(Math.log(LIMIT)));
    }
  });

  it('is reproducible from its seed and replays the generator exactly', () => {
    const small: LogColumns = { from: 100, to: 20_000, count: 40 };
    const a = makeRandomScan(7, small);
    advanceRandomScan(a);
    const b = makeRandomScan(7, small);
    advanceRandomScan(b);
    expect(a.count).toBe(b.count);
    expect(Array.from(a.raw.min)).toEqual(Array.from(b.raw.min));
    const c = makeRandomScan(8, small);
    advanceRandomScan(c);
    expect(Array.from(c.raw.min)).not.toEqual(Array.from(a.raw.min));
    // The same draws made by hand.
    const rng = makeRng(7);
    let count = 1;
    for (let n = 3; n <= 100; n++) if (rng.uniform() < 1 / Math.log(n)) count++;
    let coin = 0;
    for (let n = 1; n <= 100; n++) coin += rng.uniform() < 0.5 ? 0.5 : -0.5;
    for (let n = 101; n <= 20_000; n++) {
      if (rng.uniform() * Math.log(n) < 1) count++;
      coin += rng.uniform() < 0.5 ? 0.5 : -0.5;
    }
    expect(a.count).toBe(count);
    expect(a.coin).toBe(coin);
  });
});
