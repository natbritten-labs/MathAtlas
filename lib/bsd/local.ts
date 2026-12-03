/**
 * The local pieces of the Birch and Swinnerton-Dyer formula, looked at closely.
 *
 * 1. The real period. Ω = ∫ |dx/(2y + a₁x + a₃)| over the whole real curve,
 *    and (2y + a₁x + a₃)² = f(x) = 4x³ + b₂x² + 2b₄x + b₆, so the integrand
 *    is 1/√f(x) on each half of the curve. `cumulativePeriod` integrates it
 *    piece by piece along the curve (substitutions that remove the square-root
 *    ends, Gauss–Legendre on each cell), so a demo can fill the integral as it
 *    goes; its total is `realPeriod` from period.ts.
 *
 * 2. The lattice. The curve over ℂ is ℂ/Λ, with ℘(z) = x + b₂/12 and
 *    ℘′(z) = 2y + a₁x + a₃, so dz = dx/(2y + a₁x + a₃). `complexPeriods` gives
 *    a basis ω₁ (real), ω₂ of Λ by the AGM (Cohen, A Course in Computational
 *    Algebraic Number Theory, Algorithm 7.4.7). Each real piece of the curve
 *    is the image of a horizontal segment of length ω₁, so the LMFDB's Ω is
 *    ω₁ times the number of pieces. Check (in the tests): the lattice's own
 *    invariants, c₄ = 12g₂(Λ) = (2π/ω₁)⁴E₄(τ) and c₆ = 216g₃(Λ) = (2π/ω₁)⁶E₆(τ),
 *    give back the curve's c₄ and c₆.
 *
 * 3. Bad primes. At a prime p dividing Δ the reduced curve has one singular
 *    point. Its tangent cone v² + a₁uv − (3x₀ + a₂)u² is two lines with slopes
 *    in 𝔽_p (split multiplicative), two lines conjugate over 𝔽_{p²}
 *    (non-split), or one double line (a cusp: additive). The smooth points
 *    number p − 1, p + 1 or p. For multiplicative reduction the Néron model's
 *    special fibre is a cycle of n = v_p(Δ) lines (Kodaira type Iₙ); Frobenius
 *    fixes every line when split and acts as the reflection i ↦ −i when not,
 *    so the lines carrying points defined over 𝔽_p number n, or 1 or 2. That
 *    count is c_p. A rational point P not reducing smoothly lands on component
 *    ±min(v_p(2y + a₁x + a₃), ⌊n/2⌋) (Silverman, "Computing heights on elliptic
 *    curves", 1988), and the component of a point is a homomorphism to ℤ/n.
 */

