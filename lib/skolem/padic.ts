/**
 * The p-adic proof of the Skolem–Mahler–Lech theorem, computed.
 *
 * Pick an odd prime p not dividing a_k. The companion matrix M is invertible mod p, so Mᵀ ≡ I mod p
 * for some period T. On each residue class n = r + Tx the sequence becomes
 *   f_r(x) = u(r + Tx) = e·Mʳ·(I + pB)ˣ·v,
 * and the j-th finite difference of f_r at 0 is e·Mʳ·(Mᵀ − I)ʲ·v, divisible by pʲ. Writing f_r as a
 * Mahler series Σ Δʲf_r(0)·C(x, j) and expanding the binomials C(x, j) = x(x − 1)⋯(x − j + 1)/j!
 * with Stirling numbers of the first kind turns it into a power series Σ aᵢxⁱ whose coefficients tend
 * to 0 p-adically (v_p(Δʲf/j!) ≥ j − (j − 1)/(p − 1)). So f_r extends to an analytic function on ℤ_p.
 *
 * Strassmann’s theorem (1928): if N is the largest index with |a_N|_p maximal, f_r has at most N
 * zeros in ℤ_p. Every class therefore holds finitely many zeros unless f_r is identically zero, which
 * is the Skolem–Mahler–Lech theorem. The count is explicit; where the zeros are is not, because a
 * p-adic zero need not be a natural number.
 *
 * Exactness: the series is truncated after J differences. The neglected terms contribute only to
 * valuations of at least G(J) = (J + 1) − ⌊J/(p − 1)⌋, so any coefficient whose computed valuation is
 * below G(J) is known exactly, and the Strassmann index is certified once the smallest valuation is
 * below G(J). Everything is BigInt.
 */
import { ONE, ZERO, mod, valuation } from './bigint';
import { type Recurrence, negativeZeros, nthTerm, order, terms, zerosOf } from './recurrence';

/** Small odd primes offered by the demos. */
export const PADIC_PRIMES: readonly number[] = [3, 5, 7, 11, 13, 17, 19, 23];

/** Can p be used for this recurrence? It must be odd and must not divide a_k. */
export function primeUsable(rec: Recurrence, p: number): boolean {
  const ak = rec.coeffs[order(rec) - 1];
  return p > 2 && ak % BigInt(p) !== ZERO;
}

/**
 * The period T: the least T ≥ 1 with Mᵀ ≡ I (mod p). Since M is a companion matrix this is the order
 * of x in (ℤ/p)[x]/(P(x)). Returns null if p divides a_k or the period exceeds `cap`.
 */
export function periodModP(rec: Recurrence, p: number, cap = 2_000_000): number | null {
  if (!primeUsable(rec, p)) return null;
  const k = order(rec);
  const a = rec.coeffs.map((c) => Number(mod(c, BigInt(p))));
  // Represent x^n mod P as a vector of k residues (constant term first). x^k ≡ a₁x^(k−1) + … + a_k.
  let v = new Array<number>(k).fill(0);
  if (k === 1) {
    // x ≡ a₁: the order of a₁ mod p.
    let x = a[0] % p;
    for (let t = 1; t <= cap; t++) {
      if (x === 1) return t;
      x = (x * a[0]) % p;
    }
    return null;
  }
  v[1] = 1; // x¹
  for (let t = 1; t <= cap; t++) {
    if (v[0] === 1 && v.every((c, i) => i === 0 || c === 0)) return t;
    // Multiply by x.
    const top = v[k - 1];
    const next = new Array<number>(k);
    next[0] = (top * a[k - 1]) % p;
    for (let i = 1; i < k; i++) next[i] = (v[i - 1] + top * a[k - 1 - i]) % p;
    v = next;
  }
  return null;
}

const stirlingCache: bigint[][] = [[ONE]];

/** Signed Stirling numbers of the first kind s(j, i): x(x − 1)⋯(x − j + 1) = Σ s(j, i)xⁱ. */
function stirlingRow(j: number): bigint[] {
  while (stirlingCache.length <= j) {
    const n = stirlingCache.length - 1;
    const prev = stirlingCache[n];
    const row = new Array<bigint>(n + 2).fill(ZERO);
    // (x)_{n+1} = (x)_n · (x − n)
    for (let i = 0; i <= n; i++) {
      row[i + 1] += prev[i];
      row[i] -= BigInt(n) * prev[i];
    }
    stirlingCache.push(row);
  }
  return stirlingCache[j];
}

