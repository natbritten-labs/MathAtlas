/**
 * Error-correcting codes: Hamming(7,4) and a small Reed-Solomon over GF(p).
 *
 * Hamming(7,4): 4 data bits → 7 codeword bits with 3 parity bits.
 *   Bit positions are 1..7. Positions that are powers of two (1, 2, 4) are
 *   parity bits; the rest (3, 5, 6, 7) carry data. Parity bit at position
 *   2^j covers every position whose binary index has bit j set. After
 *   transmission, the syndrome (which parity checks fail, read in binary)
 *   is the bit position of the single error — flip it to correct.
 *
 *   Minimum distance d_min = 3, so Hamming(7,4) detects up to 2 errors and
 *   corrects 1 error. It is not MDS (the Singleton bound k + d ≤ n + 1 gives
 *   4 + 3 = 7 < 8), but it is perfect: it meets the Hamming sphere-packing
 *   bound exactly, since 2^4 * (1 + 7) = 2^7.
 *
 * Reed-Solomon over GF(p): k data symbols (mod p) define a polynomial of
 *   degree < k by treating them as coefficients. The encoder evaluates
 *   that polynomial at n distinct points x_1,...,x_n in {0,1,...,p-1}.
 *   The receiver gets n possibly corrupted symbols. Any k uncorrupted
 *   evaluations recover the polynomial via Lagrange interpolation, so
 *   up to t = floor((n - k) / 2) symbol errors can be corrected via
 *   majority decoding over (n choose k) interpolations.
 *
 *   This implementation uses brute-force decoding (try every k-subset),
 *   which costs O(C(n,k) * nk) interpolation work - exponential in n when
 *   k grows with n, but fine for the small parameters used in the demo.
 */

// =====================================================================
// Hamming(7,4)
// =====================================================================

interface HammingResult {
  /** 7-bit codeword in transmitted order, indices 0..6 = positions 1..7. */
  codeword: number[];
  /** The 3 parity bits, in order p1 (pos 1), p2 (pos 2), p4 (pos 4). */
  parities: [number, number, number];
}

interface HammingDecode {
  /** The (possibly corrupted) received word, length 7. */
  received: number[];
  /** Per-parity check: 0 if parity holds, 1 if it fails. (s1, s2, s4) */
  syndromeBits: [number, number, number];
  /** Syndrome as an integer 0..7. 0 means no detected error. */
  syndrome: number;
  /** Position 1..7 of the bit to flip, or 0 if no error detected. */
  errorPosition: number;
  /** Corrected codeword (length 7). */
  corrected: number[];
  /** Recovered 4 data bits in order d3, d5, d6, d7 (positions 3, 5, 6, 7). */
  data: number[];
}

/**
 * Encode 4 data bits as a Hamming(7,4) codeword.
 * Input order matches positions 3, 5, 6, 7 in the codeword.
 */
export function hammingEncode(data: number[]): HammingResult {
  if (data.length !== 4) throw new Error('Hamming(7,4) needs 4 data bits');
  const [d3, d5, d6, d7] = data.map((b) => (b ? 1 : 0));
  // Parity definitions cover positions whose index has the corresponding bit set.
  // p1 covers positions 3, 5, 7 (bit 0 of binary index)
  // p2 covers positions 3, 6, 7 (bit 1)
  // p4 covers positions 5, 6, 7 (bit 2)
  const p1 = d3 ^ d5 ^ d7;
  const p2 = d3 ^ d6 ^ d7;
  const p4 = d5 ^ d6 ^ d7;
  // Codeword in transmitted order: position 1..7 → indices 0..6
  const codeword = [p1, p2, d3, p4, d5, d6, d7];
  return { codeword, parities: [p1, p2, p4] };
}

/**
 * Decode a (possibly corrupted) 7-bit Hamming codeword. Identifies and
 * corrects a single-bit error. If two errors occurred, decoding will
 * "correct" the wrong bit silently — that is the standard limitation
 * of a 1-error-correcting code.
 */
export function hammingDecode(received: number[]): HammingDecode {
  if (received.length !== 7) throw new Error('Hamming(7,4) needs 7 bits');
  const r = received.map((b) => (b ? 1 : 0));
  // Recompute the parity checks. Index 0 = position 1.
  const s1 = r[0] ^ r[2] ^ r[4] ^ r[6]; // positions 1,3,5,7
  const s2 = r[1] ^ r[2] ^ r[5] ^ r[6]; // positions 2,3,6,7
  const s4 = r[3] ^ r[4] ^ r[5] ^ r[6]; // positions 4,5,6,7
  const syndrome = s1 + 2 * s2 + 4 * s4;
  const corrected = r.slice();
  if (syndrome >= 1 && syndrome <= 7) {
    corrected[syndrome - 1] ^= 1;
  }
  // Data bits live at positions 3, 5, 6, 7 (indices 2, 4, 5, 6).
  const data = [corrected[2], corrected[4], corrected[5], corrected[6]];
  return {
    received: r,
    syndromeBits: [s1, s2, s4],
    syndrome,
    errorPosition: syndrome,
    corrected,
    data,
  };
}

