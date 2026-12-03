/**
 * The relatives of the zeta function, computed.
 *
 *  - Dirichlet characters modulo q (built from generators of the group of
 *    units, so every value is an exact root of unity), with their order,
 *    parity, conductor and Gauss sum;
 *  - the Hurwitz zeta function ζ(s, a) by Euler–Maclaurin summation, and from
 *    it L(s, χ) = q^(−s) Σ χ(a) ζ(s, a/q) anywhere in the plane;
 *  - the completed L-function, its root number and functional equation, the
 *    real function Z_χ(t) on the critical line and a search for its zeros;
 *  - primes counted in residue classes, a race between the classes, and the
 *    explicit formula that predicts the race from the zeros;
 *  - the Davenport–Heilbronn function: a combination of two L-functions with
 *    a functional equation, no Euler product, and zeros off the critical line,
 *    found here by the argument principle and Newton's method.
 *
 * Everything is double-precision numerics. One value of L(s, χ) costs about
 * q·(|s| + 12) terms.
 */
import { Complex, cexp, cmul } from './complex';
import { findRoot } from './numerics';
import { advancePrimeTable, makePrimeTable, PrimeTable } from './prime-counting';
import { EULER_GAMMA, primeFlags, riemannR } from './primes';
import { rectangleContour, windingNumber } from './zero-counting';
import { logGamma } from './zeta';

const TWO_PI = 2 * Math.PI;

/** Prime powers are counted exactly from the primes up to here. */
const POWER_ROOT_LIMIT = 1e4;

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return Math.abs(a);
}

// --- Dirichlet characters -----------------------------------------------------------

export interface Character {
  /** The modulus. */
  q: number;
  /** Position in `characters(q)`; 0 is the principal character. */
  index: number;
  /** χ(n) = e^(2πi·exponent[n]/denominator), or χ(n) = 0 where exponent[n] is −1 (n from 0 to q − 1). */
  exponent: Int16Array;
  /** The exponent of the group of units: every value is a `denominator`-th root of unity. */
  denominator: number;
  /** Real and imaginary parts of χ(n), n from 0 to q − 1. */
  re: Float64Array;
  im: Float64Array;
  /** The least k ≥ 1 with χ^k principal. */
  order: number;
  /** χ(−1) = −1. */
  odd: boolean;
  /** Every value is 0 or ±1. */
  real: boolean;
  principal: boolean;
  /** The least modulus d dividing q from which χ comes. */
  conductor: number;
  /** conductor = q. */
  primitive: boolean;
}

function multiplicativeOrder(g: number, n: number): number {
  let x = g % n;
  let k = 1;
  while (x !== 1) {
    x = (x * g) % n;
    k++;
  }
  return k;
}

/** Generators of independent cyclic factors of the units modulo q, with their orders. */
function unitGenerators(q: number): { g: number; order: number }[] {
  const out: { g: number; order: number }[] = [];
  let rest = q;
  for (let p = 2; rest > 1; p++) {
    if (rest % p) continue;
    let pk = 1;
    while (rest % p === 0) {
      rest /= p;
      pk *= p;
    }
    const other = q / pk;
    // The residue that is x modulo p^k and 1 modulo the rest of q.
    const lift = (x: number): number => {
      for (let y = 1; y <= q; y++) if (y % pk === x % pk && y % other === 1 % other) return y % q;
      return 1;
    };
    if (p === 2) {
      if (pk === 4) out.push({ g: lift(3), order: 2 });
      else if (pk >= 8) {
        out.push({ g: lift(pk - 1), order: 2 });
        out.push({ g: lift(5), order: pk / 4 });
      }
    } else {
      const phi = pk - pk / p;
      let g = 2;
      while (gcd(g, p) !== 1 || multiplicativeOrder(g, pk) !== phi) g++;
      out.push({ g: lift(g), order: phi });
    }
  }
  return out;
}

const characterCache = new Map<number, Character[]>();

/**
 * All φ(q) Dirichlet characters modulo q. The units modulo q are a product of
 * cyclic groups; a character sends each generator to a root of unity of the
 * right order, and every choice gives one.
 */
export function characters(q: number): Character[] {
  const cached = characterCache.get(q);
  if (cached) return cached;
  const gens = unitGenerators(q);
  const denominator = gens.reduce((m, { order }) => (m * order) / gcd(m, order), 1);
  // Discrete logarithms: each unit as a product of powers of the generators.
  const logs = gens.map(() => new Int16Array(q).fill(-1));
  const units: number[] = [];
  const walk = (level: number, value: number, exps: number[]) => {
    if (level === gens.length) {
      units.push(value);
      exps.forEach((e, i) => (logs[i][value] = e));
      return;
    }
    let v = value;
    for (let e = 0; e < gens[level].order; e++) {
      walk(level + 1, v, [...exps, e]);
      v = (v * gens[level].g) % q;
    }
  };
  walk(0, 1 % q, []);
  const isUnit = new Uint8Array(q);
  for (const u of units) isUnit[u] = 1;

  const list: Character[] = [];
  const choose = (level: number, picks: number[]) => {
    if (level < gens.length) {
      for (let j = 0; j < gens[level].order; j++) choose(level + 1, [...picks, j]);
      return;
    }
    const exponent = new Int16Array(q).fill(-1);
    const re = new Float64Array(q);
    const im = new Float64Array(q);
    let common = denominator;
    for (let n = 0; n < q; n++) {
      if (!isUnit[n]) continue;
      let k = 0;
      for (let i = 0; i < gens.length; i++) k += picks[i] * logs[i][n] * (denominator / gens[i].order);
      k %= denominator;
      exponent[n] = k;
      common = gcd(common, k);
      // Exact values where the angle is a multiple of a quarter turn.
      const quarter = (4 * k) / denominator;
      if (Number.isInteger(quarter)) {
        re[n] = [1, 0, -1, 0][quarter];
        im[n] = [0, 1, 0, -1][quarter];
      } else {
        re[n] = Math.cos((TWO_PI * k) / denominator);
        im[n] = Math.sin((TWO_PI * k) / denominator);
      }
    }
    const order = denominator / common;
    let conductor = q;
    for (let d = 1; d < q; d++) {
      if (q % d) continue;
      let trivial = true;
      for (let n = 0; n < q && trivial; n++) {
        if (isUnit[n] && n % d === 1 % d && exponent[n] !== 0) trivial = false;
      }
      if (trivial) {
        conductor = d;
        break;
      }
    }
    list.push({
      q,
      index: list.length,
      exponent,
      denominator,
      re,
      im,
      order,
      odd: q > 2 && exponent[q - 1] !== 0,
      real: order <= 2,
      principal: order === 1,
      conductor,
      primitive: conductor === q,
    });
  };
  choose(0, []);
  characterCache.set(q, list);
  return list;
}

/** χ(n) for any integer n. */
export function characterValue(chi: Character, n: number): Complex {
  const r = ((n % chi.q) + chi.q) % chi.q;
  return { re: chi.re[r], im: chi.im[r] };
}

/** The complex conjugate character, which is also the inverse of χ. */
export function conjugateCharacter(chi: Character): Character {
  if (chi.real) return chi;
  const found = characters(chi.q).find((other) => {
    for (let n = 0; n < chi.q; n++) {
      const k = chi.exponent[n];
      if (other.exponent[n] !== (k <= 0 ? k : chi.denominator - k)) return false;
    }
    return true;
  });
  return found ?? chi;
}

const inducingCache = new WeakMap<Character, Character>();

/**
 * The primitive character that induces χ: the character modulo the conductor
 * that agrees with χ at every n coprime to q. L(s, χ) is its L-function with
 * finitely many Euler factors removed, so the two have the same zeros in the
 * critical strip. The principal character is induced by the trivial character
 * modulo 1, whose L-function is ζ.
 */