function factorial(n: number): bigint {
  let f = ONE;
  for (let i = 2; i <= n; i++) f *= BigInt(i);
  return f;
}

/** G(J): every coefficient’s truncation error, and every coefficient past J, has valuation at least this. */
export const precisionFloor = (J: number, p: number): number => J + 1 - Math.floor(J / (p - 1));

export interface ClassSeries {
  p: number;
  T: number;
  r: number;
  J: number;
  /** J!·aᵢ for i = 0…J, exact integers (the series truncated after J differences). */
  scaled: bigint[];
  /** v_p(J!). */
  shift: number;
  /** v_p(aᵢ) where it is certain (below the precision floor), else null. */
  valuations: (number | null)[];
  floor: number;
  /** True when f_r vanishes identically on the class. */
  identicallyZero: boolean;
  /** Valuations of the finite differences Δʲf_r(0): each is at least j. */
  differenceValuations: number[];
}

/**
 * The power series of f_r(x) = u(r + Tx) on ℤ_p, truncated after J differences. `values[n]` must
 * hold u(n), exactly or modulo p^(J+1) (which is all the precision the result uses), for n up to
 * r + T·J. Whether the class vanishes identically is decided exactly by the caller.
 */
export function classSeries(values: readonly bigint[], p: number, T: number, r: number, J: number, identicallyZero = false): ClassSeries {
  const P = BigInt(p);
  const f: bigint[] = [];
  for (let x = 0; x <= J; x++) f.push(values[r + T * x]);
  const d: bigint[] = [];
  let row = f.slice();
  for (let j = 0; j <= J; j++) {
    d.push(row[0]);
    row = row.slice(1).map((v, i) => v - row[i]);
  }
  const JF = factorial(J);
  const scaled: bigint[] = new Array(J + 1).fill(ZERO);
  for (let j = 0; j <= J; j++) {
    if (d[j] === ZERO) continue;
    const s = stirlingRow(j);
    const w = d[j] * (JF / factorial(j));
    for (let i = 0; i <= j; i++) if (s[i] !== ZERO) scaled[i] += w * s[i];
  }
  const shift = valuation(JF, P);
  const floor = precisionFloor(J, p);
  const valuations = scaled.map((c) => {
    if (c === ZERO) return null;
    const v = valuation(c, P) - shift;
    return v < floor ? v : null;
  });
  return {
    p,
    T,
    r,
    J,
    scaled,
    shift,
    valuations,
    floor,
    identicallyZero,
    differenceValuations: d.map((x) => Math.min(valuation(x, P), J + 1)),
  };
}

export interface StrassmannResult {
  /** At most this many zeros in ℤ_p; null when not certified at this precision. */
  bound: number | null;
  /** The smallest coefficient valuation. */
  minValuation: number | null;
  certified: boolean;
}

/** Strassmann’s bound from a class series: the last index where the minimum valuation is attained. */
export function strassmann(series: ClassSeries): StrassmannResult {
  if (series.identicallyZero) return { bound: null, minValuation: null, certified: false };
  let mu = Infinity;
  for (const v of series.valuations) if (v !== null && v < mu) mu = v;
  if (!Number.isFinite(mu) || mu >= series.floor) return { bound: null, minValuation: null, certified: false };
  let N = 0;
  series.valuations.forEach((v, i) => {
    if (v === mu) N = i;
  });
  return { bound: N, minValuation: mu, certified: true };
}

/** u(0), …, u(count − 1) modulo m, in BigInt (m may exceed 2⁵³). */
export function termsMod(rec: Recurrence, count: number, m: bigint): bigint[] {
  const k = order(rec);
  const a = rec.coeffs.map((c) => mod(c, m));
  const out = rec.init.slice(0, Math.min(k, count)).map((c) => mod(c, m));
  while (out.length < count) {
    let s = ZERO;
    for (let i = 0; i < k; i++) s += a[i] * out[out.length - 1 - i];
    out.push(s % m);
  }
  return out;
}