/** Hamming distance between two equal-length bit arrays. */
export function hammingDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error('length mismatch');
  let d = 0;
  for (let i = 0; i < a.length; i++) if ((a[i] & 1) !== (b[i] & 1)) d++;
  return d;
}

// =====================================================================
// Repetition code utilities (used by the decoding-spheres demo)
// =====================================================================

/** All 2^n binary words of length n in lexicographic order. */
export function allBinaryWords(n: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < 1 << n; i++) {
    const w: number[] = [];
    for (let j = n - 1; j >= 0; j--) w.push((i >> j) & 1);
    out.push(w);
  }
  return out;
}

/**
 * For a codebook of binary codewords, return the index of the nearest
 * codeword to `word` (ties broken by lower index). Returns the
 * Hamming distance as well.
 */
export function nearestCodeword(
  word: number[],
  codebook: number[][]
): { index: number; distance: number } {
  let bestIdx = 0;
  let bestD = Infinity;
  for (let i = 0; i < codebook.length; i++) {
    const d = hammingDistance(word, codebook[i]);
    if (d < bestD) {
      bestD = d;
      bestIdx = i;
    }
  }
  return { index: bestIdx, distance: bestD };
}

/**
 * Minimum distance of a codebook: the smallest Hamming distance between
 * any two distinct codewords. Determines how many errors the code can
 * detect (d - 1) and correct (floor((d - 1) / 2)).
 */
export function minimumDistance(codebook: number[][]): number {
  let m = Infinity;
  for (let i = 0; i < codebook.length; i++) {
    for (let j = i + 1; j < codebook.length; j++) {
      const d = hammingDistance(codebook[i], codebook[j]);
      if (d < m) m = d;
    }
  }
  return Number.isFinite(m) ? m : 0;
}

// =====================================================================
// Reed-Solomon over GF(p), small prime p
// =====================================================================

/** Modular reduction with non-negative result. */
function mod(a: number, p: number): number {
  const r = a % p;
  return r < 0 ? r + p : r;
}

/** Modular inverse via extended Euclidean (assumes p prime, a not 0 mod p). */
function modInverse(a: number, p: number): number {
  let [t, newT] = [0, 1];
  let [r, newR] = [p, mod(a, p)];
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1) throw new Error(`${a} not invertible mod ${p}`);
  return mod(t, p);
}

/**
 * Evaluate a polynomial with coefficients [a_0, a_1, ..., a_{k-1}] at x,
 * all arithmetic mod p. (a_0 + a_1 x + a_2 x^2 + ...)
 */
export function polyEval(coeffs: number[], x: number, p: number): number {
  // Horner's method
  let acc = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    acc = mod(acc * x + coeffs[i], p);
  }
  return acc;
}

/**
 * Lagrange interpolate the unique polynomial of degree < points.length
 * that passes through all (x_i, y_i). Returns coefficients mod p in
 * the same convention as polyEval (constant term first).
 */
function lagrangeInterpolate(
  xs: number[],
  ys: number[],
  p: number
): number[] {
  const k = xs.length;
  // result polynomial as coefficient array of length k
  const result: number[] = new Array(k).fill(0);
  for (let i = 0; i < k; i++) {
    // Build the i-th basis polynomial L_i(x) = prod_{j != i} (x - x_j) / (x_i - x_j)
    // as a degree-(k-1) polynomial over GF(p).
    let basis: number[] = [1]; // polynomial "1"
    let denom = 1;
    for (let j = 0; j < k; j++) {
      if (j === i) continue;
      // Multiply basis by (x - x_j): new polynomial of degree +1
      const next: number[] = new Array(basis.length + 1).fill(0);
      for (let t = 0; t < basis.length; t++) {
        next[t] = mod(next[t] - basis[t] * xs[j], p);
        next[t + 1] = mod(next[t + 1] + basis[t], p);
      }
      basis = next;
      denom = mod(denom * mod(xs[i] - xs[j], p), p);
    }
    const inv = modInverse(denom, p);
    const scale = mod(ys[i] * inv, p);
    for (let t = 0; t < basis.length; t++) {
      result[t] = mod(result[t] + basis[t] * scale, p);
    }
  }
  return result;
}