export function inducingCharacter(chi: Character): Character {
  if (chi.primitive) return chi;
  const cached = inducingCache.get(chi);
  if (cached) return cached;
  const d = chi.conductor;
  const found = characters(d).find((psi) => {
    for (let n = 0; n < chi.q; n++) {
      const k = chi.exponent[n];
      if (k >= 0 && k * psi.denominator !== psi.exponent[n % d] * chi.denominator) return false;
    }
    return true;
  });
  if (!found) throw new Error('inducingCharacter: no primitive character found');
  inducingCache.set(chi, found);
  return found;
}

/** The Gauss sum τ(χ) = Σ χ(a) e^(2πia/q) over a modulo q. Its absolute value is √q when χ is primitive. */
export function gaussSum(chi: Character): Complex {
  let re = 0;
  let im = 0;
  for (let a = 0; a < chi.q; a++) {
    if (chi.exponent[a] < 0) continue;
    const c = Math.cos((TWO_PI * a) / chi.q);
    const s = Math.sin((TWO_PI * a) / chi.q);
    re += chi.re[a] * c - chi.im[a] * s;
    im += chi.re[a] * s + chi.im[a] * c;
  }
  return { re, im };
}

/**
 * The root number ε(χ) = τ(χ)/(i^a √q) of a primitive character, where a is 0
 * for an even character and 1 for an odd one. It has absolute value 1 and is
 * the constant in the functional equation Λ(s, χ) = ε(χ) Λ(1 − s, χ̄).
 */
export function rootNumber(chi: Character): Complex {
  const tau = gaussSum(chi);
  const root = Math.sqrt(chi.q);
  return chi.odd ? { re: tau.im / root, im: -tau.re / root } : { re: tau.re / root, im: tau.im / root };
}

/** How many residues b modulo q, coprime to q, have b^k ≡ a (k = 2: the number of square roots of a). */
export function rootCount(q: number, a: number, k = 2): number {
  let count = 0;
  for (let b = 1; b <= q; b++) {
    if (gcd(b, q) !== 1) continue;
    let power = 1;
    for (let i = 0; i < k; i++) power = (power * b) % q;
    if ((power - a) % q === 0) count++;
  }
  return count;
}

// --- Hurwitz zeta and periodic Dirichlet series ------------------------------------------

/** B₂ₖ/(2k)! for k = 1 … 10. */
const BERNOULLI_OVER_FACTORIAL = (() => {
  const bernoulli = [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6, -3617 / 510, 43867 / 798, -174611 / 330];
  let factorial = 1;
  return bernoulli.map((b, i) => {
    factorial *= (2 * i + 1) * (2 * i + 2);
    return b / factorial;
  });
})();

let logTable = new Float64Array(0);

function logs(upTo: number): Float64Array {
  if (logTable.length <= upTo) {
    const size = Math.max(upTo + 1, 2 * logTable.length, 1024);
    const next = new Float64Array(size);
    next.set(logTable);
    for (let n = Math.max(1, logTable.length); n < size; n++) next[n] = Math.log(n);
    logTable = next;
  }
  return logTable;
}

/**
 * The Euler–Maclaurin tail of Σ (m + α)^(−s) from m = M on, divided by
 * x^(−s) where x = M + α:
 *   x/(s − 1) + ½ + Σ_k B₂ₖ/(2k)! · s(s + 1)…(s + 2k − 2) · x^(1 − 2k).
 */
function tailBracket(s: Complex, x: number, pole = true): Complex {
  const d = (s.re - 1) * (s.re - 1) + s.im * s.im;
  let re = pole ? (x * (s.re - 1)) / d + 0.5 : 0.5;
  let im = pole ? (-x * s.im) / d : 0;
  let product: Complex = s;
  let power = 1 / x;
  for (let k = 1; k <= BERNOULLI_OVER_FACTORIAL.length; k++) {
    if (k > 1) {
      product = cmul(product, cmul({ re: s.re + 2 * k - 3, im: s.im }, { re: s.re + 2 * k - 2, im: s.im }));
      power /= x * x;
    }
    const c = BERNOULLI_OVER_FACTORIAL[k - 1] * power;
    re += c * product.re;
    im += c * product.im;
  }
  return { re, im };
}

function defaultTerms(s: Complex): number {
  return Math.max(12, Math.ceil(Math.hypot(s.re, s.im)) + 12);
}

/**
 * The Hurwitz zeta function ζ(s, a) = Σ_{m ≥ 0} (m + a)^(−s) for a > 0,
 * continued by Euler–Maclaurin summation: `terms` terms are added directly and
 * the rest is an integral with ten Bernoulli corrections. Accurate to about
 * twelve figures for Re s > −10. ζ(s, 1) is the Riemann zeta function.
 */
export function hurwitzZeta(s: Complex, a: number, terms = defaultTerms(s)): Complex {
  if (s.re === 1 && s.im === 0) return { re: Infinity, im: 0 };
  let re = 0;
  let im = 0;
  for (let m = 0; m < terms; m++) {
    const l = Math.log(m + a);
    const r = Math.exp(-s.re * l);
    re += r * Math.cos(s.im * l);
    im -= r * Math.sin(s.im * l);
  }
  const x = terms + a;
  const l = Math.log(x);
  const r = Math.exp(-s.re * l);
  const tail = cmul({ re: r * Math.cos(s.im * l), im: -r * Math.sin(s.im * l) }, tailBracket(s, x));
  return { re: re + tail.re, im: im + tail.im };
}

/**
 * Σ c(n) n^(−s) for coefficients periodic modulo q (cRe[r] + i·cIm[r] at
 * n ≡ r), continued to the plane as q^(−s) Σ_a c(a) ζ(s, a/q). The first
 * q·`terms` terms are added directly, sharing one pass; each residue class
 * then gets its own Euler–Maclaurin tail. At s = 1 the poles of the Hurwitz
 * functions cancel when the coefficients add up to zero, leaving
 * −(1/q) Σ c(a) ln(N + a); otherwise the value there is infinite.
 */
function periodicSeries(q: number, cRe: ArrayLike<number>, cIm: ArrayLike<number>, s: Complex, terms = defaultTerms(s)): Complex {
  const N = q * terms;
  const ln = logs(N + q);
  const atOne = s.re === 1 && s.im === 0;
  if (atOne) {
    let total = 0;
    for (let a = 0; a < q; a++) total += Math.abs(cRe[a]) + Math.abs(cIm[a]);
    let sumRe = 0;
    let sumIm = 0;
    for (let a = 0; a < q; a++) {
      sumRe += cRe[a];
      sumIm += cIm[a];
    }
    if (Math.hypot(sumRe, sumIm) > 1e-12 * total) return { re: Infinity, im: 0 };
  }
  let re = 0;
  let im = 0;
  let r = 0;
  for (let n = 1; n <= N; n++) {
    r = r + 1 === q ? 0 : r + 1;
    const a = cRe[r];
    const b = cIm[r];
    if (a === 0 && b === 0) continue;
    const size = Math.exp(-s.re * ln[n]);
    const phase = -s.im * ln[n];
    const c = size * Math.cos(phase);
    const d = size * Math.sin(phase);
    re += a * c - b * d;
    im += a * d + b * c;
  }
  for (let a = 1; a <= q; a++) {
    const cr = cRe[a % q];
    const ci = cIm[a % q];
    if (cr === 0 && ci === 0) continue;
    const y = N + a;
    const size = Math.exp(-s.re * ln[y]);
    const phase = -s.im * ln[y];
    const tail = cmul({ re: size * Math.cos(phase), im: size * Math.sin(phase) }, tailBracket(s, y / q, !atOne));
    re += cr * tail.re - ci * tail.im;
    im += cr * tail.im + ci * tail.re;
    if (atOne) {
      re -= (cr * ln[y]) / q;
      im -= (ci * ln[y]) / q;
    }
  }
  return { re, im };
}

