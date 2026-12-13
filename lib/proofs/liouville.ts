/**
 * The Liouville and Mertens summatory functions, computed by a segmented sieve so the browser can
 * run them in chunks as far as the reader is willing to wait.
 *
 *  λ(n) = (−1)^Ω(n), where Ω(n) counts prime factors with repetition.  L(n) = λ(1) + … + λ(n).
 *  μ(n) = λ(n) if n is squarefree, else 0.                               M(n) = μ(1) + … + μ(n).
 *
 * Pólya (1919) asked whether L(n) ≤ 0 for every n ≥ 2. Haselgrove (1958) proved that it fails
 * somewhere; Lehman (1960) found the counterexample 906,180,359; Tanaka (1980) found the
 * smallest, 906,150,257. Sources: C. B. Haselgrove, “A disproof of a conjecture of Pólya”,
 * Mathematika 5 (1958) 141–145; M. Tanaka, “A numerical investigation on cumulative sum of the
 * Liouville function”, Tokyo J. Math. 3 (1980) 187–189. Values of L(n) are OEIS A002819 and
 * L(10ᵏ) is A090410; M(10ᵏ) is A084237.
 *
 * The Mertens conjecture |M(n)| < √n was disproved by A. M. Odlyzko and H. J. J. te Riele,
 * “Disproof of the Mertens conjecture”, J. reine angew. Math. 357 (1985) 138–160, without an
 * explicit counterexample; none is known.
 *
 * Each segment is sieved with the primes up to √(limit): for every prime power pᵉ dividing n the
 * sieve multiplies a running product by p and flips the parity of Ω. If the product falls short
 * of n, the rest is one prime larger than √n, which flips the parity once more.
 */

/** The furthest the sieve will go. */
const SIEVE_CAP = 1_000_000_000;

/** The smallest n ≥ 2 with L(n) > 0 (Tanaka 1980). */
export const POLYA_FIRST_COUNTEREXAMPLE = 906_150_257;

interface SummatoryState {
  /** Every n up to and including this has been processed. */
  n: number;
  L: number;
  M: number;
  /** The largest L(n) seen for n ≥ 2, and where. */
  maxL: number;
  maxLAt: number;
  /** The first n ≥ 2 with L(n) > 0, if reached. */
  firstPositive: number | null;
  /** The largest |M(n)|/√n seen, and where. */
  maxMertensRatio: number;
  maxMertensAt: number;
}

/** Primes up to `limit` by the sieve of Eratosthenes. */
export function primesUpTo(limit: number): number[] {
  const n = Math.max(1, Math.floor(limit));
  const composite = new Uint8Array(n + 1);
  const out: number[] = [];
  for (let p = 2; p <= n; p++) {
    if (composite[p]) continue;
    out.push(p);
    for (let q = p * p; q <= n; q += p) composite[q] = 1;
  }
  return out;
}

/** Called for every n processed, with L(n) and M(n). */
export type SummatoryVisitor = (n: number, L: number, M: number) => void;

/** A stretch [from, to] of n split into equal buckets, each recording the range of L and M. */
export interface SampleWindow {
  from: number;
  to: number;
  minL: Float64Array;
  maxL: Float64Array;
  minM: Float64Array;
  maxM: Float64Array;
  /** Buckets that have received at least one n. */
  filled: number;
}

function makeWindow(from: number, to: number, buckets: number): SampleWindow {
  const b = Math.max(1, Math.floor(buckets));
  return {
    from,
    to,
    minL: new Float64Array(b).fill(Number.MAX_VALUE),
    maxL: new Float64Array(b).fill(-Number.MAX_VALUE),
    minM: new Float64Array(b).fill(Number.MAX_VALUE),
    maxM: new Float64Array(b).fill(-Number.MAX_VALUE),
    filled: 0,
  };
}

/**
 * A sieve that walks n = 1, 2, 3, … up to `limit` (capped at SIEVE_CAP), one segment per call of
 * `step`. Memory stays at a few megabytes whatever the limit.
 */
export function createSummatorySieve(limit: number, segmentSize = 1 << 17, windows: { from: number; to: number; buckets: number }[] = []) {
  const target = Math.max(1, Math.min(SIEVE_CAP, Math.floor(Number.isFinite(limit) ? limit : 1)));
  const primes = primesUpTo(Math.floor(Math.sqrt(target)) + 1);
  const size = Math.max(16, Math.floor(segmentSize));
  const prod = new Float64Array(size);
  const parity = new Uint8Array(size);
  const squarefree = new Uint8Array(size);
  const state: SummatoryState = { n: 0, L: 0, M: 0, maxL: -Number.MAX_SAFE_INTEGER, maxLAt: 0, firstPositive: null, maxMertensRatio: 0, maxMertensAt: 1 };

  const samples = windows.map((w) => makeWindow(Math.max(1, w.from), Math.max(w.from, w.to), w.buckets));

  /** Process the next segment. Returns false once the limit has been reached. */
  function step(visit?: SummatoryVisitor): boolean {
    if (state.n >= target) return false;
    const lo = state.n + 1;
    const hi = Math.min(target, lo + size - 1);
    const len = hi - lo + 1;
    prod.fill(1, 0, len);
    parity.fill(0, 0, len);
    squarefree.fill(1, 0, len);
    for (const p of primes) {
      if (p * p > hi) break;
      let pe = p;
      let e = 1;
      while (pe <= hi) {
        const start = Math.ceil(lo / pe) * pe;
        for (let m = start - lo; m < len; m += pe) {
          prod[m] *= p;
          parity[m] ^= 1;
          if (e > 1) squarefree[m] = 0;
        }
        pe *= p;
        e++;
      }
    }
    let { L, M } = state;
    for (let m = 0; m < len; m++) {
      const n = lo + m;
      let odd = parity[m];
      if (prod[m] !== n) odd ^= 1;
      const lambda = odd ? -1 : 1;
      L += lambda;
      if (squarefree[m]) M += lambda;
      if (n >= 2 && L > state.maxL) {
        state.maxL = L;
        state.maxLAt = n;
        if (L > 0 && state.firstPositive === null) state.firstPositive = n;
      }
      const ratio = Math.abs(M) / Math.sqrt(n);
      if (n >= 2 && ratio > state.maxMertensRatio) {
        state.maxMertensRatio = ratio;
        state.maxMertensAt = n;
      }
      visit?.(n, L, M);
      for (const w of samples) {
        if (n < w.from || n > w.to) continue;
        const k = Math.min(w.minL.length - 1, Math.floor(((n - w.from) * w.minL.length) / (w.to - w.from + 1)));
        if (L < w.minL[k]) w.minL[k] = L;
        if (L > w.maxL[k]) w.maxL[k] = L;
        if (M < w.minM[k]) w.minM[k] = M;
        if (M > w.maxM[k]) w.maxM[k] = M;
        if (k + 1 > w.filled) w.filled = k + 1;
      }
    }

    state.L = L;
    state.M = M;
    state.n = hi;
    return hi < target;
  }

  return { target, state: state as Readonly<SummatoryState>, samples: samples as readonly SampleWindow[], step };
}

/** L(n) and M(n) for every n from 0 to `limit`, for tests and small tables. */
export function summatoryTable(limit: number): { L: number[]; M: number[] } {
  const L = [0];
  const M = [0];
  const sieve = createSummatorySieve(limit, 4096);
  while (sieve.step((_, l, m) => (L.push(l), M.push(m)))) {
    /* keep stepping */
  }
  return { L, M };
}
