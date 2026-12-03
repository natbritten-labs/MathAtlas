/**
 * Exotic spheres: how many smooth structures a sphere can carry, and Brieskorn's spheres cut out by
 * polynomial equations.
 *
 *  - Bernoulli numbers as exact fractions (BigInt).
 *  - |bP₄ₖ|, the exotic (4k − 1)-spheres that bound parallelisable manifolds (Kervaire and Milnor 1963):
 *        |bP₄ₖ| = 2^(2k−2) · (2^(2k−1) − 1) · numerator(4|B₂ₖ|/k),   k ≥ 2.
 *    (The same number is a_k · 2^(2k−2) · (2^(2k−1) − 1) · numerator(|B₂ₖ|/4k) with a_k = 1 for k even
 *    and 2 for k odd; the tests check that the two forms agree. Mixing them — a_k together with
 *    numerator(4B₂ₖ/k) — gives the wrong answer 1984 for k = 3.) Values: 28, 992, 8128, 261 632, …
 *  - |Θₙ|, the group of homotopy n-spheres, for 1 ≤ n ≤ 20, from the Kervaire–Milnor exact sequence
 *        0 → bPₙ₊₁ → Θₙ → coker Jₙ → ℤ/2  (the last map is the Kervaire invariant),
 *    with the stable stems πₙˢ taken from Toda, “Composition Methods in Homotopy Groups of Spheres”
 *    (Annals of Mathematics Studies 49, 1962), as tabulated in Ravenel, “Complex Cobordism and Stable
 *    Homotopy Groups of Spheres” (1986), and the image of J from Adams (J(X) IV, 1966).
 *  - Brieskorn links Σ(a₁, …, aₘ) = {z₁^a₁ + … + zₘ^aₘ = 0} ∩ S^(2m−1), a manifold of dimension 2m − 3:
 *    Brieskorn’s graph criterion for a homology sphere (exactly as stated in Brieskorn, “Beispiele zur
 *    Differentialtopologie von Singularitäten”, Inventiones 2, 1966, and in Milnor’s “Singular Points of
 *    Complex Hypersurfaces”, 1968), cross-checked against the Alexander polynomial at t = 1 (Milnor and
 *    Orlik’s product over roots of unity), and the signature of the Milnor fibre by Brieskorn’s
 *    lattice-point count, which gives the class in Θ₇ ≅ ℤ/28 as σ/8 mod 28.
 *
 * All exponents are integers ≥ 2.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

export interface Fraction {
  /** Numerator (carries the sign). */
  num: bigint;
  /** Denominator, always positive. */
  den: bigint;
}

function bigAbs(x: bigint): bigint {
  return x < ZERO ? -x : x;
}

function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== ZERO) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function frac(num: bigint, den: bigint): Fraction {
  if (den === ZERO) throw new RangeError('zero denominator');
  const s = den < ZERO ? -ONE : ONE;
  const g = bigGcd(num, den) || ONE;
  return { num: (s * num) / g, den: (s * den) / g };
}