/**
 * The factor X(s) in L(s, χ) = ε(χ) X(s) L(1 − s, χ̄) for a primitive character
 * of modulus q and parity a (0 even, 1 odd):
 *   X(s) = (q/π)^(½ − s) Γ((1 − s + a)/2) / Γ((s + a)/2).
 */
export function functionalFactor(q: number, odd: boolean, s: Complex): Complex {
  const a = odd ? 1 : 0;
  const top = logGamma({ re: (1 - s.re + a) / 2, im: -s.im / 2 });
  const bottom = logGamma({ re: (s.re + a) / 2, im: s.im / 2 });
  const l = Math.log(q / Math.PI);
  return cexp({ re: (0.5 - s.re) * l + top.re - bottom.re, im: -s.im * l + top.im - bottom.im });
}

/**
 * L(s, χ) for any complex s (s ≠ 1 when χ is principal). To the right of
 * Re s = −1 it is the periodic series above; further left, the functional
 * equation of the primitive character that induces χ. `terms` sets how many
 * blocks of q terms are added before the Euler–Maclaurin tail (default
 * |s| + 12; about half that is enough for a picture).
 */
export function dirichletL(chi: Character, s: Complex, terms?: number): Complex {
  if (s.re >= -1) return periodicSeries(chi.q, chi.re, chi.im, s, terms);
  if (!chi.primitive) {
    const psi = inducingCharacter(chi);
    let value = dirichletL(psi, s, terms);
    for (let p = 2; p <= chi.q; p++) {
      if (chi.q % p || psi.q % p === 0 || primeFlags(p)[p] === 0) continue;
      // The Euler factor 1 − ψ(p) p^(−s) that χ lacks.
      const size = Math.exp(-s.re * Math.log(p));
      const phase = -s.im * Math.log(p);
      const v = characterValue(psi, p);
      const t = cmul(v, { re: size * Math.cos(phase), im: size * Math.sin(phase) });
      value = cmul(value, { re: 1 - t.re, im: -t.im });
    }
    return value;
  }
  // L(1 − s, χ̄) is the conjugate of L(1 − s̄, χ).
  const mirror = periodicSeries(chi.q, chi.re, chi.im, { re: 1 - s.re, im: s.im }, terms);
  const factor = cmul(rootNumber(chi), functionalFactor(chi.q, chi.odd, s));
  return cmul(factor, { re: mirror.re, im: -mirror.im });
}

/**
 * The completed L-function of a primitive character,
 *   Λ(s, χ) = (q/π)^((s + a)/2) Γ((s + a)/2) L(s, χ),
 * which satisfies Λ(s, χ) = ε(χ) Λ(1 − s, χ̄).
 */
export function completedL(chi: Character, s: Complex): Complex {
  const a = chi.odd ? 1 : 0;
  const lg = logGamma({ re: (s.re + a) / 2, im: s.im / 2 });
  const l = Math.log(chi.q / Math.PI);
  const factor = cexp({ re: ((s.re + a) / 2) * l + lg.re, im: (s.im / 2) * l + lg.im });
  return cmul(factor, dirichletL(chi, s));
}

/** Samples of the partial sums Σ_{n ≤ N} χ(n) n^(−s) and partial products Π_{p ≤ N} (1 − χ(p) p^(−s))^(−1). */
export interface PartialTrace {
  /** The values of N sampled: every N up to 200, then evenly on a logarithmic scale. */
  n: Float64Array;
  sumRe: Float64Array;
  sumIm: Float64Array;
  productRe: Float64Array;
  productIm: Float64Array;
}

/** Partial sums and partial Euler products of L(s, χ) at a real s, for N up to `limit`. */
export function partialSumsAndProducts(chi: Character, s: number, limit: number): PartialTrace {
  const flags = primeFlags(limit);
  const at: number[] = [];
  for (let n = 1; n <= Math.min(200, limit); n++) at.push(n);
  for (let k = 1; ; k++) {
    const n = Math.round(200 * 10 ** (k / 60));
    if (n > limit) break;
    if (n > at[at.length - 1]) at.push(n);
  }
  const out: PartialTrace = {
    n: Float64Array.from(at),
    sumRe: new Float64Array(at.length),
    sumIm: new Float64Array(at.length),
    productRe: new Float64Array(at.length),
    productIm: new Float64Array(at.length),
  };
  let sumRe = 0;
  let sumIm = 0;
  let product: Complex = { re: 1, im: 0 };
  let next = 0;
  let r = 0;
  for (let n = 1; n <= limit && next < at.length; n++) {
    r = r + 1 === chi.q ? 0 : r + 1;
    if (chi.exponent[r] >= 0) {
      const size = n ** -s;
      sumRe += chi.re[r] * size;
      sumIm += chi.im[r] * size;
      if (flags[n]) {
        // Divide by 1 − χ(p) p^(−s).
        const fr = 1 - chi.re[r] * size;
        const fi = -chi.im[r] * size;
        const d = fr * fr + fi * fi;
        product = { re: (product.re * fr + product.im * fi) / d, im: (product.im * fr - product.re * fi) / d };
      }
    }
    if (n === at[next]) {
      out.sumRe[next] = sumRe;
      out.sumIm[next] = sumIm;
      out.productRe[next] = product.re;
      out.productIm[next] = product.im;
      next++;
    }
  }
  return out;
}

/**
 * ln L(0, χ) for an odd primitive character, or ln L′(0, χ) for an even one
 * (whose L-function vanishes at 0), with the branch of the logarithm that
 * continues ln L(s, χ) → 0 from far to the right along the real axis. These
 * are the constants in the explicit formula for primes weighted by χ.
 */
export function logLAtZero(chi: Character): Complex {
  const value = (x: number): Complex => {
    const v = dirichletL(chi, { re: x, im: 0 });
    return chi.odd ? v : { re: v.re / x, im: v.im / x };
  };
  const end = chi.odd ? 0 : 1e-4;
  let previous = value(6);
  let angle = Math.atan2(previous.im, chi.odd ? previous.re : Math.abs(previous.re));
  const steps = 120;
  for (let i = 1; i <= steps; i++) {
    const v = value(6 + ((end - 6) * i) / steps);
    // The turn from the previous value, which is small.
    angle += Math.atan2(v.im * previous.re - v.re * previous.im, v.re * previous.re + v.im * previous.im);
    previous = v;
  }
  return { re: Math.log(Math.hypot(previous.re, previous.im)), im: angle };
}

// --- The critical line ------------------------------------------------------------

/**
 * The angle θ_χ(t) = (t/2) ln(q/π) + Im ln Γ((½ + a + it)/2) for a character of
 * modulus q and parity a: the phase of the gamma factor on the critical line.
 * It is an odd function of t. With q = 1 it is the Riemann–Siegel angle.
 */
export function thetaChi(q: number, odd: boolean, t: number): number {
  if (t < 0) return -thetaChi(q, odd, -t);
  return (t / 2) * Math.log(q / Math.PI) + logGamma({ re: odd ? 0.75 : 0.25, im: t / 2 }).im;
}

const halfRootAngle = new WeakMap<Character, number>();

/**
 * The real function on the critical line: Z_χ(t) = ε^(−½) e^(iθ_χ(t)) L(½ + it, χ),
 * for the primitive character that induces χ. The functional equation makes it
 * real for real t, |Z_χ(t)| = |L(½ + it, χ)|, and its sign changes are the
 * zeros on the line. For a complex character Z_χ(−t) is not ±Z_χ(t): the zeros
 * above and below the real axis are different (those below are the mirror
 * images of the zeros of the conjugate character). The discarded imaginary
 * part, which should vanish, is returned by `hardyZChiParts`.
 */