import { countPoints, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { invmod, legendre, mod, sqrtmod } from '@/lib/langlands/arith';
import type { Complex } from '@/lib/langlands/modular';
import { addPoints, invariants, realRoots, reducesSmoothly, twoTorsionCubic, type Curve, type RPoint } from './curve';
import { add, isZero, mul, q, valuation, valuationQ } from './rational';
import { agm, tamagawaMultiplicative } from './period';

// ---------------------------------------------------------------------------
// 1. The real period, filled along the curve
// ---------------------------------------------------------------------------

/** f(x) = 4x³ + b₂x² + 2b₄x + b₆ = (2y + a₁x + a₃)². */
function cubic(E: Curve, x: number): number {
  const [A, B, C, D] = twoTorsionCubic(E);
  return ((A * x + B) * x + C) * x + D;
}

/** The integrand |dx/(2y + a₁x + a₃)| per unit of x, 1/√f(x); null off the real curve or at a root. */
export function periodIntegrand(E: Curve, x: number): number | null {
  const f = cubic(E, x);
  if (!(f > 0) || !Number.isFinite(f)) return null;
  return 1 / Math.sqrt(f);
}

interface PeriodNode {
  x: number;
  y: number;
  /** The integral from the start of the piece to here. */
  z: number;
}

export interface PeriodPiece {
  /** 'branch': the unbounded piece, which holds O; 'egg': the closed piece (when Δ > 0). */
  kind: 'branch' | 'egg';
  /** Points along the piece in order, with the running integral. The branch starts and ends at O, off to infinity. */
  nodes: PeriodNode[];
  /** The integral over the whole piece. */
  total: number;
}

// 5-point Gauss–Legendre on [−1, 1].
const GL_X = [0, -0.5384693101056831, 0.5384693101056831, -0.906179845938664, 0.906179845938664];
const GL_W = [0.5688888888888889, 0.47862867049936647, 0.47862867049936647, 0.23692688505618908, 0.23692688505618908];

function cellIntegral(g: (t: number) => number, a: number, b: number): number {
  const mid = (a + b) / 2;
  const half = (b - a) / 2;
  let s = 0;
  for (let i = 0; i < 5; i++) s += GL_W[i] * g(mid + half * GL_X[i]);
  return s * half;
}

function yOn(E: Curve, x: number, upper: boolean): number {
  const b = E.a1 * x + E.a3;
  const root = Math.sqrt(Math.max(0, cubic(E, x)));
  return (-b + (upper ? root : -root)) / 2;
}

/**
 * The running integral of |dx/(2y + a₁x + a₃)| along each real piece of E,
 * `cells` steps per half-piece. The branch is traversed from O along the lower
 * half to its root and back out along the upper half; the egg from its left
 * end along the upper half and back along the lower. Their totals sum to Ω.
 */
export function cumulativePeriod(E: Curve, cells = 240): PeriodPiece[] {
  const roots = realRoots(E);
  const top = roots[roots.length - 1];
  const h = Math.PI / 2 / cells;
  // Integrand per dθ on one half of the branch, x = top + tan²θ.
  let gBranch: (t: number) => number;
  if (roots.length === 3) {
    const [e1, e2] = roots;
    gBranch = (t) => {
      const u = Math.tan(t);
      const x = top + u * u;
      const c = Math.cos(t);
      return 1 / (c * c) / Math.sqrt((x - e1) * (x - e2));
    };
  } else {
    const [A, B, C] = twoTorsionCubic(E);
    const p = B / A + top;
    const s = C / A + p * top;
    gBranch = (t) => {
      const u = Math.tan(t);
      const x = top + u * u;
      const c = Math.cos(t);
      return 1 / (c * c) / Math.sqrt(Math.max(1e-300, x * x + p * x + s));
    };
  }
  const xBranch = (t: number) => top + Math.tan(t) ** 2;
  // Cell integrals, cell i covering θ ∈ [ih, (i + 1)h].
  const cellB = Array.from({ length: cells }, (_, i) => cellIntegral(gBranch, i * h, (i + 1) * h));
  const branch: PeriodNode[] = [];
  let z = 0;
  // Lower half: from θ = π/2 (O) down to θ = 0 (the root).
  for (let i = cells - 1; i >= 0; i--) {
    z += cellB[i];
    const x = xBranch(i * h);
    branch.push({ x, y: yOn(E, x, false), z });
  }
  // Upper half: back out to O.
  for (let i = 0; i < cells; i++) {
    z += cellB[i];
    if (i < cells - 1) {
      const x = xBranch((i + 1) * h);
      branch.push({ x, y: yOn(E, x, true), z });
    }
  }
  const pieces: PeriodPiece[] = [{ kind: 'branch', nodes: branch, total: z }];
  if (roots.length === 3) {
    const [e1, e2, e3] = roots;
    const xEgg = (t: number) => e1 + (e2 - e1) * Math.sin(t) ** 2;
    const gEgg = (t: number) => 1 / Math.sqrt(Math.max(1e-300, e3 - xEgg(t)));
    const cellE = Array.from({ length: cells }, (_, i) => cellIntegral(gEgg, i * h, (i + 1) * h));
    const egg: PeriodNode[] = [{ x: e1, y: yOn(E, e1, true), z: 0 }];
    let w = 0;
    for (let i = 0; i < cells; i++) {
      w += cellE[i];
      const x = xEgg((i + 1) * h);
      egg.push({ x, y: yOn(E, x, true), z: w });
    }
    for (let i = cells - 1; i >= 0; i--) {
      w += cellE[i];
      const x = xEgg(i * h);
      egg.push({ x, y: yOn(E, x, false), z: w });
    }
    pieces.push({ kind: 'egg', nodes: egg, total: w });
  }
  return pieces;
}

// ---------------------------------------------------------------------------
// 2. The lattice, and the AGM inputs
// ---------------------------------------------------------------------------

export interface PeriodLatticeBasis {
  /** The real period of the lattice: the integral over one real piece. */
  omega1: Complex;
  /** The other basis vector: purely imaginary when Δ > 0, ω₁/2 + i·(…) when Δ < 0. */
  omega2: Complex;
  /** Number of real pieces; Ω (LMFDB) = components × ω₁. */
  components: 1 | 2;
}

/** A basis of the period lattice Λ with E(ℂ) ≅ ℂ/Λ, for the differential dx/(2y + a₁x + a₃). */
export function complexPeriods(E: Curve): PeriodLatticeBasis {
  const roots = realRoots(E);
  if (roots.length === 3) {
    const [e1, e2, e3] = roots;
    const w1 = Math.PI / agm(Math.sqrt(e3 - e1), Math.sqrt(e3 - e2));
    const w2 = Math.PI / agm(Math.sqrt(e3 - e1), Math.sqrt(e2 - e1));
    return { omega1: { re: w1, im: 0 }, omega2: { re: 0, im: w2 }, components: 2 };
  }
  const e = roots[0];
  // In terms of x³ + (b₂/4)x² + (b₄/2)x + b₆/4 = (x − e)(x² + px + s):
  // β = (e − e₂)(e − e₃) = |e − e₂|², α = 2e − e₂ − e₃.
  const [A, B, C] = twoTorsionCubic(E);
  const p = B / A + e;
  const s = C / A + p * e;
  const beta = Math.sqrt(e * e + p * e + s); // = |e − e₂|
  const alpha = 2 * e + p;
  const w1 = (2 * Math.PI) / agm(2 * Math.sqrt(beta), Math.sqrt(2 * beta + alpha));
  const imag = Math.PI / agm(2 * Math.sqrt(beta), Math.sqrt(Math.max(0, 2 * beta - alpha)));
  return { omega1: { re: w1, im: 0 }, omega2: { re: w1 / 2, im: imag }, components: 1 };
}

export interface AgmInputs {
  /** The pair Gauss's mean is run on. */
  a: number;
  b: number;
  /** Ω = numerator / AGM(a, b): 2π with three real roots, π with one. */
  numerator: number;
  components: 1 | 2;
}

/** The two numbers whose arithmetic–geometric mean gives Ω, as in period.ts. */
export function periodAgmInputs(E: Curve): AgmInputs {
  const roots = realRoots(E);
  if (roots.length === 3) {
    const [e1, e2, e3] = roots;
    return { a: Math.sqrt(e3 - e1), b: Math.sqrt(e3 - e2), numerator: 2 * Math.PI, components: 2 };
  }
  const e = roots[0];
  const [A, B, C] = twoTorsionCubic(E);
  const p = B / A + e;
  const s = C / A + p * e;
  const alpha = -p / 2;
  const rho = Math.hypot(e - alpha, Math.sqrt(Math.max(0, s - alpha * alpha)));
  return { a: Math.sqrt(rho), b: Math.sqrt((rho + e - alpha) / 2), numerator: Math.PI, components: 1 };
}

/** How many leading significant digits a and b share (0 … 16), from their relative gap. */
export function agreeingDigits(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  const size = Math.max(Math.abs(a), Math.abs(b));
  if (size === 0 || a === b) return 16;
  return Math.max(0, Math.min(16, -Math.log10(Math.abs(a - b) / size)));
}

/**
 * ∫₀^{π/2} dθ / √(a² cos²θ + b² sin²θ) by the midpoint rule with `steps`
 * points; Gauss's identity says it is π / (2 AGM(a, b)). Null unless a, b > 0.
 */
export function quarterPeriodIntegral(a: number, b: number, steps = 2000): number | null {
  if (!(a > 0) || !(b > 0) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  const h = Math.PI / 2 / steps;
  let s = 0;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) * h;
    const c = Math.cos(t);
    const si = Math.sin(t);
    s += 1 / Math.sqrt(a * a * c * c + b * b * si * si);
  }
  return s * h;
}