/** The period of u(n) mod q: the least P with the state vector at P equal to the state at 0. Needs q ∤ a_k. */
export function periodModQ(rec: Recurrence, q: number, cap = 200_000): number | null {
  const k = order(rec);
  const Q = BigInt(q);
  if (q < 2 || gcdBig(rec.coeffs[k - 1], Q) !== ONE) return null;
  const a = rec.coeffs.map((c) => Number(mod(c, Q)));
  const start = rec.init.map((c) => Number(mod(c, Q)));
  const st = start.slice();
  for (let t = 1; t <= cap; t++) {
    let next = 0;
    for (let i = 0; i < k; i++) next = (next + a[i] * st[k - 1 - i]) % q;
    for (let i = 0; i < k - 1; i++) st[i] = st[i + 1];
    st[k - 1] = next;
    if (st.every((v, i) => v === start[i])) return t;
  }
  return null;
}

export type ClassStatus = 'excluded' | 'vanishing' | 'closed' | 'open';

export interface ClassReport {
  /** The residue: the class is n ≡ r (mod L). */
  r: number;
  status: ClassStatus;
  /** Zeros found by exact search in this class. */
  zeros: number[];
  /** Strassmann’s bound for the class, when computed and certified. */
  bound: number | null;
  /** The class series, when the p-adic argument was run on it. */
  series: ClassSeries | null;
}

export interface PadicAnalysis {
  p: number;
  /** The second modulus, if one was used to rule classes out. */
  q: number | null;
  /** Mᵀ ≡ I (mod p). */
  T: number;
  /** The period of u mod q (null without q). */
  periodQ: number | null;
  /** The classes are residues mod L = lcm(T, period mod q). */
  L: number;
  classes: ClassReport[];
  /** Sum of the Strassmann bounds over the classes still in play; null if one was not certified. */
  totalBound: number | null;
  /** Every class closed, ruled out or identically zero: the zeros found are all the zeros there are. */
  certified: boolean;
  searchedTo: number;
  zerosFound: number[];
}

const gcdN = (a: number, b: number): number => (b === 0 ? a : gcdN(b, a % b));
const modN = (n: number, m: number): number => ((n % m) + m) % m;

/**
 * The p-adic argument on every residue class: each class mod L is ruled out because u(n) ≢ 0 (mod q)
 * there (when a second modulus q is given), or vanishes identically (k consecutive zeros, checked
 * exactly), or gets Strassmann’s bound, which is compared with the zeros found by exact search up
 * to `searchTo`. When every class is settled the zero set is proved complete. This is the shape of
 * the certificates of Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell (2022), in miniature.
 *
 * Returns null if p (or q) divides a_k, or if L exceeds `maxPeriod`.
 */
