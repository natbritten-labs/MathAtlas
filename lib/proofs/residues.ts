/**
 * Proof by cases over residues. An integer polynomial's value modulo m depends only on n modulo m,
 * so a claim about every integer n of the form "f(n) mod m is such-and-such" splits into exactly m
 * cases, one per residue, and a computer (or a patient person) can check them all.
 */

/** The least non-negative residue of n modulo m (m ≥ 1), correct for negative n too. */
export const mod = (n: number, m: number) => ((n % m) + m) % m;

/** r^k mod m by repeated multiplication; every intermediate stays below m², exact for m < 9 × 10⁷. */
function powMod(r: number, k: number, m: number): number {
  let acc = 1 % m;
  const base = mod(r, m);
  for (let i = 0; i < k; i++) acc = (acc * base) % m;
  return acc;
}

/** The table r ↦ r^k mod m for every residue r = 0, …, m − 1: one row per case. */
export function powerTable(m: number, k: number): number[] {
  return Array.from({ length: m }, (_, r) => powMod(r, k, m));
}

/** The distinct values r^k mod m takes, in increasing order. */
export function powerResidues(m: number, k: number): number[] {
  return [...new Set(powerTable(m, k))].sort((a, b) => a - b);
}

/**
 * The residues that cannot be k-th powers modulo m. Any integer leaving one of these remainders
 * is not a perfect k-th power, proved by checking m cases.
 */
export function excludedResidues(m: number, k: number): number[] {
  const hit = new Set(powerTable(m, k));
  return Array.from({ length: m }, (_, t) => t).filter((t) => !hit.has(t));
}

/**
 * The cases a proof by cases actually needs for squares: r and m − r have the same square, so the
 * residues 0, …, ⌊m/2⌋ are enough. Returns those representatives.
 */
export function squareCasesUpToSign(m: number): number[] {
  return Array.from({ length: Math.floor(m / 2) + 1 }, (_, r) => r);
}

/** The nonzero residues r with r² ≡ 0 (mod m); empty exactly when m is squarefree. */
export function nonzeroSquareRootsOfZero(m: number): number[] {
  const out: number[] = [];
  for (let r = 1; r < m; r++) if ((r * r) % m === 0) out.push(r);
  return out;
}

/** Whether m has no square factor other than 1. */
export function isSquarefree(m: number): boolean {
  for (let p = 2; p * p <= m; p++) if (m % (p * p) === 0) return false;
  return m >= 1;
}

/**
 * The residues modulo m reachable as a sum of `terms` squares, with how many of the m^terms
 * cases (ordered tuples of residues) land on each. Computed by repeated convolution, so the
 * m^terms cases are counted without being listed one by one.
 */
export function sumOfSquaresCases(m: number, terms: number): { counts: number[]; cases: number } {
  const squares = powerTable(m, 2);
  let counts: number[] = Array.from({ length: m }, (_, t) => (t === 0 ? 1 : 0));
  for (let k = 0; k < terms; k++) {
    const next = new Array<number>(m).fill(0);
    for (let a = 0; a < m; a++) {
      if (!counts[a]) continue;
      for (let r = 0; r < m; r++) next[(a + squares[r]) % m] += counts[a];
    }
    counts = next;
  }
  return { counts, cases: m ** terms };
}

/**
 * One way of writing n as a sum of `terms` squares of non-negative integers, x₁ ≥ x₂ ≥ …, found
 * by search, or null when there is none. n is capped by the caller; the search is a few thousand
 * steps for n up to 10⁴.
 */
export function representAsSquares(n: number, terms: number): number[] | null {
  if (n < 0 || !Number.isInteger(n)) return null;
  const search = (rest: number, left: number, max: number): number[] | null => {
    if (left === 0) return rest === 0 ? [] : null;
    if (rest > left * max * max) return null;
    for (let x = Math.min(max, Math.floor(Math.sqrt(rest))); x >= 0; x--) {
      const tail = search(rest - x * x, left - 1, x);
      if (tail) return [x, ...tail];
    }
    return null;
  };
  return search(n, terms, Math.floor(Math.sqrt(n)));
}

/* ---------------- Polynomial claims "d divides f(n) for every integer n" ---------------- */

/** A polynomial in n with integer coefficients, coefficient k of n^k at index k. */
export type IntPoly = bigint[];

const MAX_DEGREE = 30;
const MAX_COEFF_DIGITS = 12;

/**
 * Parse a polynomial in n typed as text, such as "n^5 - n" or "3n² + 2n + 1". Brackets are not
 * accepted, so n(n + 1) must be typed expanded, as n^2 + n. Returns the coefficients, or an error
 * message for the reader.
 */