export function hardyZChi(chi: Character, t: number): number {
  return hardyZChiParts(chi, t).re;
}

export function hardyZChiParts(chi: Character, t: number): Complex {
  const psi = inducingCharacter(chi);
  let half = halfRootAngle.get(psi);
  if (half === undefined) {
    const eps = rootNumber(psi);
    half = Math.atan2(eps.im, eps.re) / 2;
    halfRootAngle.set(psi, half);
  }
  const value = periodicSeries(psi.q, psi.re, psi.im, { re: 0.5, im: t });
  const angle = thetaChi(psi.q, psi.odd, t) - half;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { re: c * value.re - s * value.im, im: s * value.re + c * value.im };
}

/** The density of zeros of L(s, χ) near height t: (1/2π) ln(q|t|/2π) per unit of height. */
export function lZeroDensity(q: number, t: number): number {
  return Math.max(0, Math.log((q * Math.abs(t)) / TWO_PI)) / TWO_PI;
}

/** The step a sign-change scan uses near height t: a fraction of the mean gap, and never more than 0.4. */
function scanStep(q: number, t: number, resolution: number): number {
  const density = Math.log(Math.max(Math.E, (q * (Math.abs(t) + 3)) / TWO_PI)) / TWO_PI;
  return Math.min(0.4, 1 / (density * resolution));
}

/** Zeros of a real function in (from, to] by sign changes on a grid, each bracket refined. */
function signChangeZeros(z: (t: number) => number, q: number, from: number, to: number, resolution: number): number[] {
  const zeros: number[] = [];
  let t = from;
  let value = z(t);
  while (t < to) {
    const next = Math.min(to, t + scanStep(q, t, resolution));
    const valueNext = z(next);
    if (valueNext === 0) zeros.push(next);
    else if (value * valueNext < 0) zeros.push(findRoot(z, t, next, 1e-11));
    t = next;
    value = valueNext;
  }
  return zeros;
}

export interface LZeroSearch {
  /** Heights γ > 0 of the zeros ½ + iγ found on the critical line, in increasing order. */
  zeros: number[];
  /** The height up to which the search has run. */
  reached: number;
}

const zeroSearches = new WeakMap<Character, LZeroSearch>();

/**
 * The smooth count of zeros of a primitive L(s, χ) with 0 < γ ≤ T: θ_χ(T)/π,
 * plus 1 for ζ itself (whose pole accounts for the extra one). The true count
 * differs from it by a bounded-looking term, as for ζ.
 */
export function lZeroCountSmooth(chi: Character, T: number): number {
  const psi = inducingCharacter(chi);
  return thetaChi(psi.q, psi.odd, T) / Math.PI + (psi.q === 1 ? 1 : 0);
}

/** The state of the cached search for zeros above the real axis, without extending it. */
export function lZeroSearchState(chi: Character): LZeroSearch {
  const psi = inducingCharacter(chi);
  let search = zeroSearches.get(psi);
  if (!search) {
    search = { zeros: [], reached: 0 };
    zeroSearches.set(psi, search);
  }
  return search;
}

/**
 * Extend the cached search for zeros of L(s, χ) on the upper critical line by
 * one block of height (call repeatedly from a chunked loop). If the count
 * falls well short of the smooth count the block is scanned again on a finer
 * grid, in case a close pair was stepped over.
 */
export function extendLZeroSearch(chi: Character, blockHeight = 10): LZeroSearch {
  const psi = inducingCharacter(chi);
  const search = lZeroSearchState(psi);
  const z = (t: number) => hardyZChi(psi, t);
  const to = search.reached + blockHeight;
  let found = signChangeZeros(z, psi.q, search.reached, to, 8);
  if (search.zeros.length + found.length < lZeroCountSmooth(psi, to) - 1.5) {
    found = signChangeZeros(z, psi.q, search.reached, to, 48);
  }
  for (const g of found) search.zeros.push(g);
  search.reached = to;
  return search;
}

/** The zeros of L(s, χ) on the critical line with 0 < γ ≤ T (cached; extends the search as needed). */
export function lZerosUpTo(chi: Character, T: number): number[] {
  let search = lZeroSearchState(chi);
  while (search.reached < T) search = extendLZeroSearch(chi, Math.min(10, T - search.reached));
  return search.zeros.filter((g) => g <= T);
}

/**
 * The zeros on the critical line with |γ| ≤ T, signed and in increasing order.
 * Those below the real axis are the mirror images of the zeros of the
 * conjugate character.
 */
export function lZerosSigned(chi: Character, T: number): number[] {
  const psi = inducingCharacter(chi);
  const below = lZerosUpTo(conjugateCharacter(psi), T).map((g) => -g);
  return below.reverse().concat(lZerosUpTo(psi, T));
}

/**
 * The number of zeros of f inside a rectangle, by the argument principle: the
 * winding number of f around its boundary. `unresolved` is non-zero when the
 * boundary passes too close to a zero for the count to be trusted. The tracer
 * halves any step on which the argument turns too far, but it can only see a
 * turn between its samples, so it is started with enough of them that the
 * argument cannot go once round unnoticed: on the edges of the strip the
 * argument of an L-function turns at a rate of about ln(q|t|/2π) per unit of
 * height.
 */
export function zerosInBox(
  f: (s: Complex) => Complex,
  box: { sigmaMin: number; sigmaMax: number; tMin: number; tMax: number },
): { count: number; evaluations: number; unresolved: number } {
  const perimeter = 2 * (box.sigmaMax - box.sigmaMin + box.tMax - box.tMin);
  const rate = 2 + Math.log(3 + Math.max(Math.abs(box.tMin), Math.abs(box.tMax)));
  const initial = Math.max(64, Math.ceil(1.5 * rate * perimeter));
  const trace = windingNumber(f, rectangleContour(box), { initial, maxEvaluations: 40 * initial });
  return { count: trace.winding, evaluations: trace.evaluations, unresolved: trace.unresolved };
}

// --- Primes in residue classes and the prime race -----------------------------------------

/** ln x/√x: the factor that brings a difference of prime counts to a size that neither grows nor shrinks. */
export function raceScale(x: number): number {
  return Math.log(x) / Math.sqrt(x);
}

/**
 * A race between the residue classes modulo q: π(x; q, a), the number of
 * primes p ≤ x with p ≡ a, for every a, as x runs up to `limit`. The primes
 * come from the segmented sieve a chunk at a time. Each class is compared
 * with the class of 1 (the squares' own class): the lead d = π(x; q, a) −
 * π(x; q, 1) is recorded at the end of each column of a logarithmic x axis,
 * with its least and greatest values inside the column, and every change of
 * leader is noted.
 */
export interface PrimeRace {
  q: number;
  limit: number;
  table: PrimeTable;
  /** Every n ≤ position has been counted. */
  position: number;
  done: boolean;
  /** counts[a] = π(position; q, a). */
  counts: Int32Array;
  perDecade: number;
  /** The x at the right-hand end of each column: 10^((k + 1)/perDecade). */
  columnEnd: Float64Array;
  /** Columns completed so far. */
  filled: number;
  /** For column k and residue a, at index k·q + a: the lead over class 1 at the column's end, and its range within the column. */
  lead: Int32Array;
  leadMin: Int32Array;
  leadMax: Int32Array;
  /** For each residue a: the primes at which the leader between a and 1 changed (the first 40), and how many changes in all. */
  changes: number[][];
  changeCount: Int32Array;
  /** Measured in ln x from x = 2: how long each class has been strictly ahead of class 1, and behind it. */
  aheadLog: Float64Array;
  behindLog: Float64Array;
  lastSign: Int8Array;
  lastPrime: number;
  currentMin: Int32Array;
  currentMax: Int32Array;
}