export function padicAnalysis(
  rec: Recurrence,
  p: number,
  {
    q = null,
    searchTo = 400,
    negativeDepth = 200,
    maxPeriod = 600,
    maxJ = 40,
  }: { q?: number | null; searchTo?: number; negativeDepth?: number; maxPeriod?: number; maxJ?: number } = {}
): PadicAnalysis | null {
  const T = periodModP(rec, p, 2_000_000);
  if (T === null) return null;
  let periodQ: number | null = null;
  if (q !== null) {
    periodQ = periodModQ(rec, q);
    if (periodQ === null) return null;
  }
  const L = periodQ === null ? T : (T / gcdN(T, periodQ)) * periodQ;
  if (L > maxPeriod) return null;
  const k = order(rec);
  const P = BigInt(p);
  const residues = termsMod(rec, L * (maxJ + 2), P ** BigInt(maxJ + 1));
  const exact = terms(rec, searchTo, 20000).values;
  const searchedTo = exact.length;
  const zerosFound = [...negativeZeros(rec, negativeDepth).reverse(), ...zerosOf(exact)];
  const qResidues = q === null || periodQ === null ? null : termsMod(rec, periodQ, BigInt(q));
  const classes: ClassReport[] = [];
  for (let r = 0; r < L; r++) {
    const zeros = zerosFound.filter((n) => modN(n, L) === r);
    if (qResidues && qResidues[r % (periodQ as number)] !== ZERO) {
      classes.push({ r, status: 'excluded', zeros, bound: 0, series: null });
      continue;
    }
    // Identically zero: k consecutive terms of the subsequence vanish, checked exactly.
    let vanishing = true;
    for (let i = 0; i < k && vanishing; i++) {
      const n = r + L * i;
      if (residues[n] !== ZERO) vanishing = false;
      else if ((n < exact.length ? exact[n] : nthTerm(rec, n)) !== ZERO) vanishing = false;
    }
    if (vanishing) {
      classes.push({ r, status: 'vanishing', zeros, bound: null, series: null });
      continue;
    }
    let J = Math.min(maxJ, Math.max(12, 2 * k + 6));
    let series = classSeries(residues, p, L, r, J);
    let s = strassmann(series);
    while (!s.certified && J < maxJ) {
      J = Math.min(maxJ, J + 8);
      series = classSeries(residues, p, L, r, J);
      s = strassmann(series);
    }
    classes.push({ r, status: s.certified && s.bound === zeros.length ? 'closed' : 'open', zeros, bound: s.bound, series });
  }
  const live = classes.filter((c) => c.status !== 'vanishing' && c.status !== 'excluded');
  const totalBound = live.every((c) => c.bound !== null) ? live.reduce((acc, c) => acc + (c.bound ?? 0), 0) : null;
  return { p, q, T, periodQ, L, classes, totalBound, certified: classes.every((c) => c.status !== 'open'), searchedTo, zerosFound };
}

/* ------------------------------------------------------------------ */
/* p-adic zeros, digit by digit                                        */
/* ------------------------------------------------------------------ */

export interface PadicZero {
  /** Base-p digits, least significant first. */
  digits: number[];
  /** The natural number these digits spell, if the zero is one of the zeros found. */
  natural: number | null;
}

/**
 * The zeros of f_r in ℤ_p, digit by digit. A branch c mod pᵉ is kept when it could approximate a
 * zero z: every approximation satisfies v_p(f_r(c)) ≥ e + μ₁ (μ₁ the smallest valuation among
 * a₁, a₂, …), and once e exceeds s = v_p(f_r′(c)) a simple zero forces v_p(f_r(c)) = s + v_p(c − z),
 * so the true branch has v_p(f_r(c)) ≥ e + s and the wrong digits fall away. Returns the branches
 * that survive to `depth` digits (fewer if the precision runs out), at most `maxBranches` of them.
 */
export function padicZeros(series: ClassSeries, depth: number, naturalZeros: readonly number[], maxBranches = 32): PadicZero[] | null {
  if (series.identicallyZero) return null;
  const P = BigInt(series.p);
  let mu1 = Infinity;
  series.valuations.forEach((v, i) => {
    if (i >= 1 && v !== null && v < mu1) mu1 = v;
  });
  if (!Number.isFinite(mu1)) return null;
  const usableDepth = Math.min(depth, series.floor - 1 - mu1);
  if (usableDepth < 1) return null;
  const modulus = P ** BigInt(series.floor + series.shift);
  const deriv = series.scaled.slice(1).map((c, i) => c * BigInt(i + 1));
  const vAt = (coeffs: readonly bigint[], x: bigint): number => {
    let acc = ZERO;
    for (let i = coeffs.length - 1; i >= 0; i--) acc = mod(acc * x + coeffs[i], modulus);
    return acc === ZERO ? Infinity : valuation(acc, P) - series.shift;
  };
  let branches: bigint[] = [ZERO];
  let pe = ONE;
  let reached = 0;
  for (let e = 1; e <= usableDepth; e++) {
    const next: bigint[] = [];
    for (const c of branches) {
      for (let t = 0; t < series.p; t++) {
        const cand = c + BigInt(t) * pe;
        const vf = vAt(series.scaled, cand);
        if (vf < e + mu1) continue;
        const vd = vAt(deriv, cand);
        if (Number.isFinite(vd) && e > vd + 1 && vf < e + vd) continue;
        next.push(cand);
      }
    }
    // No digit survives: the class has no p-adic zero at all.
    if (!next.length) return [];
    pe *= P;
    branches = next.slice(0, maxBranches);
    reached = e;
  }
  const naturalX = new Map<bigint, number>();
  for (const n of naturalZeros) {
    if (n >= series.r && (n - series.r) % series.T === 0) naturalX.set(BigInt((n - series.r) / series.T), n);
  }
  return branches.map((c) => {
    const digits: number[] = [];
    let x = c;
    for (let i = 0; i < reached; i++) {
      digits.push(Number(x % P));
      x /= P;
    }
    let natural: number | null = null;
    for (const [x0, n] of naturalX) if (x0 % pe === c) natural = n;
    return { digits, natural };
  });
}