// ---------------------------------------------------------------------------
// 3. The curve at a bad prime
// ---------------------------------------------------------------------------

/** The reduced equation F(x, y) = y² + a₁xy + a₃y − x³ − a₂x² − a₄x − a₆ and its partials, mod p. */
function reducedEquation(E: Curve, p: number) {
  const [a1, a2, a3, a4, a6] = [E.a1, E.a2, E.a3, E.a4, E.a6].map((a) => mod(a, p));
  const m = (v: number) => mod(v, p);
  const F = (x: number, y: number) => m(m(y * y) + m(m(a1 * x) * y) + m(a3 * y) - m(m(x * x) * x) - m(a2 * m(x * x)) - m(a4 * x) - a6);
  const Fx = (x: number, y: number) => m(m(a1 * y) - m(3 * m(x * x)) - m(2 * a2 * x) - a4);
  const Fy = (x: number, y: number) => m(2 * y + m(a1 * x) + a3);
  return { a1, a2, a3, a4, a6, F, Fx, Fy };
}

/** The singular point of E mod p, or null if the reduction is smooth there. */
export function singularPoint(E: Curve, p: number): { x: number; y: number } | null {
  const { a1, a3, F, Fx, Fy } = reducedEquation(E, p);
  const isSingular = (x: number, y: number) => F(x, y) === 0 && Fx(x, y) === 0 && Fy(x, y) === 0;
  if (p <= 50) {
    for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (isSingular(x, y)) return { x, y };
    return null;
  }
  // p > 3: the singular point has 2y + a₁x + a₃ = 0 and x a double root of f(x),
  // so a root of f′(x) = 12x² + 2b₂x + 2b₄, whose discriminant is 4c₄.
  const { b2, c4 } = invariants(E);
  const inv24 = invmod(24, p);
  const inv2 = invmod(2, p);
  if (inv24 === null || inv2 === null) return null;
  const candidates: number[] = [];
  if (mod(c4, p) === 0) candidates.push(mod(-2 * mod(b2, p) * inv24, p));
  else {
    const r = sqrtmod(mod(c4, p), p);
    if (r === null) return null;
    for (const sign of [1, -1]) candidates.push(mod(mod(-2 * mod(b2, p) + 2 * sign * r, p) * inv24, p));
  }
  for (const x of candidates) {
    const y = mod(-(mod(a1 * x, p) + a3) * inv2, p);
    if (isSingular(x, y)) return { x, y };
  }
  return null;
}