export function makePrimeRace(q: number, limit: number, perDecade = 120): PrimeRace {
  const columns = Math.ceil(Math.log10(limit) * perDecade - 1e-9);
  const columnEnd = new Float64Array(columns);
  for (let k = 0; k < columns; k++) columnEnd[k] = Math.min(limit, 10 ** ((k + 1) / perDecade));
  return {
    q,
    limit,
    table: makePrimeTable(limit),
    position: 1,
    done: false,
    counts: new Int32Array(q),
    perDecade,
    columnEnd,
    filled: 0,
    lead: new Int32Array(columns * q),
    leadMin: new Int32Array(columns * q),
    leadMax: new Int32Array(columns * q),
    changes: Array.from({ length: q }, () => []),
    changeCount: new Int32Array(q),
    aheadLog: new Float64Array(q),
    behindLog: new Float64Array(q),
    lastSign: new Int8Array(q),
    lastPrime: 2,
    currentMin: new Int32Array(q),
    currentMax: new Int32Array(q),
  };
}

function closeColumns(race: PrimeRace, upTo: number): void {
  const { q, counts, columnEnd, lead, leadMin, leadMax, currentMin, currentMax } = race;
  while (race.filled < columnEnd.length && columnEnd[race.filled] <= upTo) {
    const base = race.filled * q;
    for (let a = 0; a < q; a++) {
      const d = counts[a] - counts[1 % q];
      lead[base + a] = d;
      leadMin[base + a] = currentMin[a];
      leadMax[base + a] = currentMax[a];
      currentMin[a] = d;
      currentMax[a] = d;
    }
    race.filled++;
  }
}

/** Run the race further for about `budgetMs` milliseconds. Returns true while there is more to do. */
export function advancePrimeRace(race: PrimeRace, budgetMs = Infinity): boolean {
  if (race.done) return false;
  const start = now();
  const { q, counts, table, changes, changeCount, lastSign, aheadLog, behindLog, currentMin, currentMax } = race;
  const one = 1 % q;
  do {
    advancePrimeTable(table, 0);
    const flags = table.flags;
    const to = table.sieved;
    for (let p = race.position + 1; p <= to; p++) {
      if (!flags[p]) continue;
      // Everything is constant between primes: settle the stretch that ends here.
      closeColumns(race, p - 1);
      const stretch = Math.log(p / race.lastPrime);
      for (let a = 0; a < q; a++) {
        const d = counts[a] - counts[one];
        if (d > 0) aheadLog[a] += stretch;
        else if (d < 0) behindLog[a] += stretch;
      }
      race.lastPrime = p;
      const r = p % q;
      counts[r]++;
      if (r === one) {
        for (let a = 0; a < q; a++) {
          if (a === one) continue;
          const d = counts[a] - counts[one];
          if (d < currentMin[a]) currentMin[a] = d;
          if (d < 0 && lastSign[a] >= 0) {
            if (lastSign[a] > 0) {
              changeCount[a]++;
              if (changes[a].length < 40) changes[a].push(p);
            }
            lastSign[a] = -1;
          }
        }
      } else {
        const d = counts[r] - counts[one];
        if (d > currentMax[r]) currentMax[r] = d;
        if (d > 0 && lastSign[r] <= 0) {
          if (lastSign[r] < 0) {
            changeCount[r]++;
            if (changes[r].length < 40) changes[r].push(p);
          }
          lastSign[r] = 1;
        }
      }
    }
    race.position = to;
    if (table.done) {
      closeColumns(race, race.limit);
      const stretch = Math.log(race.limit / race.lastPrime);
      for (let a = 0; a < q; a++) {
        const d = counts[a] - counts[one];
        if (d > 0) aheadLog[a] += stretch;
        else if (d < 0) behindLog[a] += stretch;
      }
      race.lastPrime = race.limit;
      race.done = true;
      return false;
    }
  } while (now() - start < budgetMs);
  return true;
}

/** π(x; q, a) for every a modulo q, by running a race to x in one go. */
export function primesInClasses(q: number, x: number): Int32Array {
  const race = makePrimeRace(q, x, 1);
  advancePrimeRace(race);
  return race.counts;
}

/**
 * The explicit formula for a prime race, as a list of waves. Assuming the
 * generalised Riemann hypothesis,
 *
 *   (π(x; q, a) − π(x; q, b)) · ln x/√x  ≈  bias · m(x) + Σ_k Re(A_k e^(iγ_k ln x)),
 *
 * where bias = (r(b) − r(a))/φ(q) with r(c) the number of square roots of c
 * modulo q, m(x) → 1 (see `raceMean`), and there is one wave for each zero
 * ½ + iγ (γ > 0) of each non-principal character χ modulo q, with amplitude
 * A = 2(χ̄(b) − χ̄(a))/(φ(q)(½ + iγ)).
 *
 * Where it comes from: ψ(x; q, a) − ψ(x; q, b) = (1/φ) Σ_χ (χ̄(a) − χ̄(b)) ψ(x, χ),
 * and ψ(x, χ) = −Σ_ρ x^ρ/ρ + (small) for χ non-principal. ψ counts prime
 * powers; the squares of primes p ≤ √x all land in classes that are squares,
 * so passing from prime powers to primes alone takes about r(c)π(√x)/(2φ)
 * away from the count for class c. That is the bias. Dividing by ln x turns
 * weights ln p into counts; the error of the approximation is of relative
 * size 1/ln x.
 */
export interface RaceWaves {
  q: number;
  a: number;
  b: number;
  bias: number;
  /**
   * The prime powers p^k ≤ 10⁸ with k ≥ 2 that fall in class a or class b, in
   * increasing order, and the running total of their weights: +1/k for a
   * power in class b, −1/k for one in class a.
   */
  powerAt: Float64Array;
  powerSum: Float64Array;
  /** powerBias[k] = (r_k(b) − r_k(a))/(kφ(q)), r_k(c) being the number of k-th roots of c: the weight of π(x^(1/k)) in the mean, used beyond 10⁸. */
  powerBias: number[];
  /**
   * The terms of the explicit formula that are neither waves nor prime powers:
   * (constant + logCoefficient · ln ln x) · ln x/√x. They come from the value
   * of each L-function at s = 0 (ln L(0, χ) for an odd character; for an even
   * one, which vanishes there, ln L′(0, χ) − γ − ln ln x), and soon fade.
   */
  constant: number;
  logCoefficient: number;
  /** The height up to which zeros of each character were used. */
  height: number;
  gamma: Float64Array;
  /** Real and imaginary parts of the amplitudes A_k. */
  re: Float64Array;
  im: Float64Array;
  /** Σ |A_k|²/2: the variance of the sum of waves if the γ are linearly independent. */
  variance: number;
  /**
   * An estimate of the variance carried by the zeros above `height`, which are
   * left out: the same sum with the zeros replaced by their density
   * (1/2π) ln(qt/2π), which integrates to Σ_χ 2|w_χ|² (ln(qT/2π) + 1)/(2πT).
   */
  tailVariance: number;
}

/** The non-principal characters modulo q, replaced by the primitive characters that induce them. */
export function raceCharacters(q: number): Character[] {
  return characters(q)
    .filter((chi) => !chi.principal)
    .map(inducingCharacter);
}