interface ReedSolomonEncoded {
  /** The data-as-polynomial coefficients, length k (constant-term first). */
  coeffs: number[];
  /** Evaluation points x_1,...,x_n in GF(p). */
  xs: number[];
  /** Codeword: y_i = poly(x_i) mod p, length n. */
  ys: number[];
  /** The prime field. */
  p: number;
}

/**
 * Encode k data symbols as a Reed-Solomon codeword of length n over GF(p).
 * Requires n <= p (so we have n distinct evaluation points) and k <= n.
 * Evaluation points are 0, 1, 2, ..., n-1 by convention.
 */
export function reedSolomonEncode(
  data: number[],
  n: number,
  p: number
): ReedSolomonEncoded {
  if (data.length > n) throw new Error('k cannot exceed n');
  if (n > p) throw new Error('need n <= p so evaluation points are distinct');
  const coeffs = data.map((d) => mod(d, p));
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < n; i++) {
    xs.push(i);
    ys.push(polyEval(coeffs, i, p));
  }
  return { coeffs, xs, ys, p };
}

interface ReedSolomonDecode {
  /** Recovered polynomial coefficients (length k), or null if decoding failed. */
  coeffs: number[] | null;
  /** Indices in `received` flagged as errors (those that disagree with the chosen polynomial). */
  errorIndices: number[];
  /** True if a unique majority polynomial was found. */
  success: boolean;
  /** Number of agreement votes for the chosen polynomial. */
  agreement: number;
}

/**
 * Brute-force Reed-Solomon decoding: try every k-subset of received points,
 * interpolate, and pick the polynomial that agrees with the most received
 * symbols. Corrects up to floor((n - k) / 2) symbol errors. For the small
 * parameters used here this is fast enough.
 */
export function reedSolomonDecode(
  received: number[],
  xs: number[],
  k: number,
  p: number
): ReedSolomonDecode {
  const n = received.length;
  if (xs.length !== n) throw new Error('xs and received length mismatch');
  if (k > n) throw new Error('k cannot exceed n');

  // Tally votes per polynomial (keyed by serialized coefficient string).
  const votes = new Map<string, { coeffs: number[]; agree: number }>();

  // Iterate over k-subsets of indices.
  const indices = Array.from({ length: n }, (_, i) => i);
  const subsets = kSubsets(indices, k);
  for (const subset of subsets) {
    const subXs = subset.map((i) => xs[i]);
    const subYs = subset.map((i) => received[i]);
    let coeffs: number[];
    try {
      coeffs = lagrangeInterpolate(subXs, subYs, p);
    } catch {
      continue;
    }
    // Count agreement.
    let agree = 0;
    for (let i = 0; i < n; i++) {
      if (mod(polyEval(coeffs, xs[i], p) - received[i], p) === 0) agree++;
    }
    const key = coeffs.join(',');
    const cur = votes.get(key);
    if (!cur || agree > cur.agree) votes.set(key, { coeffs, agree });
  }

  // Pick best.
  let best: { coeffs: number[]; agree: number } | null = null;
  for (const v of votes.values()) {
    if (!best || v.agree > best.agree) best = v;
  }
  if (!best) {
    return { coeffs: null, errorIndices: [], success: false, agreement: 0 };
  }
  // For correction guarantee we need agreement >= n - t where t = floor((n - k) / 2).
  const t = Math.floor((n - k) / 2);
  const success = best.agree >= n - t;
  const errorIndices: number[] = [];
  for (let i = 0; i < n; i++) {
    if (mod(polyEval(best.coeffs, xs[i], p) - received[i], p) !== 0) {
      errorIndices.push(i);
    }
  }
  return {
    coeffs: best.coeffs,
    errorIndices,
    success,
    agreement: best.agree,
  };
}

/** All k-subsets of `arr`, each returned as an array of length k. */
function kSubsets<T>(arr: T[], k: number): T[][] {
  const out: T[][] = [];
  const n = arr.length;
  const idx: number[] = Array.from({ length: k }, (_, i) => i);
  if (k === 0) return [[]];
  if (k > n) return [];
  while (true) {
    out.push(idx.map((i) => arr[i]));
    // Increment to next combination.
    let i = k - 1;
    while (i >= 0 && idx[i] === n - k + i) i--;
    if (i < 0) break;
    idx[i]++;
    for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
  }
  return out;
}

/**
 * Singleton bound: for any (n, k, d) code over an alphabet of any size,
 * k + d ≤ n + 1. Codes that meet the bound (d = n - k + 1) are called
 * MDS codes. Reed-Solomon codes are MDS.
 */
export function singletonMaxDistance(n: number, k: number): number {
  return n - k + 1;
}