type BadKind = 'split' | 'non-split' | 'cusp';

export interface ReductionPicture {
  p: number;
  /** The singular point mod p. */
  singular: { x: number; y: number };
  /** Split node, non-split node, or a cusp (additive reduction). */
  kind: BadKind;
  /** Discriminant of the slope quadratic m² + a₁m − (3x₀ + a₂), mod p (p odd). */
  slopeDiscriminant: number;
  /** The two tangent slopes dy/dx at the node when they lie in 𝔽_p; the single slope at a cusp; null when non-split. */
  slopes: number[] | null;
  /** Points of the reduced curve other than the singular one, O included: p − 1, p + 1 or p. */
  smoothPoints: number;
  /** a_p = p + 1 − #(all points), from the point count: +1 split, −1 non-split, 0 additive. */
  ap: number;
  /** v_p(Δ). */
  discriminantValuation: number;
  /** The Kodaira type Iₙ (n = v_p(Δ)) for multiplicative reduction; null for additive (Tate's algorithm needed). */
  kodaira: { n: number } | null;
}

const pictureCache = new Map<string, ReductionPicture | null>();

/** What the curve looks like modulo a bad prime p, or null at a good prime. The equation must be minimal at p. Cached. */
export function reductionPicture(E: Curve, p: number): ReductionPicture | null {
  const key = `${E.a1},${E.a2},${E.a3},${E.a4},${E.a6}|${p}`;
  if (pictureCache.has(key)) return pictureCache.get(key) ?? null;
  const picture = computeReductionPicture(E, p);
  if (pictureCache.size > 200) pictureCache.clear();
  pictureCache.set(key, picture);
  return picture;
}

function computeReductionPicture(E: Curve, p: number): ReductionPicture | null {
  const v = valuation(invariants(E).discriminant, p);
  if (v === 0) return null;
  const S = singularPoint(E, p);
  if (S === null) return null;
  const { a1, a2 } = reducedEquation(E, p);
  const c = mod(-(3 * S.x + a2), p); // slopes: m² + a₁m + c = 0
  let kind: BadKind;
  let slopes: number[] | null = null;
  let D = 0;
  if (p === 2) {
    if (a1 === 0) {
      kind = 'cusp';
      slopes = [c]; // m² = −c = c in characteristic 2
    } else if (c === 0) {
      kind = 'split';
      slopes = [0, 1];
    } else kind = 'non-split';
  } else {
    D = mod(a1 * a1 - 4 * c, p);
    const inv2 = invmod(2, p) as number;
    if (D === 0) {
      kind = 'cusp';
      slopes = [mod(-a1 * inv2, p)];
    } else if (legendre(D, p) === 1) {
      kind = 'split';
      const r = sqrtmod(D, p) as number;
      slopes = [mod((-a1 + r) * inv2, p), mod((-a1 - r) * inv2, p)].sort((u, w) => u - w);
    } else kind = 'non-split';
  }
  const total = countPoints(E, p);
  return {
    p,
    singular: S,
    kind,
    slopeDiscriminant: D,
    slopes,
    smoothPoints: total - 1,
    ap: traceOfFrobenius(E, p),
    discriminantValuation: v,
    kodaira: kind === 'cusp' ? null : { n: v },
  };
}