export function raceWaves(q: number, a: number, b: number, height: number): RaceWaves {
  const all = characters(q);
  const phi = all.length;
  const gamma: number[] = [];
  const re: number[] = [];
  const im: number[] = [];
  let variance = 0;
  let tailVariance = 0;
  let constant = 0;
  let logCoefficient = 0;
  for (const chi of all) {
    if (chi.principal) continue;
    // w = (χ̄(b) − χ̄(a))/φ
    const wr = (chi.re[b % q] - chi.re[a % q]) / phi;
    const wi = -(chi.im[b % q] - chi.im[a % q]) / phi;
    if (Math.abs(wr) < 1e-12 && Math.abs(wi) < 1e-12) continue;
    const psi = inducingCharacter(chi);
    const conductor = psi.q;
    // −w · (ln L(0, χ), or ln L′(0, χ) − γ − ln ln x): only the real part survives the sum over χ.
    const atZero = logLAtZero(psi);
    constant -= wr * (atZero.re - (psi.odd ? 0 : EULER_GAMMA)) - wi * atZero.im;
    if (!psi.odd) logCoefficient += wr;
    tailVariance += (2 * (wr * wr + wi * wi) * (Math.log((conductor * height) / TWO_PI) + 1)) / (TWO_PI * height);
    for (const g of lZerosUpTo(chi, height)) {
      // 2w/(½ + iγ)
      const d = 0.25 + g * g;
      const ar = (2 * (wr * 0.5 + wi * g)) / d;
      const ai = (2 * (wi * 0.5 - wr * g)) / d;
      gamma.push(g);
      re.push(ar);
      im.push(ai);
      variance += (ar * ar + ai * ai) / 2;
    }
  }
  const flags = primeFlags(POWER_ROOT_LIMIT);
  const powers: [number, number][] = [];
  for (let p = 2; p <= POWER_ROOT_LIMIT; p++) {
    if (!flags[p]) continue;
    let power = p * p;
    for (let k = 2; power <= POWER_ROOT_LIMIT * POWER_ROOT_LIMIT; k++, power *= p) {
      const r = power % q;
      if (r === b % q) powers.push([power, 1 / k]);
      else if (r === a % q) powers.push([power, -1 / k]);
    }
  }
  powers.sort((x, y) => x[0] - y[0]);
  const powerBias = [0, 0];
  for (let k = 2; k <= 6; k++) powerBias.push((rootCount(q, b, k) - rootCount(q, a, k)) / (k * phi));
  const powerAt = Float64Array.from(powers, (x) => x[0]);
  const powerSum = new Float64Array(powers.length);
  let running = 0;
  powers.forEach((x, i) => (powerSum[i] = running += x[1]));
  return {
    q,
    a,
    b,
    bias: (rootCount(q, b) - rootCount(q, a)) / phi,
    powerAt,
    powerSum,
    powerBias,
    constant,
    logCoefficient,
    height,
    gamma: Float64Array.from(gamma),
    re: Float64Array.from(re),
    im: Float64Array.from(im),
    variance,
    tailVariance,
  };
}

/** The sum of waves Σ Re(A_k e^(iγ_k u)) at u = ln x. */
export function raceOscillation(waves: RaceWaves, u: number): number {
  const { gamma, re, im } = waves;
  let total = 0;
  for (let k = 0; k < gamma.length; k++) total += re[k] * Math.cos(gamma[k] * u) - im[k] * Math.sin(gamma[k] * u);
  return total;
}

/**
 * The mean of the race at u = ln x. Counting prime powers p^k with weight 1/k
 * has no bias; the count of primes alone differs from it by the powers with
 * k ≥ 2, so the mean is
 *   (Σ_{k ≥ 2} (1/k) [#{p^k ≤ x in class b} − #{p^k ≤ x in class a}]) · ln x/√x.
 * Up to x = 10⁸ the powers are counted exactly (they need only the primes up
 * to 10⁴). Beyond, the number of primes up to x^(1/k) is taken from Riemann's
 * R; the squares dominate, bias · R(√x) · ln x/(2√x) = bias · (1 + 2/ln x + …),
 * which tends to the bias slowly. The fading terms from s = 0 are included.
 */
export function raceMean(waves: RaceWaves, u: number): number {
  if (u > 120) return waves.bias * (1 + 2 / u + 8 / (u * u) + 48 / (u * u * u));
  const x = Math.exp(u);
  const fading = u > 1 ? (waves.constant + waves.logCoefficient * Math.log(u)) * u * Math.exp(-u / 2) : 0;
  if (x > POWER_ROOT_LIMIT * POWER_ROOT_LIMIT) {
    let smooth = 0;
    for (let k = 2; k < waves.powerBias.length; k++) {
      if (waves.powerBias[k] !== 0) smooth += waves.powerBias[k] * riemannR(Math.exp(u / k));
    }
    return fading + smooth * u * Math.exp(-u / 2);
  }
  // The last power ≤ x (with a whisker of tolerance for x = e^(ln n)).
  let lo = 0;
  let hi = waves.powerAt.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (waves.powerAt[mid] <= x * (1 + 1e-12)) lo = mid + 1;
    else hi = mid;
  }
  return fading + (lo ? (waves.powerSum[lo - 1] * u) / Math.sqrt(x) : 0);
}

/** The predicted value of (π(x; q, a) − π(x; q, b)) · ln x/√x at u = ln x. */
export function racePrediction(waves: RaceWaves, u: number): number {
  return raceMean(waves, u) + raceOscillation(waves, u);
}

/**
 * The prediction over a stretch of u = ln x, at full resolution: the range of
 * racePrediction inside each of `columns` equal columns. The waves from high
 * zeros are far narrower than a column, so a curve through one sample a column
 * would miss the brief dips; this steps every wave by a fixed rotation, a
 * quarter of a radian of the fastest at a time, and keeps the least and
 * greatest values met. The slowly varying mean is taken at the column's centre.
 */
export interface RaceEnvelope {
  waves: RaceWaves;
  from: number;
  to: number;
  columns: number;
  min: Float32Array;
  max: Float32Array;
  /** Columns completed. */
  done: number;
  stepsPerColumn: number;
  cos: Float64Array;
  sin: Float64Array;
  stepCos: Float64Array;
  stepSin: Float64Array;
}

export function makeRaceEnvelope(waves: RaceWaves, from: number, to: number, columns: number): RaceEnvelope {
  const n = waves.gamma.length;
  const top = waves.gamma.reduce((m, g) => Math.max(m, g), 1);
  const columnWidth = (to - from) / columns;
  const stepsPerColumn = Math.max(2, Math.ceil((columnWidth * top) / 0.25));
  const du = columnWidth / stepsPerColumn;
  const envelope: RaceEnvelope = {
    waves,
    from,
    to,
    columns,
    min: new Float32Array(columns),
    max: new Float32Array(columns),
    done: 0,
    stepsPerColumn,
    cos: new Float64Array(n),
    sin: new Float64Array(n),
    stepCos: new Float64Array(n),
    stepSin: new Float64Array(n),
  };
  for (let k = 0; k < n; k++) {
    envelope.cos[k] = Math.cos(waves.gamma[k] * from);
    envelope.sin[k] = Math.sin(waves.gamma[k] * from);
    envelope.stepCos[k] = Math.cos(waves.gamma[k] * du);
    envelope.stepSin[k] = Math.sin(waves.gamma[k] * du);
  }
  return envelope;
}

/** Fill in more columns for about `budgetMs` milliseconds. Returns true while there is more to do. */
export function advanceRaceEnvelope(envelope: RaceEnvelope, budgetMs = Infinity): boolean {
  const start = now();
  const { waves, cos, sin, stepCos, stepSin, stepsPerColumn, columns } = envelope;
  const { re, im } = waves;
  const n = cos.length;
  const columnWidth = (envelope.to - envelope.from) / columns;
  while (envelope.done < columns) {
    const mean = raceMean(waves, envelope.from + (envelope.done + 0.5) * columnWidth);
    let lo = Infinity;
    let hi = -Infinity;
    // Both ends of the column are sampled, so neighbouring columns share a value and the band has no gaps.
    for (let i = 0; i <= stepsPerColumn; i++) {
      let value = mean;
      for (let k = 0; k < n; k++) value += re[k] * cos[k] - im[k] * sin[k];
      if (value < lo) lo = value;
      if (value > hi) hi = value;
      if (i === stepsPerColumn) break;
      for (let k = 0; k < n; k++) {
        const c = cos[k];
        const s = sin[k];
        cos[k] = c * stepCos[k] - s * stepSin[k];
        sin[k] = s * stepCos[k] + c * stepSin[k];
      }
    }
    envelope.min[envelope.done] = lo;
    envelope.max[envelope.done] = hi;
    envelope.done++;
    if (now() - start >= budgetMs) break;
  }
  return envelope.done < columns;
}