/**
 * Recognise digits that repeat from some point on as a rational p-adic number a/b (pre-period at
 * most 4 digits, period at most 4, seen at least three times in full). Returns null otherwise.
 */
export function rationalFromDigits(digits: readonly number[], p: number): { num: bigint; den: bigint } | null {
  const P = BigInt(p);
  for (let pre = 0; pre <= 4; pre++) {
    for (let L = 1; L <= 4; L++) {
      if (digits.length < pre + 3 * L) continue;
      let ok = true;
      for (let i = pre + L; i < digits.length; i++) {
        if (digits[i] !== digits[i - L]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      let A = ZERO;
      for (let i = pre - 1; i >= 0; i--) A = A * P + BigInt(digits[i]);
      let B = ZERO;
      for (let i = L - 1; i >= 0; i--) B = B * P + BigInt(digits[pre + i]);
      const pL = P ** BigInt(L);
      const pm = P ** BigInt(pre);
      // x = A + pᵐ·B/(1 − pᴸ)
      let num = A * (ONE - pL) + pm * B;
      let den = ONE - pL;
      if (den < ZERO) {
        num = -num;
        den = -den;
      }
      const g = gcdBig(num, den);
      return { num: num / g, den: den / g };
    }
  }
  return null;
}

function gcdBig(a: bigint, b: bigint): bigint {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b !== ZERO) [a, b] = [b, a % b];
  return a === ZERO ? ONE : a;
}

/** v_p(u(n)) for each term (Infinity at zeros). */
export function valuationsOf(values: readonly bigint[], p: number): number[] {
  const P = BigInt(p);
  return values.map((v) => valuation(v, P));
}

/* ------------------------------------------------------------------ */
/* Certificates: refine p-adically, rule out by congruences            */
/* ------------------------------------------------------------------ */

export type LeafStatus = 'vanishing' | 'closed' | 'excluded' | 'open';

export interface CertificateLeaf {
  /** The leaf is the progression n ≡ r (mod D). */
  r: number;
  D: number;
  status: LeafStatus;
  zeros: number[];
  /** Strassmann’s bound on the leaf, when certified. */
  bound: number | null;
  /** The modulus whose residues rule the leaf out, for an excluded leaf. */
  q: number | null;
}

export interface SkolemCertificate {
  p: number;
  T: number;
  leaves: CertificateLeaf[];
  certified: boolean;
  zerosFound: number[];
  searchedTo: number;
  /** Moduli tried for ruling leaves out. */
  moduli: number[];
}

interface ModulusTable {
  q: number;
  period: number;
  residues: bigint[];
}

/**
 * Search for a certificate that the zeros found are all the zeros. Start from the classes mod T;
 * on each class run Strassmann’s bound against the zeros found; when it does not match, try to rule
 * the class out with a modulus q (u(n) ≢ 0 mod q all along the progression); failing that, split the
 * class into p classes mod pT and try again, up to `maxDepth` splits. Splitting by p separates a
 * p-adic zero that is not a natural number from the true zeros, and the Skolem conjecture
 * (Bartolomé, Bilu and Luca’s exponential local–global principle) predicts that a modulus then rules
 * its class out. That is the strategy of Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell (2022)
 * for simple recurrences; this is a small version of it.
 */
export function skolemCertificate(
  rec: Recurrence,
  p: number,
  { moduli = defaultModuli(), maxDepth = 4, searchTo = 600, negativeDepth = 200, maxD = 60000, maxLeaves = 400, maxJ = 24 }: {
    moduli?: readonly number[];
    negativeDepth?: number;
    maxDepth?: number;
    searchTo?: number;
    maxD?: number;
    maxLeaves?: number;
    maxJ?: number;
  } = {}
): SkolemCertificate | null {
  const T = periodModP(rec, p, 2_000_000);
  if (T === null || T > maxD) return null;
  const k = order(rec);
  const P = BigInt(p);
  const exact = terms(rec, searchTo, 20000).values;
  const zerosFound = [...negativeZeros(rec, negativeDepth).reverse(), ...zerosOf(exact)];
  const tables: ModulusTable[] = [];
  for (const q of moduli) {
    const period = periodModQ(rec, q, 20000);
    if (period !== null) tables.push({ q, period, residues: termsMod(rec, period, BigInt(q)) });
  }
  const modulus = P ** BigInt(maxJ + 1);
  let residues: bigint[] = [];
  const ensure = (n: number) => {
    if (residues.length > n) return;
    residues = termsMod(rec, Math.max(n + 1, residues.length * 2), modulus);
  };
  const exactAt = (n: number): bigint => (n < exact.length ? exact[n] : nthTerm(rec, n));
  const leaves: CertificateLeaf[] = [];
  const stack: { r: number; D: number; depth: number }[] = [];
  for (let r = T - 1; r >= 0; r--) stack.push({ r, D: T, depth: 0 });
  while (stack.length) {
    if (leaves.length > maxLeaves) {
      // Too many pieces for the browser: report the rest as open.
      for (const node of stack.splice(0)) leaves.push({ r: node.r, D: node.D, status: 'open', zeros: [], bound: null, q: null });
      break;
    }
    const { r, D, depth } = stack.pop()!;
    const zeros = zerosFound.filter((n) => modN(n, D) === r);
    ensure(r + D * (k + 1));
    let vanishing = true;
    for (let i = 0; i < k && vanishing; i++) {
      const n = r + D * i;
      if (residues[n] !== ZERO || exactAt(n) !== ZERO) vanishing = false;
    }
    if (vanishing) {
      leaves.push({ r, D, status: 'vanishing', zeros, bound: null, q: null });
      continue;
    }
    let J = Math.min(maxJ, Math.max(10, 2 * k + 4));
    ensure(r + D * (J + 1));
    let s = strassmann(classSeries(residues, p, D, r, J));
    while (!s.certified && J < maxJ) {
      J = Math.min(maxJ, J + 6);
      ensure(r + D * (J + 1));
      s = strassmann(classSeries(residues, p, D, r, J));
    }
    if (s.certified && s.bound === zeros.length) {
      leaves.push({ r, D, status: 'closed', zeros, bound: s.bound, q: null });
      continue;
    }
    if (zeros.length === 0) {
      const t = tables.find((tab) => avoidsZero(tab, r, D));
      if (t) {
        leaves.push({ r, D, status: 'excluded', zeros, bound: s.bound, q: t.q });
        continue;
      }
    }
    if (depth < maxDepth && D * p <= maxD) {
      for (let j = p - 1; j >= 0; j--) stack.push({ r: r + D * j, D: D * p, depth: depth + 1 });
      continue;
    }
    leaves.push({ r, D, status: 'open', zeros, bound: s.bound, q: null });
  }
  leaves.sort((a, b) => a.r / a.D - b.r / b.D || a.r - b.r);
  return {
    p,
    T,
    leaves,
    certified: leaves.every((l) => l.status !== 'open'),
    zerosFound,
    searchedTo: exact.length,
    moduli: tables.map((t) => t.q),
  };
}

/** Moduli 2 to 60. */
export function defaultModuli(): number[] {
  return Array.from({ length: 59 }, (_, i) => i + 2);
}

/** Does u(n) ≢ 0 (mod q) for every n ≡ r (mod D)? Those n cover the residues ≡ r mod gcd(D, period). */
function avoidsZero(tab: ModulusTable, r: number, D: number): boolean {
  const g = gcdN(D, tab.period);
  for (let x = r % g; x < tab.period; x += g) if (tab.residues[x] === ZERO) return false;
  return true;
}
