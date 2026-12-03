/**
 * φ⁴ theory when spacetime is a single point.
 *
 * The "field" is one real number x and the path integral is the ordinary
 * integral
 *
 *     Z(λ) = ∫ dx/√(2π) · exp(−x²/2 − λx⁴/4!).
 *
 * Everything a field theorist does to a real theory can be done to this one
 * exactly, and this file does it: the integral by quadrature, its Feynman
 * diagrams by enumerating Wick pairings, the perturbation series in exact
 * rational arithmetic, optimal truncation, Padé approximants, Borel–Padé
 * resummation, and the saddle points and steepest-descent contours of the
 * double-well integral in the complex plane.
 */
import { cabs, cadd, cdiv, cexp, cmul, complex, conj, cscale, csqrt, csub, type Complex } from './complex';

// ---------------------------------------------------------------------------
// Exact rationals
// ---------------------------------------------------------------------------

const B0 = BigInt(0);
const B1 = BigInt(1);

/** An exact fraction in lowest terms with a positive denominator. */
export interface Rational {
  num: bigint;
  den: bigint;
}

function bigAbs(a: bigint): bigint {
  return a < B0 ? -a : a;
}

function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== B0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

export function rational(num: bigint | number, den: bigint | number = 1): Rational {
  let n = BigInt(num);
  let d = BigInt(den);
  if (d === B0) throw new Error('zero denominator');
  if (d < B0) {
    n = -n;
    d = -d;
  }
  const g = bigGcd(n, d);
  return { num: n / g, den: d / g };
}