/** The standard normal distribution function Φ(z), to about seven decimal places. */
export function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erfc = poly * Math.exp(-x * x);
  return z >= 0 ? 1 - erfc / 2 : erfc / 2;
}

/**
 * How much of the "time", measured uniformly in u = ln x, the limiting formula
 * bias + Σ Re(A_k e^(iγ_k u)) spends above zero. Each wave is advanced by a
 * fixed rotation per step, so a step costs a few multiplications per zero.
 * Two tallies are kept. `ahead` counts the samples at which the finite sum is
 * positive. `aheadWithTail` allows for the zeros that were left out: there are
 * infinitely many of them, each with a tiny amplitude, so (if their heights
 * are linearly independent) their total is close to a Gaussian of variance
 * `tailVariance`, and each sample adds the probability Φ(value/σ) that the
 * full sum is positive. Steps are grouped into batches, and the scatter of the
 * batch averages gives the sampling error.
 */
export interface BiasSampler {
  waves: RaceWaves;
  du: number;
  u: number;
  cos: Float64Array;
  sin: Float64Array;
  stepCos: Float64Array;
  stepSin: Float64Array;
  samples: number;
  ahead: number;
  aheadWithTail: number;
  batchSize: number;
  batchFill: number;
  batchAhead: number;
  /** The tail-corrected fraction ahead in each completed batch. */
  batches: number[];
}

export function makeBiasSampler(waves: RaceWaves, { start = 20, batchLength = 40 }: { start?: number; batchLength?: number } = {}): BiasSampler {
  const n = waves.gamma.length;
  const top = n ? waves.gamma.reduce((m, g) => Math.max(m, g), 0) : 1;
  // A quarter of a radian of the fastest wave per step.
  const du = 0.25 / top;
  const sampler: BiasSampler = {
    waves,
    du,
    u: start,
    cos: new Float64Array(n),
    sin: new Float64Array(n),
    stepCos: new Float64Array(n),
    stepSin: new Float64Array(n),
    samples: 0,
    ahead: 0,
    aheadWithTail: 0,
    batchSize: Math.max(1, Math.round(batchLength / du)),
    batchFill: 0,
    batchAhead: 0,
    batches: [],
  };
  for (let k = 0; k < n; k++) {
    sampler.cos[k] = Math.cos(waves.gamma[k] * start);
    sampler.sin[k] = Math.sin(waves.gamma[k] * start);
    sampler.stepCos[k] = Math.cos(waves.gamma[k] * du);
    sampler.stepSin[k] = Math.sin(waves.gamma[k] * du);
  }
  return sampler;
}

/** Take samples for about `budgetMs` milliseconds, or exactly `steps` of them if given. */
export function advanceBiasSampler(sampler: BiasSampler, budgetMs: number, steps = Infinity): void {
  const startTime = now();
  const { waves, cos, sin, stepCos, stepSin } = sampler;
  const { re, im, bias } = waves;
  const n = cos.length;
  const tailSigma = Math.sqrt(waves.tailVariance);
  let taken = 0;
  while (taken < steps) {
    for (let i = 0; i < 64 && taken < steps; i++, taken++) {
      let value = bias;
      for (let k = 0; k < n; k++) {
        const c = cos[k];
        const s = sin[k];
        value += re[k] * c - im[k] * s;
        cos[k] = c * stepCos[k] - s * stepSin[k];
        sin[k] = s * stepCos[k] + c * stepSin[k];
      }
      sampler.samples++;
      sampler.batchFill++;
      if (value > 0) sampler.ahead++;
      // Only within a few σ of zero can the missing zeros change the sign.
      const p = tailSigma > 0 && Math.abs(value) < 8 * tailSigma ? normalCdf(value / tailSigma) : value > 0 ? 1 : 0;
      sampler.aheadWithTail += p;
      sampler.batchAhead += p;
      if (sampler.batchFill === sampler.batchSize) {
        sampler.batches.push(sampler.batchAhead / sampler.batchSize);
        sampler.batchFill = 0;
        sampler.batchAhead = 0;
      }
    }
    sampler.u += 64 * sampler.du;
    if (steps === Infinity && now() - startTime >= budgetMs) break;
  }
}

/**
 * The fraction of the time ahead: `fraction` allows for the zeros left out,
 * `truncated` is the plain share of samples at which the finite sum is
 * positive; `error` is a standard error from the scatter of batches and `span`
 * the length of u covered.
 */
export function biasEstimate(sampler: BiasSampler): { fraction: number; truncated: number; error: number; span: number } {
  const fraction = sampler.samples ? sampler.aheadWithTail / sampler.samples : NaN;
  const truncated = sampler.samples ? sampler.ahead / sampler.samples : NaN;
  const m = sampler.batches.length;
  let error = NaN;
  if (m >= 4) {
    const mean = sampler.batches.reduce((x, y) => x + y, 0) / m;
    const spread = sampler.batches.reduce((x, y) => x + (y - mean) * (y - mean), 0) / (m - 1);
    error = Math.sqrt(spread / m);
  }
  return { fraction, truncated, error, span: sampler.samples * sampler.du };
}

// --- The Davenport–Heilbronn function -----------------------------------------------------

/** κ = (√(10 − 2√5) − 2)/(√5 − 1) = 0.284079…, the mixing constant of the Davenport–Heilbronn function. */
export const DH_KAPPA = (Math.sqrt(10 - 2 * Math.sqrt(5)) - 2) / (Math.sqrt(5) - 1);

/** The coefficients of the Davenport–Heilbronn function, periodic modulo 5: 0, 1, κ, −κ, −1. */
export const DH_COEFFICIENTS = [0, 1, DH_KAPPA, -DH_KAPPA, -1];
const NO_IMAGINARY = [0, 0, 0, 0, 0];

/** The character modulo 5 with χ(2) = i. */
export function characterMod5(): Character {
  const chi = characters(5).find((c) => c.re[2] === 0 && c.im[2] === 1);
  if (!chi) throw new Error('characterMod5: not found');
  return chi;
}

/**
 * The Davenport–Heilbronn function
 *   f(s) = ½(1 − iκ) L(s, χ) + ½(1 + iκ) L(s, χ̄),
 * with χ the character modulo 5 that has χ(2) = i. Its coefficients are real
 * and periodic modulo 5: 1, κ, −κ, −1, 0, so f(s) = 5^(−s) (ζ(s, ⅕) + κ ζ(s, ⅖)
 * − κ ζ(s, ⅗) − ζ(s, ⅘)). It satisfies f(s) = X(s) f(1 − s) with exactly the
 * factor X of an odd character modulo 5 (`dhFactor`), but it is a sum of two
 * Euler products and not an Euler product.
 */
export function davenportHeilbronn(s: Complex, terms?: number): Complex {
  if (s.re >= -1) return periodicSeries(5, DH_COEFFICIENTS, NO_IMAGINARY, s, terms);
  const mirror = periodicSeries(5, DH_COEFFICIENTS, NO_IMAGINARY, { re: 1 - s.re, im: -s.im }, terms);
  return cmul(dhFactor(s), mirror);
}