function fracSub(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function fracMulInt(a: Fraction, k: bigint): Fraction {
  return frac(a.num * k, a.den);
}

const bernoulliCache: Fraction[] = [];

/**
 * The Bernoulli number Bₙ as an exact fraction (B₁ = +1/2 in this convention; only the even ones are
 * used here: B₂ = 1/6, B₄ = −1/30, …). Null for a negative or non-integer n. Akiyama–Tanigawa algorithm.
 */
export function bernoulli(n: number): Fraction | null {
  if (!Number.isInteger(n) || n < 0 || n > 400) return null;
  if (bernoulliCache.length > n) return bernoulliCache[n];
  const a: Fraction[] = [];
  for (let m = 0; m <= n; m++) {
    a[m] = frac(ONE, BigInt(m + 1));
    for (let j = m; j >= 1; j--) a[j - 1] = fracMulInt(fracSub(a[j - 1], a[j]), BigInt(j));
    bernoulliCache[m] = a[0];
  }
  return bernoulliCache[n];
}

/**
 * |bP₄ₖ| for k ≥ 2: the number of homotopy (4k − 1)-spheres that bound parallelisable manifolds, all
 * of them distinct smooth structures. Null for k < 2 (bP₄ is trivial; the formula does not apply).
 */
export function bP4kOrder(k: number): bigint | null {
  if (!Number.isInteger(k) || k < 2 || 2 * k > 400) return null;
  const b = bernoulli(2 * k);
  if (!b) return null;
  const q = frac(BigInt(4) * bigAbs(b.num), BigInt(k) * b.den);
  return TWO ** BigInt(2 * k - 2) * (TWO ** BigInt(2 * k - 1) - ONE) * q.num;
}

/**
 * Dimensions m ≤ 21 of the form 4k + 2 in which a framed manifold of Kervaire invariant one exists
 * (Kervaire 1960 for none in 10; Browder 1969: only m = 2^j − 2 can occur; m = 2, 6, 14 are realised
 * by products of spheres S¹ × S¹, S³ × S³, S⁷ × S⁷). In those dimensions bPₘ is trivial; in the
 * other dimensions 4k + 2 ≤ 21 it has order 2.
 */
const KERVAIRE_DIMENSIONS = [2, 6, 14];

/** |bPₘ| for 2 ≤ m ≤ 21 (any m ≡ 0 mod 4 with m ≥ 8 works too); null outside that range. */
export function bPOrder(m: number): bigint | null {
  if (!Number.isInteger(m) || m < 2) return null;
  if (m % 2 === 1) return ONE;
  if (m % 4 === 0) return m === 4 ? ONE : bP4kOrder(m / 4);
  if (m > 21) return null;
  return KERVAIRE_DIMENSIONS.includes(m) ? ONE : TWO;
}

/**
 * The stable stems πₙˢ for n = 0 … 20 as lists of cyclic orders (0 means ℤ), from Toda 1962 (see
 * Ravenel 1986, Table A3.3). [] is the trivial group.
 */
const STABLE_STEMS: number[][] = [
  [0], // 0: ℤ
  [2], // 1: η
  [2], // 2: η²
  [24], // 3: ν
  [], // 4
  [], // 5
  [2], // 6: ν²
  [240], // 7: σ
  [2, 2], // 8: ησ, ε
  [2, 2, 2], // 9: η²σ, ηε, μ
  [6], // 10: ημ and β₁ (ℤ/2 ⊕ ℤ/3)
  [504], // 11: ζ
  [], // 12
  [3], // 13
  [2, 2], // 14: σ², κ
  [480, 2], // 15: ρ, ηκ
  [2, 2], // 16: η*, ημ̄ … (ℤ/2 ⊕ ℤ/2)
  [2, 2, 2, 2], // 17
  [8, 2], // 18
  [264, 2], // 19
  [24], // 20
];

/** |πₙˢ| for 1 ≤ n ≤ 20 (null outside, and for n = 0 where the group is ℤ). */
export function stableStemOrder(n: number): number | null {
  if (!Number.isInteger(n) || n < 1 || n > 20) return null;
  return STABLE_STEMS[n].reduce((p, c) => p * c, 1);
}

/**
 * |im J| in πₙˢ for n ≥ 1 (Adams 1966, with the Adams conjecture proved by Quillen 1971): for
 * n = 4k − 1 it is the denominator of |B₂ₖ|/4k (24, 240, 504, 480, 264, …); for n ≡ 0, 1 mod 8 it is 2;
 * otherwise 1.
 */
export function imageOfJOrder(n: number): number | null {
  if (!Number.isInteger(n) || n < 1 || n > 400) return null;
  if (n % 4 === 3) {
    const k = (n + 1) / 4;
    const b = bernoulli(2 * k);
    if (!b) return null;
    return Number(frac(bigAbs(b.num), BigInt(4 * k) * b.den).den);
  }
  if (n % 8 === 0 || n % 8 === 1) return 2;
  return 1;
}

/** |coker J| = |πₙˢ| / |im J| for 1 ≤ n ≤ 20. */
export function cokerJOrder(n: number): number | null {
  const s = stableStemOrder(n);
  const j = imageOfJOrder(n);
  if (s === null || j === null || s % j !== 0) return null;
  return s / j;
}

type ThetaStatus = 'classical' | 'perelman' | 'unknown' | 'kervaire-milnor';

export interface ThetaEntry {
  n: number;
  /** |Θₙ|, or null in dimension 4, where it is unknown. */
  order: bigint | null;
  /** |bPₙ₊₁| (null for n ≤ 4, where the sequence is not used). */
  bP: bigint | null;
  /** |coker Jₙ| (null for n ≤ 4). */
  cokerJ: number | null;
  /** True when the Kervaire invariant map coker Jₙ → ℤ/2 is onto, halving the count. */
  kervaireHalves: boolean;
  status: ThetaStatus;
}

/**
 * The group Θₙ of homotopy n-spheres (smooth structures on Sⁿ up to orientation-preserving
 * diffeomorphism) for 1 ≤ n ≤ 20. For n ≥ 5, |Θₙ| = |bPₙ₊₁| · |coker Jₙ|, halved when n is one of
 * the Kervaire dimensions 6 or 14 (the only ones ≤ 20 above 2), where coker Jₙ → ℤ/2 is onto.
 * n = 1, 2: classical; n = 3: trivial by Perelman’s proof with Moise’s theorem; n = 4: unknown.
 */
export function thetaEntry(n: number): ThetaEntry | null {
  if (!Number.isInteger(n) || n < 1 || n > 20) return null;
  if (n <= 2) return { n, order: ONE, bP: null, cokerJ: null, kervaireHalves: false, status: 'classical' };
  if (n === 3) return { n, order: ONE, bP: null, cokerJ: null, kervaireHalves: false, status: 'perelman' };
  if (n === 4) return { n, order: null, bP: null, cokerJ: null, kervaireHalves: false, status: 'unknown' };
  const bP = bPOrder(n + 1);
  const cj = cokerJOrder(n);
  if (bP === null || cj === null) return null;
  const halves = KERVAIRE_DIMENSIONS.includes(n);
  const order = (bP * BigInt(cj)) / (halves ? TWO : ONE);
  return { n, order, bP, cokerJ: cj, kervaireHalves: halves, status: 'kervaire-milnor' };
}

// ---------------------------------------------------------------------------------------------
// Brieskorn links

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

function validExponents(a: readonly number[]): boolean {
  return a.length >= 2 && a.length <= 8 && a.every((x) => Number.isInteger(x) && x >= 2 && x <= 100000);
}

export interface BrieskornGraph {
  /** Edges [i, j, gcd] with i < j and gcd(aᵢ, aⱼ) > 1. */
  edges: [number, number, number][];
  /** Connected components as lists of indices. */
  components: number[][];
  /** Indices of the isolated vertices. */
  isolated: number[];
  /** Index list of a component with an odd number of vertices whose pairwise gcds are all 2, if any. */
  oddTwoComponent: number[] | null;
  /** Which clause decided it: two isolated points, one isolated point and an odd all-gcd-2 component, or neither. */
  clause: 'two-isolated' | 'odd-two-component' | 'fails';
  /** The criterion’s verdict: is the link a homology sphere? */
  homologySphere: boolean;
}

/**
 * Brieskorn’s graph criterion. Join exponents aᵢ and aⱼ when gcd(aᵢ, aⱼ) > 1. The link Σ(a) is a
 * homology sphere (Δ(1) = ±1) exactly when either
 *   (i) the graph has at least two isolated points, or
 *  (ii) it has exactly one isolated point and a connected component K with an odd number of vertices
 *       such that gcd(aᵢ, aⱼ) = 2 for all distinct i, j in K.
 * For m ≥ 4 variables (links of dimension ≥ 5) the link is simply connected (Milnor), so a homology
 * sphere is a topological sphere (Smale). Null for invalid exponents.
 */
export function brieskornGraph(a: readonly number[]): BrieskornGraph | null {
  if (!validExponents(a)) return null;
  const m = a.length;
  const edges: [number, number, number][] = [];
  const adj: number[][] = a.map(() => []);
  for (let i = 0; i < m; i++)
    for (let j = i + 1; j < m; j++) {
      const g = gcd(a[i], a[j]);
      if (g > 1) {
        edges.push([i, j, g]);
        adj[i].push(j);
        adj[j].push(i);
      }
    }
  const seen = new Array(m).fill(false);
  const components: number[][] = [];
  for (let s = 0; s < m; s++) {
    if (seen[s]) continue;
    const comp: number[] = [];
    const stack = [s];
    seen[s] = true;
    while (stack.length) {
      const v = stack.pop() as number;
      comp.push(v);
      for (const w of adj[v])
        if (!seen[w]) {
          seen[w] = true;
          stack.push(w);
        }
    }
    components.push(comp.sort((x, y) => x - y));
  }
  const isolated = components.filter((c) => c.length === 1).map((c) => c[0]);
  let oddTwoComponent: number[] | null = null;
  for (const c of components) {
    if (c.length < 3 || c.length % 2 === 0) continue;
    let allTwo = true;
    for (let i = 0; i < c.length && allTwo; i++)
      for (let j = i + 1; j < c.length; j++)
        if (gcd(a[c[i]], a[c[j]]) !== 2) {
          allTwo = false;
          break;
        }
    if (allTwo) {
      oddTwoComponent = c;
      break;
    }
  }
  let clause: BrieskornGraph['clause'] = 'fails';
  if (isolated.length >= 2) clause = 'two-isolated';
  else if (isolated.length === 1 && oddTwoComponent) clause = 'odd-two-component';
  return { edges, components, isolated, oddTwoComponent, clause, homologySphere: clause !== 'fails' };
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

export interface ResidueCounts {
  /** L = lcm(aⱼ). */
  L: number;
  /** counts[r] = number of tuples (i₁, …, iₘ), 0 < iⱼ < aⱼ, with Σ iⱼ·(L/aⱼ) ≡ r mod 2L. */
  counts: Float64Array;
}

/** Default cap on the work (array size times exponents) for the residue counts. */
const DEFAULT_MAX_WORK = 2e7;

/**
 * Count the tuples 0 < iⱼ < aⱼ by Σ iⱼ/aⱼ mod 2, in units of 1/L. Null if invalid or if the work
 * 2L · Σ(aⱼ − 1) exceeds `maxWork`.
 */
export function residueCounts(a: readonly number[], maxWork = DEFAULT_MAX_WORK): ResidueCounts | null {
  if (!validExponents(a)) return null;
  let L = 1;
  for (const x of a) {
    L = lcm(L, x);
    if (L > maxWork) return null;
  }
  const size = 2 * L;
  const work = size * a.reduce((s, x) => s + x - 1, 0);
  if (work > maxWork) return null;
  let counts = new Float64Array(size);
  counts[0] = 1;
  for (const x of a) {
    const step = L / x;
    const next = new Float64Array(size);
    for (let r = 0; r < size; r++) {
      const c = counts[r];
      if (!c) continue;
      for (let i = 1; i < x; i++) {
        const t = (r + i * step) % size;
        next[t] += c;
      }
    }
    counts = next;
  }
  return { L, counts };
}

export interface AlexanderAtOne {
  /** Δ(1) = 0: some Σ iⱼ/aⱼ is a whole number; the middle homology of the link is infinite. */
  zero: boolean;
  /** Otherwise |Δ(1)| = ∏ p^e over these prime powers (empty: Δ(1) = ±1, a homology sphere). */
  factors: [number, number][];
  /** |Δ(1)| as a BigInt (0 when zero). */
  value: bigint;
}

function primePowerBase(d: number): number | null {
  if (d < 2) return null;
  for (let p = 2; p * p <= d; p++) {
    if (d % p === 0) {
      let x = d;
      while (x % p === 0) x /= p;
      return x === 1 ? p : null;
    }
  }
  return d;
}

function totient(d: number): number {
  let r = d;
  let x = d;
  for (let p = 2; p * p <= x; p++) {
    if (x % p === 0) {
      while (x % p === 0) x /= p;
      r -= r / p;
    }
  }
  if (x > 1) r -= r / x;
  return r;
}

/**
 * The Alexander polynomial of the link at t = 1. Δ(t) = ∏ (t − ω₁^i₁ ⋯ ωₘ^iₘ) over 0 < iⱼ < aⱼ, with
 * ωⱼ = e^(2πi/aⱼ) (Brieskorn; Milnor and Orlik 1970). The roots of unity come in whole Galois orbits,
 * and the product of (1 − ζ) over the primitive d-th roots is Φ_d(1): p when d is a power of a prime
 * p, 1 for other d > 1, 0 for d = 1. So Δ(1) = 0 if some Σ iⱼ/aⱼ is whole, and otherwise
 * |Δ(1)| = ∏ p^(c_d/φ(d)) over prime powers d = pᵉ, c_d being the number of tuples giving order d.
 * |Δ(1)| is the order of the middle homology group of the link (H₁ for a 3-dimensional link).
 */
export function alexanderAtOne(a: readonly number[], maxWork = DEFAULT_MAX_WORK): AlexanderAtOne | null {
  const rc = residueCounts(a, maxWork);
  if (!rc) return null;
  const { L, counts } = rc;
  const byOrder = new Map<number, number>();
  for (let r = 0; r < L; r++) {
    const c = counts[r] + counts[r + L];
    if (!c) continue;
    const d = L / gcd(r, L);
    byOrder.set(d, (byOrder.get(d) ?? 0) + c);
  }
  if (byOrder.has(1)) return { zero: true, factors: [], value: ZERO };
  const exps = new Map<number, number>();
  byOrder.forEach((c, d) => {
    const p = primePowerBase(d);
    if (p === null) return;
    const e = c / totient(d);
    exps.set(p, (exps.get(p) ?? 0) + e);
  });
  const factors = Array.from(exps.entries()).sort((x, y) => x[0] - y[0]);
  let value = ONE;
  for (const [p, e] of factors) value *= BigInt(p) ** BigInt(e);
  return { zero: false, factors, value };
}

export interface MilnorSignature {
  /** Lattice points with 0 < Σ iⱼ/aⱼ < 1 mod 2. */
  plus: number;
  /** Lattice points with 1 < Σ iⱼ/aⱼ < 2 mod 2. */
  minus: number;
  /** Lattice points with Σ iⱼ/aⱼ a whole number (zero eigenvalues of the form). */
  zero: number;
  /** σ = plus − minus. */
  signature: number;
  /** Total lattice points, the rank of the middle homology of the Milnor fibre, ∏(aⱼ − 1). */
  total: number;
}

/**
 * The signature of the Milnor fibre {Σ zⱼ^aⱼ = ε} for an odd number m of variables (its real dimension
 * 2m − 2 is a multiple of 4), by Brieskorn’s lattice-point formula: σ = σ⁺ − σ⁻ where σ⁺ counts tuples
 * 0 < iⱼ < aⱼ with 0 < Σ iⱼ/aⱼ < 1 mod 2 and σ⁻ those with 1 < Σ iⱼ/aⱼ < 2 mod 2. With this
 * orientation the fibre of x² + y³ + z⁵ has σ = −8 (the form −E₈). Null for even m or too much work.
 */
export function milnorSignature(a: readonly number[], maxWork = DEFAULT_MAX_WORK): MilnorSignature | null {
  if (a.length % 2 === 0) return null;
  const rc = residueCounts(a, maxWork);
  if (!rc) return null;
  const { L, counts } = rc;
  let plus = 0;
  let minus = 0;
  let zero = 0;
  for (let r = 0; r < 2 * L; r++) {
    const c = counts[r];
    if (!c) continue;
    if (r === 0 || r === L) zero += c;
    else if (r < L) plus += c;
    else minus += c;
  }
  return { plus, minus, zero, signature: plus - minus, total: plus + minus + zero };
}

export interface BrieskornAnalysis {
  exponents: number[];
  /** Real dimension of the link, 2m − 3. */
  dimension: number;
  graph: BrieskornGraph;
  /** Δ(1), or null when the count is too large to do here. */
  alexander: AlexanderAtOne | null;
  /** True when the link is a topological sphere (decided for m ≥ 4, and for m = 3 only when π₁ is known trivial). */
  topologicalSphere: boolean;
  /** Milnor fibre signature (m odd), or null. */
  signature: MilnorSignature | null;
  /** For a 7-dimensional sphere: its class in Θ₇ ≅ ℤ/28, σ/8 mod 28 (0 = the standard sphere). */
  theta7Class: number | null;
  /** For three exponents that make a homology sphere: whether 1/a₁ + 1/a₂ + 1/a₃ > 1 (finite π₁). */
  finiteFundamentalGroup: boolean | null;
}

/**
 * Everything the demo shows about Σ(a). For three exponents the link is a 3-manifold: a homology
 * sphere exactly when the exponents are pairwise coprime, and then (Milnor, “On the 3-dimensional
 * Brieskorn manifolds M(p, q, r)”, 1975) π₁ ≅ ⟨x, y, z | x^p = y^q = z^r = xyz⟩, finite only for
 * (2, 3, 5), where it has 120 elements. Null for invalid exponents.
 */
export function analyseBrieskorn(a: readonly number[], maxWork = DEFAULT_MAX_WORK): BrieskornAnalysis | null {
  const graph = brieskornGraph(a);
  if (!graph) return null;
  const m = a.length;
  const alexander = alexanderAtOne(a, maxWork);
  const signature = m % 2 === 1 ? milnorSignature(a, maxWork) : null;
  const topologicalSphere = m >= 4 && graph.homologySphere;
  let theta7Class: number | null = null;
  if (m === 5 && topologicalSphere && signature && signature.signature % 8 === 0) {
    theta7Class = (((signature.signature / 8) % 28) + 28) % 28;
  }
  let finiteFundamentalGroup: boolean | null = null;
  if (m === 3 && graph.homologySphere) finiteFundamentalGroup = 1 / a[0] + 1 / a[1] + 1 / a[2] > 1;
  return {
    exponents: [...a],
    dimension: 2 * m - 3,
    graph,
    alexander,
    topologicalSphere,
    signature,
    theta7Class,
    finiteFundamentalGroup,
  };
}

/**
 * π₁ of the 3-dimensional Brieskorn homology sphere Σ(p, q, r) (pairwise coprime): the presentation
 * ⟨x, y, z | x^p = y^q = z^r = xyz⟩ as relators x^p (xyz)⁻¹, y^q (xyz)⁻¹, z^r (xyz)⁻¹. Null unless
 * three valid pairwise coprime exponents.
 */
export function brieskornPi1(a: readonly number[]): { generators: string[]; relators: number[][] } | null {
  if (a.length !== 3 || !validExponents(a)) return null;
  if (gcd(a[0], a[1]) !== 1 || gcd(a[0], a[2]) !== 1 || gcd(a[1], a[2]) !== 1) return null;
  if (a.some((x) => x > 1000)) return null;
  const xyzInv = [-3, -2, -1];
  const power = (g: number, e: number) => new Array(e).fill(g) as number[];
  return {
    generators: ['x', 'y', 'z'],
    relators: [
      [...power(1, a[0]), ...xyzInv],
      [...power(2, a[1]), ...xyzInv],
      [...power(3, a[2]), ...xyzInv],
    ],
  };
}

/** Group the digits of a BigInt in threes with thin spaces, e.g. 523 264 → “523 264”. */
export function groupDigits(x: bigint): string {
  const s = x.toString();
  const neg = s.startsWith('-');
  const digits = neg ? s.slice(1) : s;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return neg ? `−${grouped}` : grouped;
}