/** The affine points of E mod p in the window x₀ − half … x₀ + half, y₀ − half … y₀ + half (the whole grid when it fits). */
export function gridPoints(E: Curve, p: number, centre: { x: number; y: number }, half: number): { x: number; y: number }[] {
  const { F } = reducedEquation(E, p);
  const out: { x: number; y: number }[] = [];
  const whole = 2 * half + 1 >= p;
  const xs = whole ? Array.from({ length: p }, (_, i) => i) : Array.from({ length: 2 * half + 1 }, (_, i) => mod(centre.x - half + i, p));
  const ys = whole ? xs : Array.from({ length: 2 * half + 1 }, (_, i) => mod(centre.y - half + i, p));
  for (const x of xs) for (const y of ys) if (F(x, y) === 0) out.push({ x, y });
  return out;
}

export interface ComponentGroup {
  /** n = v_p(Δ): the special fibre is a cycle of n lines. */
  n: number;
  split: boolean;
  /** The components (0 … n − 1, 0 the identity component) that carry points over 𝔽_p. */
  lit: number[];
  /** c_p = the number of lit components. */
  cp: number;
}

/**
 * The component group at a prime of multiplicative reduction, from the
 * reduction picture (split or not decided by the tangent slopes), or null at a
 * good or additive prime.
 */
export function componentGroup(E: Curve, p: number): ComponentGroup | null {
  const pic = reductionPicture(E, p);
  if (!pic || !pic.kodaira) return null;
  const n = pic.kodaira.n;
  const split = pic.kind === 'split';
  // Non-split: Frobenius reflects the cycle, i ↦ −i, fixing 0 and (n even) n/2.
  const lit = split ? Array.from({ length: n }, (_, i) => i) : n % 2 === 0 ? [0, n / 2] : [0];
  return { n, split, lit, cp: lit.length };
}

/** Whether c_p from the component picture agrees with period.ts (which decides split from a_p). */
export function componentGroupAgrees(E: Curve, p: number): boolean {
  const g = componentGroup(E, p);
  return g !== null && g.cp === tamagawaMultiplicative(E, p);
}

/**
 * The component a rational point lands on, up to sign: 0 for O and for points
 * reducing smoothly, otherwise min(v_p(2y + a₁x + a₃), ⌊n/2⌋). Null at a good
 * or additive prime.
 */
export function componentIndex(E: Curve, P: RPoint, p: number): number | null {
  const g = componentGroup(E, p);
  if (!g) return null;
  if (P === null || reducesSmoothly(E, P, p)) return 0;
  const psi2 = add(add(mul(q(2), P.y), mul(q(E.a1), P.x)), q(E.a3));
  const v = isZero(psi2) ? Infinity : valuationQ(psi2, p);
  return Math.min(v, Math.floor(g.n / 2));
}

/** The symmetric representative min(k, n − k) of k mod n. */
function unsigned(k: number, n: number): number {
  const r = mod(k, n);
  return Math.min(r, n - r);
}

/**
 * Components in ℤ/n (0 … n − 1) for a list of points, choosing the signs
 * consistently: the first point off the identity and opposite components is
 * put on +index, and every other point Q gets the sign for which Q + R lands
 * where the homomorphism says. Null at a good or additive prime.
 */
export function signedComponents(E: Curve, points: readonly RPoint[], p: number): number[] | null {
  const g = componentGroup(E, p);
  if (!g) return null;
  const n = g.n;
  const idx = points.map((P) => componentIndex(E, P, p) as number);
  const refAt = idx.findIndex((j) => j !== 0 && 2 * j !== n);
  if (refAt < 0) return idx.map((j) => mod(j, n));
  const R = points[refAt];
  const jR = idx[refAt];
  return idx.map((j, i) => {
    if (j === 0 || 2 * j === n || i === refAt) return mod(j, n);
    const jSum = componentIndex(E, addPoints(E, points[i], R), p) as number;
    if (jSum === unsigned(j + jR, n)) return mod(j, n);
    if (jSum === unsigned(-j + jR, n)) return mod(-j, n);
    return mod(j, n);
  });
}

/** The reduction of a rational point modulo p: residues {x, y}, or null for O (p divides the denominator of x). */
export function reducePoint(P: RPoint, p: number): { x: number; y: number } | null {
  if (P === null || valuationQ(P.x, p) < 0) return null;
  const big = BigInt(p);
  const residue = (n: bigint, d: bigint) => {
    const num = Number(((n % big) + big) % big);
    const den = Number(((d % big) + big) % big);
    return mod(num * (invmod(den, p) as number), p);
  };
  return { x: residue(P.x.num, P.x.den), y: residue(P.y.num, P.y.den) };
}