/**
 * The factor in f(s) = X(s) f(1 − s):
 *   X(s) = 5^(½ − s) · 2(2π)^(s − 1) Γ(1 − s) cos(πs/2) = (5/π)^(½ − s) Γ(1 − s/2)/Γ((1 + s)/2).
 * The second form is the one computed: it does not overflow at large heights.
 */
export function dhFactor(s: Complex): Complex {
  return functionalFactor(5, true, s);
}

/** The real function on the critical line for f: e^(iθ(t)) f(½ + it), with θ the angle of an odd character modulo 5. */
export function dhZ(t: number): number {
  const value = periodicSeries(5, DH_COEFFICIENTS, NO_IMAGINARY, { re: 0.5, im: t });
  const angle = thetaChi(5, true, t);
  return Math.cos(angle) * value.re - Math.sin(angle) * value.im;
}

/**
 * Newton's method for a zero of f from a starting guess, with the derivative
 * taken by a central difference. Returns null if it does not settle.
 */
export function newtonZero(f: (s: Complex) => Complex, guess: Complex, maxIterations = 40): Complex | null {
  let s = guess;
  const h = 1e-5;
  for (let i = 0; i < maxIterations; i++) {
    const value = f(s);
    const plus = f({ re: s.re + h, im: s.im });
    const minus = f({ re: s.re - h, im: s.im });
    const dr = (plus.re - minus.re) / (2 * h);
    const di = (plus.im - minus.im) / (2 * h);
    const d = dr * dr + di * di;
    if (!(d > 0)) return null;
    const stepRe = (value.re * dr + value.im * di) / d;
    const stepIm = (value.im * dr - value.re * di) / d;
    s = { re: s.re - stepRe, im: s.im - stepIm };
    if (!Number.isFinite(s.re) || !Number.isFinite(s.im)) return null;
    if (Math.hypot(stepRe, stepIm) < 1e-12) return s;
  }
  return null;
}

/** A function with a critical line: its values in the plane and a real function whose sign changes are its zeros on the line. */
export interface StripFunction {
  id: 'impostor' | 'genuine';
  conductor: number;
  value: (s: Complex, terms?: number) => Complex;
  z: (t: number) => number;
}

export const IMPOSTOR: StripFunction = { id: 'impostor', conductor: 5, value: davenportHeilbronn, z: dhZ };

/** L(s, χ) for the character modulo 5 with χ(2) = i: one of the two Euler products the impostor is made from. */
export function genuineMod5(): StripFunction {
  const chi = characterMod5();
  return { id: 'genuine', conductor: 5, value: (s, terms) => dirichletL(chi, s, terms), z: (t) => hardyZChi(chi, t) };
}

/**
 * A search of the critical strip, a block of height at a time. In each block
 * the zeros on the line are found by sign changes of the real function, and
 * the zeros in the whole box sigmaMin < σ < sigmaMax are counted by the
 * argument principle. If the box holds more than the line accounts for, the
 * half of the box to the right of the line is cut into smaller boxes, each
 * counted the same way, until every extra zero is cornered and can be
 * polished by Newton's method. Its mirror image 1 − ρ̄ is the other member of
 * the pair.
 */
export interface StripSearch {
  fn: StripFunction;
  sigmaMin: number;
  sigmaMax: number;
  from: number;
  /** The height up to which the search has run. */
  reached: number;
  /** Heights of the zeros found on the critical line. */
  onLine: number[];
  /** Zeros found to the right of the line (Re s > ½); each has a mirror image to the left. */
  offLine: Complex[];
  /** The sum of the argument-principle counts of the boxes searched. */
  boxCount: number;
  /** Values of the function computed. */
  evaluations: number;
  /** Blocks in which the box count and the zeros located did not agree. */
  mismatches: number;
}

export function makeStripSearch(
  fn: StripFunction,
  { sigmaMin = 0, sigmaMax = 1, from = 0.5 }: { sigmaMin?: number; sigmaMax?: number; from?: number } = {},
): StripSearch {
  return { fn, sigmaMin, sigmaMax, from, reached: from, onLine: [], offLine: [], boxCount: 0, evaluations: 0, mismatches: 0 };
}

/** Corner the zeros inside a box by repeated halving, then polish each with Newton's method. */
function cornerZeros(
  search: StripSearch,
  box: { sigmaMin: number; sigmaMax: number; tMin: number; tMax: number },
  expected: number,
  out: Complex[],
  depth = 0,
): void {
  if (expected <= 0) return;
  const f = (s: Complex) => search.fn.value(s);
  const width = box.sigmaMax - box.sigmaMin;
  const height = box.tMax - box.tMin;
  if (Math.max(width, height) < 0.06 || depth > 24) {
    const centre = { re: (box.sigmaMin + box.sigmaMax) / 2, im: (box.tMin + box.tMax) / 2 };
    const zero = newtonZero(f, centre);
    search.evaluations += 60;
    if (zero && !out.some((z) => Math.hypot(z.re - zero.re, z.im - zero.im) < 1e-7)) out.push(zero);
    return;
  }
  // Cut the longer side a little off-centre, so that a cut is unlikely to pass through a zero.
  const cut = 0.5 + 0.037 * (depth % 2 ? 1 : -1);
  const halves =
    width > height
      ? [
          { ...box, sigmaMax: box.sigmaMin + cut * width },
          { ...box, sigmaMin: box.sigmaMin + cut * width },
        ]
      : [
          { ...box, tMax: box.tMin + cut * height },
          { ...box, tMin: box.tMin + cut * height },
        ];
  const first = zerosInBox(f, halves[0]);
  search.evaluations += first.evaluations;
  const inFirst = Math.max(0, Math.min(expected, first.count));
  cornerZeros(search, halves[0], inFirst, out, depth + 1);
  cornerZeros(search, halves[1], expected - inFirst, out, depth + 1);
}

/** Search one more block of the strip. */
export function advanceStripSearch(search: StripSearch, blockHeight = 4): void {
  const { fn, sigmaMin, sigmaMax } = search;
  const f = (s: Complex) => fn.value(s);
  const tMin = search.reached;
  let tMax = tMin + blockHeight;
  // Keep the top edge of the box clear of zeros: nudge it until the count is clean.
  let count = zerosInBox(f, { sigmaMin, sigmaMax, tMin, tMax });
  search.evaluations += count.evaluations;
  for (let attempt = 0; attempt < 6 && count.unresolved > 0; attempt++) {
    tMax += 0.0731;
    count = zerosInBox(f, { sigmaMin, sigmaMax, tMin, tMax });
    search.evaluations += count.evaluations;
  }
  let line = signChangeZeros(fn.z, fn.conductor, tMin, tMax, 16);
  const off: Complex[] = [];
  if (count.count !== line.length) {
    // The mirror symmetry pairs zeros off the line, so the surplus is even: half of it lies to the right.
    const surplus = count.count - line.length;
    const right = { sigmaMin: 0.5 + 0.004, sigmaMax, tMin, tMax };
    const rightCount = zerosInBox(f, right);
    search.evaluations += rightCount.evaluations;
    cornerZeros(search, right, rightCount.unresolved ? Math.round(surplus / 2) : rightCount.count, off);
    if (line.length + 2 * off.length !== count.count) {
      // A close pair on the line may have been stepped over: look again on a finer grid.
      line = signChangeZeros(fn.z, fn.conductor, tMin, tMax, 128);
    }
    if (line.length + 2 * off.length !== count.count) search.mismatches++;
  }
  search.evaluations += Math.ceil((tMax - tMin) / scanStep(fn.conductor, tMax, 16));
  for (const g of line) search.onLine.push(g);
  off.sort((x, y) => x.im - y.im);
  for (const z of off) search.offLine.push(z);
  search.boxCount += count.count;
  search.reached = tMax;
}