export function ratAdd(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function ratEquals(a: Rational, b: Rational): boolean {
  return a.num === b.num && a.den === b.den;
}

function bitLength(x: bigint): number {
  return bigAbs(x).toString(2).length;
}

/** n/d as a double, correct to rounding however long the integers are. */
function ratioToNumber(n: bigint, d: bigint): number {
  if (n === B0) return 0;
  const negative = n < B0 !== d < B0;
  const a = bigAbs(n);
  const b = bigAbs(d);
  const shift = bitLength(b) - bitLength(a) + 64;
  const q = shift >= 0 ? (a << BigInt(shift)) / b : a / (b << BigInt(-shift));
  const half = Math.pow(2, -shift / 2);
  return (negative ? -1 : 1) * Number(q) * half * half;
}

export function ratToNumber(a: Rational): number {
  return ratioToNumber(a.num, a.den);
}

/** "35/384", "−1/8", "3": a fraction as text with a true minus sign. */
export function ratToString(a: Rational): string {
  const sign = a.num < B0 ? '−' : '';
  const n = bigAbs(a.num).toString();
  return a.den === B1 ? sign + n : `${sign}${n}/${a.den.toString()}`;
}

/** n!! for odd n, with (−1)!! = 1: the number of ways to pair up n + 1 points. */
export function doubleFactorial(n: number): bigint {
  let out = B1;
  for (let k = n; k > 1; k -= 2) out *= BigInt(k);
  return out;
}

function factorial(n: number): bigint {
  let out = B1;
  for (let k = 2; k <= n; k++) out *= BigInt(k);
  return out;
}

function bigPow(base: number, exponent: number): bigint {
  let out = B1;
  const b = BigInt(base);
  for (let k = 0; k < exponent; k++) out *= b;
  return out;
}

// ---------------------------------------------------------------------------
// Wick pairings
// ---------------------------------------------------------------------------

/** Every way to join `points` points in pairs (there are (points − 1)!! of them). */
export function allPairings(points: number): [number, number][][] {
  if (points % 2 !== 0) return [];
  const out: [number, number][][] = [];
  const current: [number, number][] = [];
  const used = new Array<boolean>(points).fill(false);
  const recurse = () => {
    let a = 0;
    while (a < points && used[a]) a++;
    if (a === points) {
      out.push(current.map(([p, q]) => [p, q] as [number, number]));
      return;
    }
    used[a] = true;
    for (let b = a + 1; b < points; b++) {
      if (used[b]) continue;
      used[b] = true;
      current.push([a, b]);
      recurse();
      current.pop();
      used[b] = false;
    }
    used[a] = false;
  };
  recurse();
  return out;
}

// ---------------------------------------------------------------------------
// From pairings to Feynman diagrams
// ---------------------------------------------------------------------------

/** One Feynman diagram: an isomorphism class of the multigraphs that Wick pairings produce. */
export interface Diagram {
  vertices: number;
  externals: number;
  /**
   * A representative: nodes 0 … V − 1 are the four-legged vertices, nodes
   * V … V + E − 1 the external points. An edge [a, a] is a loop.
   */
  edges: [number, number][];
  /** Wick pairings that produce this diagram, over every labelling of the external legs. */
  pairings: number;
  /** Distinct ways to attach the labelled external legs to this shape. */
  labellings: number;
  /** S, so that each labelling collects pairings/labellings = (4!)^V V!/S pairings. */
  symmetryFactor: number;
  /** One piece. */
  connected: boolean;
  /** No piece without an external leg (no vacuum bubble). */
  bubbleFree: boolean;
  /** Independent loops: edges − nodes + pieces. */
  loops: number;
  /** labellings/S: the diagram's contribution to the coefficient of (−λ)^V. */
  weight: Rational;
}

export interface DiagramCensus {
  /** Total number of Wick pairings to enumerate, (4V + E − 1)!!. */
  total: number;
  /** Do one slice of work (at most about ten thousand pairings); false when finished. */
  step(): boolean;
  /** Fraction of the work done, 0 … 1. */
  progress(): number;
  pairingsSeen(): number;
  /** The diagrams; only valid once step() has returned false. */
  result(): Diagram[];
}

/** Largest number of legs the census accepts: 17!! = 34,459,425 pairings. */
export const MAX_LEGS = 18;

function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  const recurse = (prefix: number[], rest: number[]) => {
    if (rest.length === 0) {
      out.push(prefix);
      return;
    }
    rest.forEach((r, i) => recurse([...prefix, r], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  recurse(
    [],
    Array.from({ length: n }, (_, i) => i),
  );
  return out;
}

function sortSmall(a: number[] | Int32Array, n: number) {
  for (let i = 1; i < n; i++) {
    const v = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > v) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = v;
  }
}

/** A sorted list of edge codes as one integer (exact: base^n stays below 2^53). */
function pack(codes: number[] | Int32Array, n: number, base: number): number {
  let key = 0;
  for (let i = 0; i < n; i++) key = key * base + codes[i];
  return key;
}

function unpack(key: number, n: number, base: number): number[] {
  const codes = new Array<number>(n);
  let k = key;
  for (let i = n - 1; i >= 0; i--) {
    codes[i] = k % base;
    k = Math.floor(k / base);
  }
  return codes;
}

function describeGraph(V: number, E: number, edges: [number, number][]) {
  const nodes = V + E;
  const parent = Array.from({ length: nodes }, (_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (const [a, b] of edges) parent[find(a)] = find(b);
  const roots = new Set<number>();
  const withExternal = new Set<number>();
  for (let i = 0; i < nodes; i++) {
    roots.add(find(i));
    if (i >= V) withExternal.add(find(i));
  }
  return {
    connected: roots.size === 1,
    bubbleFree: roots.size === withExternal.size,
    loops: edges.length - nodes + roots.size,
  };
}

/**
 * Enumerate every Wick pairing of the 4V legs of V four-point vertices and E
 * external legs, turn each into a multigraph (loops and multiple lines
 * allowed), and sort the multigraphs into isomorphism classes.
 *
 * The legs of a vertex are interchangeable and so are the vertices, a group
 * of (4!)^V V! relabellings that leave a diagram's value unchanged. External
 * legs are labelled, as they are in a correlation function; shapes that
 * differ only by which external leg is which are collected into one Diagram
 * and counted in `labellings`.
 */
export function makeDiagramCensus(V: number, E: number): DiagramCensus {
  const legs = 4 * V + E;
  if (legs % 2 !== 0 || legs > MAX_LEGS) throw new Error('unsupported number of legs');
  const half = legs / 2;
  const nodes = Math.max(1, V + E);
  // An edge between nodes p ≤ q is the code p·nodes + q.
  const base = nodes * nodes;
  const nodeOf = (leg: number) => (leg < 4 * V ? leg >> 2 : V + leg - 4 * V);
  const legCode = new Int32Array(legs * legs);
  for (let a = 0; a < legs; a++) {
    for (let b = 0; b < legs; b++) {
      const p = nodeOf(a);
      const q = nodeOf(b);
      legCode[a * legs + b] = Math.min(p, q) * nodes + Math.max(p, q);
    }
  }

  // Phase 1: pairings → labelled multigraphs, counted.
  const labelled = new Map<number, number>();
  const codes = new Int32Array(Math.max(half, 1));
  const scratch = new Int32Array(Math.max(half, 1));
  let seen = 0;
  const recurse = (used: number, depth: number) => {
    if (depth === half) {
      for (let i = 0; i < half; i++) scratch[i] = codes[i];
      sortSmall(scratch, half);
      const key = pack(scratch, half, base);
      labelled.set(key, (labelled.get(key) ?? 0) + 1);
      seen++;
      return;
    }
    let a = 0;
    while ((used >> a) & 1) a++;
    const usedA = used | (1 << a);
    for (let b = a + 1; b < legs; b++) {
      if ((used >> b) & 1) continue;
      codes[depth] = legCode[a * legs + b];
      recurse(usedA | (1 << b), depth + 1);
    }
  };

  // Split the enumeration at a fixed depth so that each slice is about ten thousand pairings.
  const prefixDepth = Math.min(legs >= 18 ? 3 : 2, half);
  const prefixes: { used: number; codes: number[] }[] = [];
  const buildPrefixes = (used: number, soFar: number[]) => {
    if (soFar.length === prefixDepth) {
      prefixes.push({ used, codes: soFar });
      return;
    }
    let a = 0;
    while ((used >> a) & 1) a++;
    for (let b = a + 1; b < legs; b++) {
      if ((used >> b) & 1) continue;
      buildPrefixes(used | (1 << a) | (1 << b), [...soFar, legCode[a * legs + b]]);
    }
  };
  buildPrefixes(0, []);
  let prefixIndex = 0;

  // Phase 2: labelled multigraphs → isomorphism classes.
  const nodePerms: { map: number[]; externalsFixed: boolean }[] = [];
  for (const pv of permutations(V)) {
    for (const pe of permutations(E)) {
      nodePerms.push({ map: [...pv, ...pe.map((e) => V + e)], externalsFixed: pe.every((e, i) => e === i) });
    }
  }
  let entries: [number, number][] | null = null;
  let entryIndex = 0;
  const shapes = new Map<number, { pairings: number; labels: Set<number> }>();
  const classify = (key: number, count: number) => {
    const edgeCodes = unpack(key, half, base);
    const image = new Array<number>(half);
    let shapeKey = Infinity;
    let labelKey = Infinity;
    for (const perm of nodePerms) {
      for (let i = 0; i < half; i++) {
        const p = perm.map[Math.floor(edgeCodes[i] / nodes)];
        const q = perm.map[edgeCodes[i] % nodes];
        image[i] = p < q ? p * nodes + q : q * nodes + p;
      }
      sortSmall(image, half);
      const k = pack(image, half, base);
      if (k < shapeKey) shapeKey = k;
      if (perm.externalsFixed && k < labelKey) labelKey = k;
    }
    let shape = shapes.get(shapeKey);
    if (!shape) {
      shape = { pairings: 0, labels: new Set() };
      shapes.set(shapeKey, shape);
    }
    shape.pairings += count;
    shape.labels.add(labelKey);
  };

  const total = Number(doubleFactorial(legs - 1));
  const groupOrder = Number(bigPow(24, V) * factorial(V));
  let done = false;

  return {
    total,
    step() {
      if (done) return false;
      if (prefixIndex < prefixes.length) {
        const prefix = prefixes[prefixIndex++];
        prefix.codes.forEach((c, i) => (codes[i] = c));
        recurse(prefix.used, prefixDepth);
        return true;
      }
      if (!entries) entries = [...labelled.entries()];
      const stop = Math.min(entries.length, entryIndex + 64);
      for (; entryIndex < stop; entryIndex++) classify(entries[entryIndex][0], entries[entryIndex][1]);
      if (entryIndex >= entries.length) done = true;
      return !done;
    },
    progress() {
      if (done) return 1;
      const first = prefixIndex / prefixes.length;
      const second = entries && entries.length > 0 ? entryIndex / entries.length : 0;
      return 0.8 * first + 0.2 * second;
    },
    pairingsSeen: () => seen,
    result() {
      const out: Diagram[] = [];
      for (const [key, shape] of shapes) {
        const edges = unpack(key, half, base).map((c) => [Math.floor(c / nodes), c % nodes] as [number, number]);
        const labellings = shape.labels.size;
        const symmetryFactor = (groupOrder * labellings) / shape.pairings;
        out.push({
          vertices: V,
          externals: E,
          edges,
          pairings: shape.pairings,
          labellings,
          symmetryFactor,
          ...describeGraph(V, E, edges),
          weight: rational(labellings, symmetryFactor),
        });
      }
      out.sort(
        (a, b) =>
          Number(b.connected) - Number(a.connected) ||
          Number(b.bubbleFree) - Number(a.bubbleFree) ||
          a.symmetryFactor / a.labellings - b.symmetryFactor / b.labellings ||
          a.loops - b.loops,
      );
      return out;
    },
  };
}

/** The diagrams with V vertices and E external legs, computed in one go. */
export function feynmanDiagrams(V: number, E: number): Diagram[] {
  const census = makeDiagramCensus(V, E);
  while (census.step());
  return census.result();
}

/** Σ labellings/S over a set of diagrams, exactly. */
export function sumOfWeights(diagrams: Diagram[]): Rational {
  return diagrams.reduce((sum, d) => ratAdd(sum, d.weight), rational(0));
}

/** (4V + E − 1)!!/((4!)^V V!): all pairings divided by the relabellings of the vertices. */
export function pairingCoefficient(V: number, E: number): Rational {
  return rational(doubleFactorial(4 * V + E - 1), bigPow(24, V) * factorial(V));
}

// ---------------------------------------------------------------------------
// The perturbation series, exactly
// ---------------------------------------------------------------------------

/**
 * Z, log Z (connected vacuum diagrams), ⟨x²⟩ (the propagator) and the
 * connected four-point function ⟨x⁴⟩ − 3⟨x²⟩².
 */
export type Observable = 'Z' | 'logZ' | 'x2' | 'x4c';

/** Highest order for which coefficients are kept. */
const MAX_ORDER = 40;

/*
 * With μ = −λ/24 every series here is Σ I_k μ^k/k! with integer I_k, so the
 * algebra (products, quotients, logarithms) needs only integers and binomial
 * coefficients; fractions appear once, at the end.
 */
const BINOMIAL: bigint[][] = [];
for (let n = 0; n <= MAX_ORDER; n++) {
  BINOMIAL.push([]);
  for (let k = 0; k <= n; k++) {
    BINOMIAL[n].push(k === 0 || k === n ? B1 : BINOMIAL[n - 1][k - 1] + BINOMIAL[n - 1][k]);
  }
}

/** (4k + E − 1)!!: the Gaussian moment ⟨x^(4k + E)⟩. */
function momentIntegers(E: number): bigint[] {
  return Array.from({ length: MAX_ORDER + 1 }, (_, k) => doubleFactorial(4 * k + E - 1));
}

function quotient(G: bigint[], F: bigint[]): bigint[] {
  const Q: bigint[] = [];
  for (let k = 0; k <= MAX_ORDER; k++) {
    let q = G[k];
    for (let j = 0; j < k; j++) q -= BINOMIAL[k][j] * Q[j] * F[k - j];
    Q.push(q);
  }
  return Q;
}

function product(A: bigint[], B: bigint[]): bigint[] {
  return Array.from({ length: MAX_ORDER + 1 }, (_, k) => {
    let s = B0;
    for (let j = 0; j <= k; j++) s += BINOMIAL[k][j] * A[j] * B[k - j];
    return s;
  });
}

/** Cumulants from moments: the logarithm of a series with F₀ = 1. */
function logarithm(F: bigint[]): bigint[] {
  const L: bigint[] = [B0];
  for (let k = 1; k <= MAX_ORDER; k++) {
    let l = F[k];
    for (let j = 1; j < k; j++) l -= BINOMIAL[k - 1][j - 1] * L[j] * F[k - j];
    L.push(l);
  }
  return L;
}

const seriesCache = new Map<Observable, Rational[]>();

/** Exact coefficients of λ⁰ … λ^maxOrder in the perturbation series of an observable. */
export function seriesCoefficients(observable: Observable, maxOrder = MAX_ORDER): Rational[] {
  if (maxOrder > MAX_ORDER) throw new Error(`at most ${MAX_ORDER} orders are kept`);
  let all = seriesCache.get(observable);
  if (!all) {
    const F = momentIntegers(0);
    let integers: bigint[];
    if (observable === 'Z') integers = F;
    else if (observable === 'logZ') integers = logarithm(F);
    else {
      const x2 = quotient(momentIntegers(2), F);
      if (observable === 'x2') integers = x2;
      else {
        const x4 = quotient(momentIntegers(4), F);
        const square = product(x2, x2);
        integers = x4.map((v, k) => v - BigInt(3) * square[k]);
      }
    }
    let scale = B1;
    all = integers.map((v, k) => {
      if (k > 0) scale *= BigInt(-24 * k);
      return rational(v, scale);
    });
    seriesCache.set(observable, all);
  }
  return all.slice(0, maxOrder + 1);
}

/** The same coefficients as floating-point numbers. */
export function seriesNumbers(observable: Observable, maxOrder = MAX_ORDER): number[] {
  return seriesCoefficients(observable, maxOrder).map(ratToNumber);
}

/**
 * The series with every sign made positive, Σ (λ/24)^k (4k − 1)!!/k!. It is
 * the series of Z continued to negative coupling, and also (see the tests)
 * the series of the double-well integral about either of its minima.
 */
export function sameSignCoefficients(maxOrder = MAX_ORDER): Rational[] {
  return seriesCoefficients('Z', maxOrder).map((c) => ({ num: bigAbs(c.num), den: c.den }));
}

/** Partial sums S_0, S_1, … of Σ c_k λ^k. */
export function partialSums(coefficients: number[], lambda: number): number[] {
  const out: number[] = [];
  let sum = 0;
  let power = 1;
  for (const c of coefficients) {
    sum += c * power;
    out.push(sum);
    power *= lambda;
  }
  return out;
}

/** The order k at which |c_k λ^k| is smallest. */
export function smallestTermOrder(coefficients: number[], lambda: number): number {
  let best = 0;
  let bestSize = Infinity;
  let power = 1;
  coefficients.forEach((c, k) => {
    const size = Math.abs(c * power);
    if (size < bestSize) {
      bestSize = size;
      best = k;
    }
    power *= lambda;
  });
  return best;
}

/**
 * Optimal truncation: stop just before the smallest term (but keep at least
 * the zeroth). The smallest term estimates the error that remains.
 */
export function optimalTruncation(
  coefficients: number[],
  lambda: number,
): { order: number; value: number; smallestTerm: number } {
  const k = smallestTermOrder(coefficients, lambda);
  const order = Math.max(0, k - 1);
  return {
    order,
    value: partialSums(coefficients.slice(0, order + 1), lambda)[order],
    smallestTerm: Math.abs(coefficients[k] * Math.pow(lambda, k)),
  };
}

// ---------------------------------------------------------------------------
// The exact answers, by quadrature
// ---------------------------------------------------------------------------

const SQRT_2PI = Math.sqrt(2 * Math.PI);

/**
 * ∫ dx/√(2π) · x^power · exp(−sign·x²/2 − λx⁴/24) over the real line, by the
 * trapezoid rule, which converges faster than any power of the step for an
 * integrand like this one. sign = +1 is the single well of the lesson,
 * sign = −1 the double well (which needs λ > 0).
 */
export function quarticIntegral(lambda: number, power = 0, sign: 1 | -1 = 1, points = 600): number {
  if (lambda < 0 || (lambda === 0 && sign < 0)) return Infinity;
  if (power % 2 === 1) return 0;
  // Integrate out to where the weight has fallen by e^(−90) from its peak.
  const C = 90 + 4 * power;
  let L: number;
  if (sign > 0) L = lambda > 0 ? Math.sqrt((6 / lambda) * (Math.sqrt(1 + (2 * lambda * C) / 3) - 1)) : Math.sqrt(2 * C);
  else L = Math.sqrt(6 / lambda + Math.sqrt((24 * C) / lambda));
  const h = L / points;
  let sum = 0;
  for (let i = 1; i <= points; i++) {
    const x = i * h;
    const x2 = x * x;
    sum += Math.pow(x, power) * Math.exp(-sign * 0.5 * x2 - (lambda * x2 * x2) / 24);
  }
  const centre = power === 0 ? 1 : 0;
  return ((centre + 2 * sum) * h) / SQRT_2PI;
}

/** The exact value of an observable at coupling λ ≥ 0. */
export function exactObservable(observable: Observable, lambda: number): number {
  const Z = quarticIntegral(lambda);
  if (observable === 'Z') return Z;
  if (observable === 'logZ') return Math.log(Z);
  const x2 = quarticIntegral(lambda, 2) / Z;
  if (observable === 'x2') return x2;
  return quarticIntegral(lambda, 4) / Z - 3 * x2 * x2;
}

/**
 * The best any partial sum of the series can do at coupling λ: the order at
 * which the error against the exact answer is smallest, and that error.
 */
export function bestTruncation(observable: Observable, lambda: number): { order: number; error: number } {
  const exact = exactObservable(observable, lambda);
  let order = 0;
  let error = Infinity;
  partialSums(seriesNumbers(observable), lambda).forEach((s, k) => {
    const e = Math.abs(s - exact);
    if (e < error) {
      error = e;
      order = k;
    }
  });
  return { order, error };
}

/** Slope of the least-squares straight line through the points (x, y). */
export function leastSquaresSlope(xs: number[], ys: number[]): number {
  const n = xs.length;
  const mx = xs.reduce((a, v) => a + v, 0) / n;
  const my = ys.reduce((a, v) => a + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) * (xs[i] - mx);
  }
  return sxy / sxx;
}

/** Γ(x) for x > 0 (Lanczos, g = 7). */
function gamma(x: number): number {
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  const y = x - 1;
  let a = c[0];
  for (let i = 1; i < g + 2; i++) a += c[i] / (y + i);
  const t = y + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, y + 0.5) * Math.exp(-t) * a;
}

/**
 * Z(λ) from the strong-coupling expansion, in which the Gaussian is expanded
 * instead of the quartic term:
 *   Z = (1/√(2π)) Σ_n (−½)^n/n! · ½ (24/λ)^((2n+1)/4) Γ((2n+1)/4).
 * Unlike the series in λ this one converges for every λ > 0; it is an
 * independent check on the quadrature (accurate for λ of order one and up).
 */
export function partitionStrongCoupling(lambda: number, terms = 120): number {
  const r = Math.pow(24 / lambda, 0.25);
  let sum = 0;
  let prefactor = 0.5 * r; // (−½)^n/n! · ½ r^(2n+1)
  for (let n = 0; n < terms; n++) {
    sum += prefactor * gamma((2 * n + 1) / 4);
    prefactor *= (-0.5 * r * r) / (n + 1);
  }
  return sum / SQRT_2PI;
}

// ---------------------------------------------------------------------------
// Padé approximants
// ---------------------------------------------------------------------------

/** A rational function P(z)/Q(z) with Q(0) = 1; arrays hold coefficients of z⁰, z¹, … */
export interface Pade {
  p: number[];
  q: number[];
}

/**
 * The Padé approximant [L/M] that reproduces every coefficient given (L + M
 * + 1 of them). By default M = ⌈n/2⌉ and L = ⌊n/2⌋ for coefficients up to
 * zⁿ: the diagonal approximant, or the one just below it.
 *
 * The linear system for Q is badly conditioned (hopeless in floating point
 * beyond a dozen terms), so it is solved exactly over the integers by
 * fraction-free elimination and only the answer is rounded.
 */
export function pade(coefficients: Rational[], denominatorDegree?: number): Pade {
  const n = coefficients.length - 1;
  const M = denominatorDegree ?? Math.ceil(n / 2);
  const L = n - M;
  if (n < 0 || M < 0 || L < 0) throw new Error('not enough coefficients');
  // Common denominator: c_k = C[k]/D.
  let D = B1;
  for (const c of coefficients) D = (D / bigGcd(D, c.den)) * c.den;
  const C = coefficients.map((c) => c.num * (D / c.den));
  const at = (k: number) => (k >= 0 ? C[k] : B0);

  // Σ_{j=1..M} q_j C[L+i−j] = −C[L+i], i = 1 … M.
  const a: bigint[][] = [];
  for (let i = 1; i <= M; i++) {
    const row: bigint[] = [];
    for (let j = 1; j <= M; j++) row.push(at(L + i - j));
    row.push(-at(L + i));
    a.push(row);
  }
  let previous = B1;
  for (let k = 0; k < M; k++) {
    if (a[k][k] === B0) {
      const swap = a.findIndex((row, r) => r > k && row[k] !== B0);
      if (swap < 0) throw new Error('degenerate Padé table');
      [a[k], a[swap]] = [a[swap], a[k]];
    }
    for (let i = k + 1; i < M; i++) {
      for (let j = k + 1; j <= M; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / previous;
      a[i][k] = B0;
    }
    previous = a[k][k];
  }
  // q_j = numerators[j]/Δ with Δ the last pivot.
  const delta = M > 0 ? a[M - 1][M - 1] : B1;
  const numerators = new Array<bigint>(M + 1).fill(B0);
  numerators[0] = delta;
  for (let i = M - 1; i >= 0; i--) {
    let s = delta * a[i][M];
    for (let j = i + 1; j < M; j++) s -= a[i][j] * numerators[j + 1];
    numerators[i + 1] = s / a[i][i];
  }
  const q = numerators.map((v) => ratioToNumber(v, delta));
  const p: number[] = [];
  for (let i = 0; i <= L; i++) {
    let s = B0;
    for (let j = 0; j <= Math.min(i, M); j++) s += numerators[j] * C[i - j];
    p.push(ratioToNumber(s, delta * D));
  }
  return { p, q };
}

function horner(coefficients: number[], z: Complex): Complex {
  let re = 0;
  let im = 0;
  for (let k = coefficients.length - 1; k >= 0; k--) {
    const r = re * z.re - im * z.im + coefficients[k];
    im = re * z.im + im * z.re;
    re = r;
  }
  return { re, im };
}

function hornerReal(coefficients: number[], x: number): number {
  let s = 0;
  for (let k = coefficients.length - 1; k >= 0; k--) s = s * x + coefficients[k];
  return s;
}

/** Evaluate a Padé approximant at a real or complex point. */
export function padeValue(approximant: Pade, x: number): number {
  return hornerReal(approximant.p, x) / hornerReal(approximant.q, x);
}

export function padeEval(approximant: Pade, z: Complex): Complex {
  return cdiv(horner(approximant.p, z), horner(approximant.q, z));
}

/**
 * The poles of a Padé approximant that lie on the real axis, found by
 * scanning for sign changes of Q on a logarithmic grid and bisecting. For the
 * series in this file all the poles are real. Positions are good to a few
 * digits (Q is evaluated in floating point), which is ample for a picture.
 */
export function realPoles(approximant: Pade): number[] {
  const out: number[] = [];
  const steps = 6000;
  const lo = Math.log(1e-5);
  const hi = Math.log(1e10);
  for (const sign of [-1, 1]) {
    const f = (u: number) => hornerReal(approximant.q, sign * Math.exp(u));
    let previousU = lo;
    let previousF = f(lo);
    for (let i = 1; i <= steps; i++) {
      const u = lo + ((hi - lo) * i) / steps;
      const value = f(u);
      if (previousF * value < 0) {
        let a = previousU;
        let b = u;
        let fa = previousF;
        for (let it = 0; it < 60; it++) {
          const mid = 0.5 * (a + b);
          const fm = f(mid);
          if (fa * fm <= 0) b = mid;
          else {
            a = mid;
            fa = fm;
          }
        }
        out.push(sign * Math.exp(0.5 * (a + b)));
      }
      previousU = u;
      previousF = value;
    }
  }
  return out.sort((x, y) => x - y);
}

// ---------------------------------------------------------------------------
// Borel–Padé resummation
// ---------------------------------------------------------------------------

/** Divide the k-th coefficient by k!. */
export function borelTransform(coefficients: Rational[]): Rational[] {
  let f = B1;
  return coefficients.map((c, k) => {
    if (k > 0) f *= BigInt(k);
    return rational(c.num, c.den * f);
  });
}

/** The Padé approximant of the Borel transform of a series. */
export function borelPade(coefficients: Rational[]): Pade {
  return pade(borelTransform(coefficients));
}

/**
 * The Borel sum ∫ e^(−t) B(λt) dt along the ray from 0 at angle θ to the
 * positive axis, with B a Padé approximant of the Borel transform.
 *
 * θ = 0 is the ordinary Borel sum. When B has singularities on the positive
 * axis the integral there does not exist, and θ = ±π/4 gives the two
 * "lateral" sums that pass above and below them.
 *
 * Substituting t = e^(u + iθ) makes the integrand analytic in a strip around
 * the real u axis whatever λ is, so the trapezoid rule in u converges
 * geometrically.
 */
export function borelSum(approximant: Pade, lambda: number | Complex, theta = 0): Complex {
  const l = typeof lambda === 'number' ? complex(lambda, 0) : lambda;
  const h = theta === 0 ? 0.2 : 0.08;
  const uMax = Math.log(60 / Math.cos(theta));
  const uMin = -40;
  const steps = Math.ceil((uMax - uMin) / h);
  const phase = complex(Math.cos(theta), Math.sin(theta));
  let sum = complex(0, 0);
  for (let i = 0; i <= steps; i++) {
    const t = cscale(phase, Math.exp(uMin + i * h));
    const term = cmul(cmul(cexp(cscale(t, -1)), padeEval(approximant, cmul(l, t))), t);
    sum = cadd(sum, term);
  }
  return cscale(sum, h);
}

// ---------------------------------------------------------------------------
// The double well: saddle points and steepest-descent contours
// ---------------------------------------------------------------------------

/** S(x) = −x²/2 + λx⁴/4!, for complex x and λ. */
export function doubleWellAction(x: Complex, lambda: Complex): Complex {
  const x2 = cmul(x, x);
  return cadd(cscale(x2, -0.5), cscale(cmul(lambda, cmul(x2, x2)), 1 / 24));
}

function doubleWellSlope(x: Complex, lambda: Complex): Complex {
  return cadd(cscale(x, -1), cscale(cmul(lambda, cmul(x, cmul(x, x))), 1 / 6));
}

/** The three saddle points: −√(6/λ), 0 and +√(6/λ). The outer two have S = −3/(2λ). */
export function doubleWellSaddles(lambda: Complex): [Complex, Complex, Complex] {
  const r = csqrt(cdiv(complex(6, 0), lambda));
  return [cscale(r, -1), complex(0, 0), r];
}

/**
 * Half of the steepest-descent contour (Lefschetz thimble) through a saddle:
 * the curve leaving it on one side along which Im S is constant and Re S
 * rises, so that e^(−S) falls as fast as possible. Followed by fourth-order
 * Runge–Kutta at unit speed until it leaves the disc |x| < radius or runs
 * into another saddle.
 */
export function steepestDescentPath(
  saddle: Complex,
  lambda: Complex,
  side: 1 | -1,
  { radius = 8, step = 0.02, maxSteps = 4000 }: { radius?: number; step?: number; maxSteps?: number } = {},
): Complex[] {
  // S″ v² must be real and positive.
  const curvature = cadd(complex(-1, 0), cscale(cmul(lambda, cmul(saddle, saddle)), 0.5));
  const angle = -Math.atan2(curvature.im, curvature.re) / 2;
  const direction = cscale(complex(Math.cos(angle), Math.sin(angle)), side);
  const velocity = (x: Complex): Complex | null => {
    const g = conj(doubleWellSlope(x, lambda));
    const size = cabs(g);
    return size < 1e-7 ? null : cscale(g, 1 / size);
  };
  const path: Complex[] = [saddle];
  let x = cadd(saddle, cscale(direction, 1e-3));
  path.push(x);
  for (let i = 0; i < maxSteps; i++) {
    const k1 = velocity(x);
    if (!k1) break;
    const k2 = velocity(cadd(x, cscale(k1, step / 2)));
    if (!k2) break;
    const k3 = velocity(cadd(x, cscale(k2, step / 2)));
    if (!k3) break;
    const k4 = velocity(cadd(x, cscale(k3, step)));
    if (!k4) break;
    const move = cscale(cadd(cadd(k1, cscale(k2, 2)), cadd(cscale(k3, 2), k4)), step / 6);
    x = cadd(x, move);
    path.push(x);
    if (cabs(x) > radius) break;
    // Close to another saddle the contour ends there (a Stokes line).
    if (cabs(doubleWellSlope(x, lambda)) < 2 * step && cabs(csub(x, saddle)) > 0.2) break;
  }
  return path;
}

/** ∫ dx/√(2π) e^(−S(x)) along a polyline in the complex plane (trapezoid rule). */
export function integrateAlongPath(path: Complex[], lambda: Complex): Complex {
  let sum = complex(0, 0);
  let previous = cexp(cscale(doubleWellAction(path[0], lambda), -1));
  for (let i = 1; i < path.length; i++) {
    const value = cexp(cscale(doubleWellAction(path[i], lambda), -1));
    sum = cadd(sum, cmul(cscale(cadd(previous, value), 0.5), csub(path[i], path[i - 1])));
    previous = value;
  }
  return cscale(sum, 1 / SQRT_2PI);
}

/**
 * The contribution of one minimum of the double well, e^(3/(2λ))/√2 times the
 * lateral Borel sum of its (same-sign) perturbation series, using the first
 * `terms` coefficients. `side` = +1 passes above the singularities on the
 * positive Borel axis, −1 below. The exact answers are ½ Z_dw ± (i/2) Z.
 */
export function wellContribution(lambda: number, terms: number, side: 1 | -1): Complex {
  const sum = borelSum(borelPade(sameSignCoefficients(terms - 1)), lambda, (side * Math.PI) / 4);
  return cscale(sum, Math.exp(3 / (2 * lambda)) / Math.SQRT2);
}

/**
 * The perturbation series of the double-well integral about its minimum
 * x₀ = √(6/λ), computed directly: with x = x₀ + v/√2 the action is
 * −3/(2λ) + v²/2 + √(λ/48) v³ + (λ/96) v⁴, and expanding the cubic and
 * quartic terms against the Gaussian gives
 *   c_k = Σ_{j+l=k} (−1)^l (6j + 4l − 1)!! / ((2j)! l! 48^j 96^l).
 */
export function wellSeriesCoefficients(maxOrder: number): Rational[] {
  const out: Rational[] = [];
  for (let k = 0; k <= maxOrder; k++) {
    let sum = rational(0);
    for (let j = 0; j <= k; j++) {
      const l = k - j;
      const num = doubleFactorial(6 * j + 4 * l - 1) * BigInt(l % 2 === 0 ? 1 : -1);
      sum = ratAdd(sum, rational(num, factorial(2 * j) * factorial(l) * bigPow(48, j) * bigPow(96, l)));
    }
    out.push(sum);
  }
  return out;
}