export function parsePoly(text: string): { poly: IntPoly } | { error: string } {
  const SUP: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  const cleaned = text
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => '^' + [...s].map((c) => SUP[c]).join(''))
    .replace(/[−–]/g, '-')
    .replace(/\*/g, '')
    .replace(/\s+/g, '')
    .replace(/x/g, 'n');
  if (!cleaned) return { error: 'Type a polynomial in n, such as n^3 - n.' };
  if (!/^[-+0-9n^]+$/.test(cleaned)) return { error: 'Use only n, whole numbers, +, − and powers such as n^3 (no brackets or fractions).' };
  const terms = cleaned.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join('') !== cleaned) return { error: 'Each + or − must be followed by a term.' };
  const coeffs: bigint[] = [];
  for (const term of terms) {
    const m = /^([+-]?)(\d*)(n(?:\^(\d+))?)?$/.exec(term);
    if (!m || (m[2] === '' && !m[3])) return { error: `Could not read the term “${term}”.` };
    if (m[2].length > MAX_COEFF_DIGITS) return { error: `Coefficients are capped at ${MAX_COEFF_DIGITS} digits.` };
    const degree = m[3] ? (m[4] !== undefined ? Number(m[4]) : 1) : 0;
    if (degree > MAX_DEGREE) return { error: `Degrees are capped at ${MAX_DEGREE}.` };
    const size = m[2] === '' ? BigInt(1) : BigInt(m[2]);
    const c = m[1] === '-' ? -size : size;
    while (coeffs.length <= degree) coeffs.push(BigInt(0));
    coeffs[degree] += c;
  }
  while (coeffs.length > 1 && coeffs[coeffs.length - 1] === BigInt(0)) coeffs.pop();
  return { poly: coeffs };
}

/** f(r) mod d by Horner's rule with every step reduced, exact for d up to 9 × 10⁷. */
export function evalPolyMod(poly: IntPoly, r: number, d: number): number {
  const D = BigInt(d);
  const coeffs = poly.map((c) => Number(((c % D) + D) % D));
  let acc = 0;
  for (let k = coeffs.length - 1; k >= 0; k--) acc = (acc * r + coeffs[k]) % d;
  return acc;
}

/** f(n) exactly, for showing a counterexample at a residue. */
export function evalPoly(poly: IntPoly, n: bigint): bigint {
  let acc = BigInt(0);
  for (let k = poly.length - 1; k >= 0; k--) acc = acc * n + poly[k];
  return acc;
}

/** Pretty-print a polynomial with Unicode exponents, highest degree first. */
export function formatPoly(poly: IntPoly): string {
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = (k: number) => [...String(k)].map((c) => SUP[Number(c)]).join('');
  const parts: string[] = [];
  for (let k = poly.length - 1; k >= 0; k--) {
    const c = poly[k];
    if (c === BigInt(0)) continue;
    const size = c < BigInt(0) ? -c : c;
    const body = k === 0 ? String(size) : `${size === BigInt(1) ? '' : size}n${k > 1 ? sup(k) : ''}`;
    parts.push(parts.length === 0 ? (c < BigInt(0) ? `−${body}` : body) : `${c < BigInt(0) ? ' − ' : ' + '}${body}`);
  }
  return parts.length ? parts.join('') : '0';
}

export const MAX_MODULUS = 1_000_000;

/** Progress of a residue-by-residue check of "d | f(n) for every n", run in chunks. */
export interface DivisibilityCheck {
  /** Residues checked so far, 0 … checked − 1. */
  checked: number;
  d: number;
  /** The first residue r with f(r) ≢ 0 (mod d), if one has been found. */
  failure: number | null;
  done: boolean;
}

export function startDivisibilityCheck(d: number): DivisibilityCheck {
  return { checked: 0, d, failure: null, done: false };
}

/** Check up to `budget` more residues; stops at the first failure. */
export function continueDivisibilityCheck(poly: IntPoly, state: DivisibilityCheck, budget: number): DivisibilityCheck {
  if (state.done) return state;
  const D = BigInt(state.d);
  const coeffs = poly.map((c) => Number(((c % D) + D) % D));
  const end = Math.min(state.d, state.checked + budget);
  for (let r = state.checked; r < end; r++) {
    let acc = 0;
    for (let k = coeffs.length - 1; k >= 0; k--) acc = (acc * r + coeffs[k]) % state.d;
    if (acc !== 0) return { ...state, checked: r + 1, failure: r, done: true };
  }
  return { ...state, checked: end, done: end >= state.d };
}

/** The whole check at once, for tests and small moduli. */
export function checkDivisibility(poly: IntPoly, d: number): DivisibilityCheck {
  return continueDivisibilityCheck(poly, startDivisibilityCheck(d), d);
}

/**
 * The largest d dividing f(n) for every integer n, i.e. the gcd of all the values f(n). For an
 * integer polynomial of degree k it is the gcd of f(0), f(1), …, f(k), since every value is an
 * integer combination of those (the forward-difference basis).
 */
export function fixedDivisor(poly: IntPoly): bigint {
  const gcd = (a: bigint, b: bigint): bigint => {
    a = a < BigInt(0) ? -a : a;
    b = b < BigInt(0) ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a;
  };
  let g = BigInt(0);
  for (let n = 0; n < poly.length; n++) g = gcd(g, evalPoly(poly, BigInt(n)));
  return g;
}
