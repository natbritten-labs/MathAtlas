/**
 * Curves on the surface E × E, where E = ℂ/Λ with Λ = ℤ + ℤτ, and the integral that tells a complex
 * curve from a real surface.
 *
 * Curves. Each curve here is the set {(z, w) : p·z + q·w = 0 in E} for endomorphisms p, q of E, at
 * least one of them a unit, so the curve is a copy of E (a graph over one factor). Endomorphisms are
 * Gaussian integers a + bi; anything but an ordinary integer needs τ = i, where multiplication by i
 * maps the lattice to itself. The named curves: the horizontal fibre F₁ = E × {0} (w = 0), the vertical
 * fibre F₂ = {0} × E (z = 0), the graph Γₙ of z ↦ nz (n = 1 is the diagonal Δ, n = 0 is F₁ again), and,
 * when τ = i, the graph Γᵢ of z ↦ iz.
 *
 * Intersections. Two such curves meet where both equations hold. Substituting the graph w = αz into
 * the other equation leaves γz = 0 with γ = p₂ + q₂α, so the meeting points are the kernel of γ: the
 * points z = (j + kτ)/… of the fundamental parallelogram killed by γ, found here exactly with integer
 * arithmetic. An isogeny γ has |γ|² = deg γ such points, so the intersection number is the norm
 * |p₁q₂ − p₂q₁|²: (m − n)² for Γₘ and Γₙ. Both routes are computed independently.
 *
 * Classes. Write a point of E × E as (x₁ + y₁τ, x₂ + y₂τ) with real lattice coordinates
 * (x₁, y₁, x₂, y₂) ∈ ℝ⁴/ℤ⁴. A curve that is the image of the plane spanned by u, v ∈ ℤ⁴ has homology
 * class u ∧ v ∈ Λ²ℤ⁴ = H₂(E × E, ℤ), recorded by its six Plücker coordinates p_ij = u_i v_j − u_j v_i in
 * the order (12, 13, 14, 23, 24, 34). The intersection of two classes is the coefficient of
 * e₁ ∧ e₂ ∧ e₃ ∧ e₄ in their wedge product (the complex orientation, since Im τ > 0).
 *
 * The integral. The holomorphic 2-form dz₁ ∧ dz₂ integrates over the torus spanned by lattice vectors
 * U, V ∈ Λ² ⊂ ℂ² to the determinant U₁V₂ − U₂V₁, which in Plücker coordinates is
 * p₁₃ + τ(p₁₄ + p₂₃) + τ²p₂₄. On a complex curve the two vectors are complex multiples of each other,
 * so the determinant is 0: complex curves have classes of type (1, 1). A quadrature over a
 * triangulation of the parametrised surface (optionally bent by a periodic bump, which keeps the class)
 * computes the same number a second way.
 */
import { type Complex, cadd, cmul, cx } from './lattice';

// ---------------------------------------------------------------- Gaussian integers

/** A Gaussian integer re + im·i, used as an endomorphism z ↦ (re + im·i)z of E. */
export interface Gauss {
  re: number;
  im: number;
}

const g = (re: number, im = 0): Gauss => ({ re, im });
const gmul = (a: Gauss, b: Gauss): Gauss => g(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const gadd = (a: Gauss, b: Gauss): Gauss => g(a.re + b.re, a.im + b.im);
const gsub = (a: Gauss, b: Gauss): Gauss => g(a.re - b.re, a.im - b.im);
const gneg = (a: Gauss): Gauss => g(-a.re || 0, -a.im || 0);
const gnorm = (a: Gauss) => a.re * a.re + a.im * a.im;
const isUnit = (a: Gauss) => gnorm(a) === 1;
/** 1/u for a unit u ∈ {±1, ±i}: its conjugate. */
const unitInverse = (u: Gauss): Gauss => g(u.re, -u.im || 0);

/**
 * The integer matrix of z ↦ (a + bi)z on lattice coordinates (x, y), z = x + yτ, valid for every τ when
 * b = 0 and for τ = i otherwise: (x, y) ↦ (ax − by, bx + ay).
 */
function gaussMatrix(a: Gauss): [[number, number], [number, number]] {
  return [
    [a.re, -a.im || 0],
    [a.im, a.re],
  ];
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/**
 * The points of E killed by z ↦ γz, as lattice coordinates (x, y) in [0, 1)², exactly: the solutions of
 * G·(x, y) ∈ ℤ² are (x, y) = adj(G)·k / det G for k ∈ ℤ², and k in a box of side |det G| meets every
 * class. Returns null for γ = 0 (the whole curve).
 */
export function kernelPoints(gamma: Gauss): [number, number][] | null {
  const G = gaussMatrix(gamma);
  const det = G[0][0] * G[1][1] - G[0][1] * G[1][0];
  if (det === 0) return null;
  const d = Math.abs(det);
  const s = Math.sign(det);
  // adj(G) = [[G11, −G01], [−G10, G00]]
  const seen = new Set<number>();
  const out: [number, number][] = [];
  for (let k1 = 0; k1 < d; k1++)
    for (let k2 = 0; k2 < d; k2++) {
      const nx = mod(s * (G[1][1] * k1 - G[0][1] * k2), d);
      const ny = mod(s * (-G[1][0] * k1 + G[0][0] * k2), d);
      const key = nx * d + ny;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push([nx / d, ny / d]);
    }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return out;
}

// ---------------------------------------------------------------- curves

export interface Curve {
  id: string;
  /** a display name such as "Γ₂", with Unicode subscripts */
  name: string;
  /** the curve is {(z, w) : p·z + q·w = 0} */
  p: Gauss;
  q: Gauss;
}

const SUB: Record<string, string> = { '-': '₋', '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };

/** The graph of z ↦ nz (n an integer, or a Gaussian integer when τ = i): {w = nz}. */
export function graphCurve(n: number | Gauss): Curve {
  const a = typeof n === 'number' ? g(n) : n;
  const name =
    a.im === 0
      ? `Γ${String(a.re)
          .split('')
          .map((c) => SUB[c])
          .join('')}`
      : a.re === 0 && a.im === 1
        ? 'Γᵢ'
        : `Γ(${a.re}${a.im < 0 ? '−' : '+'}${Math.abs(a.im)}i)`;
  return { id: `G${a.re},${a.im}`, name, p: a, q: g(-1) };
}

/** The horizontal fibre F₁ = E × {0}: w = 0. */
export const F1: Curve = { id: 'F1', name: 'F₁', p: g(0), q: g(1) };
/** The vertical fibre F₂ = {0} × E: z = 0. */
export const F2: Curve = { id: 'F2', name: 'F₂', p: g(1), q: g(0) };

/** Whether a curve needs the square lattice τ = i (an endomorphism that is not an integer). */
export function needsSquareLattice(c: Curve): boolean {
  return c.p.im !== 0 || c.q.im !== 0;
}

export interface MeetingPoint {
  /** lattice coordinates (x, y) ∈ [0, 1)² of each factor's coordinate: z = x + yτ */
  z: [number, number];
  w: [number, number];
}

/** Apply z ↦ αz to lattice coordinates and reduce into [0, 1)². */
function applyEndo(alpha: Gauss, pt: [number, number]): [number, number] {
  const A = gaussMatrix(alpha);
  const x = A[0][0] * pt[0] + A[0][1] * pt[1];
  const y = A[1][0] * pt[0] + A[1][1] * pt[1];
  const frac = (t: number) => {
    const f = t - Math.floor(t);
    return f > 1 - 1e-12 ? 0 : f;
  };
  return [frac(x), frac(y)];
}

/**
 * The points where two curves meet, each listed once, or null when they are the same curve (then they
 * meet along all of it, and the number that counts is the self-intersection, 0 for these curves).
 */
export function intersectionPoints(c1: Curve, c2: Curve): MeetingPoint[] | null {
  // Put a graph over z first if there is one.
  let [a, b] = [c1, c2];
  if (!isUnit(a.q) && isUnit(b.q)) [a, b] = [b, a];
  if (isUnit(a.q)) {
    // a: w = αz with α = −p/q
    const alpha = gneg(gmul(a.p, unitInverse(a.q)));
    const gamma = gadd(b.p, gmul(b.q, alpha));
    const zs = kernelPoints(gamma);
    if (!zs) return null;
    return zs.map((z) => ({ z, w: applyEndo(alpha, z) }));
  }
  // Both are graphs over w: z = βw.
  const beta = gneg(gmul(a.q, unitInverse(a.p)));
  const gamma = gadd(gmul(b.p, beta), b.q);
  const ws = kernelPoints(gamma);
  if (!ws) return null;
  return ws.map((w) => ({ z: applyEndo(beta, w), w }));
}

/** The intersection number from the formula: |p₁q₂ − p₂q₁|², the degree of the map whose kernel they share. */
export function intersectionNumber(c1: Curve, c2: Curve): number {
  return gnorm(gsub(gmul(c1.p, c2.q), gmul(c2.p, c1.q)));
}

// ---------------------------------------------------------------- classes in H₂

/** Plücker coordinates (12, 13, 14, 23, 24, 34) of u ∧ v for u, v ∈ ℝ⁴ (coordinates x₁, y₁, x₂, y₂). */
export function plucker(u: number[], v: number[]): number[] {
  const p = (i: number, j: number) => u[i] * v[j] - u[j] * v[i] || 0;
  return [p(0, 1), p(0, 2), p(0, 3), p(1, 2), p(1, 3), p(2, 3)];
}

/** Two lattice vectors in ℤ⁴ whose span is the curve, in its complex orientation. */
function spanningVectors(c: Curve): [number[], number[]] {
  if (isUnit(c.q)) {
    const A = gaussMatrix(gneg(gmul(c.p, unitInverse(c.q))));
    return [
      [1, 0, A[0][0], A[1][0]],
      [0, 1, A[0][1], A[1][1]],
    ];
  }
  const B = gaussMatrix(gneg(gmul(c.q, unitInverse(c.p))));
  return [
    [B[0][0], B[1][0], 1, 0],
    [B[0][1], B[1][1], 0, 1],
  ];
}

/** The class of a curve in H₂(E × E, ℤ) = Λ²ℤ⁴, as six integers in the order (12, 13, 14, 23, 24, 34). */
export function curveClass(c: Curve): number[] {
  const [u, v] = spanningVectors(c);
  return plucker(u, v);
}

/** The intersection of two classes in H₂ of a 4-torus: the coefficient of e₁ ∧ e₂ ∧ e₃ ∧ e₄ in a ∧ b. */
export function classIntersection(a: number[], b: number[]): number {
  return a[0] * b[5] - a[1] * b[4] + a[2] * b[3] + a[3] * b[2] - a[4] * b[1] + a[5] * b[0] || 0;
}

/** The matrix of intersection numbers of a list of curves (from the formula; diagonal entries are 0). */
export function intersectionMatrix(curves: Curve[]): number[][] {
  return curves.map((a) => curves.map((b) => intersectionNumber(a, b)));
}

/** The exact rank of an integer matrix (fraction-free elimination; entries must stay below 2⁵³). */
export function integerRank(m: number[][]): number {
  const a = m.map((r) => r.slice());
  const rows = a.length;
  const cols = a[0]?.length ?? 0;
  let rank = 0;
  let prev = 1;
  for (let c = 0; c < cols && rank < rows; c++) {
    let pivot = -1;
    for (let r = rank; r < rows; r++)
      if (a[r][c] !== 0) {
        pivot = r;
        break;
      }
    if (pivot < 0) continue;
    [a[rank], a[pivot]] = [a[pivot], a[rank]];
    for (let r = rank + 1; r < rows; r++) {
      for (let k = c + 1; k < cols; k++) a[r][k] = (a[rank][c] * a[r][k] - a[r][c] * a[rank][k]) / prev;
      a[r][c] = 0;
    }
    prev = a[rank][c];
    rank++;
  }
  return rank;
}

/** The eigenvalues of a real symmetric matrix by the cyclic Jacobi method, sorted from largest. */
export function symmetricEigenvalues(m: number[][]): number[] {
  const n = m.length;
  const a = m.map((r) => r.slice());
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
      }
  }
  return a.map((r, i) => r[i]).sort((x, y) => y - x);
}

/** The counts of positive, negative and zero eigenvalues (zero meaning below `tolerance` in size). */
export function signatureOf(m: number[][], tolerance = 1e-9): { positive: number; negative: number; zero: number } {
  const ev = symmetricEigenvalues(m);
  return {
    positive: ev.filter((x) => x > tolerance).length,
    negative: ev.filter((x) => x < -tolerance).length,
    zero: ev.filter((x) => Math.abs(x) <= tolerance).length,
  };
}

// ---------------------------------------------------------------- integrating dz₁ ∧ dz₂

/** A point or vector of ℂ². */
export type C2 = [Complex, Complex];

/** The vector (a + bτ, c + dτ) ∈ ℂ² of the lattice Λ² for integers (a, b, c, d). */
export function latticeVector(n: number[], tau: Complex): C2 {
  return [cx(n[0] + n[1] * tau.re, n[1] * tau.im), cx(n[2] + n[3] * tau.re, n[3] * tau.im)];
}

/** The exact integral of dz₁ ∧ dz₂ over the torus spanned by U, V: the determinant U₁V₂ − U₂V₁. */
export function torusIntegral(U: C2, V: C2): Complex {
  const a = cmul(U[0], V[1]);
  const b = cmul(U[1], V[0]);
  return cx(a.re - b.re, a.im - b.im);
}

/** The same integral from the class: p₁₃ + τ(p₁₄ + p₂₃) + τ²p₂₄. */
export function classIntegral(p: number[], tau: Complex): Complex {
  return cadd(cadd(cx(p[1]), cmul(cx(p[2] + p[3]), tau)), cmul(cx(p[4]), cmul(tau, tau)));
}

/** A fixed direction in ℂ² for the bend, chosen so no curve here is bent within itself. */
const BEND: C2 = [cx(0.22, 0.31), cx(-0.27, 0.18)];

/**
 * The torus spanned by lattice vectors U, V ∈ ℂ², parametrised over the unit square, bent by
 * `bend`·sin 2πs·sin 2πt in a fixed direction. The bump is periodic, so the bent surface is still closed
 * in E × E and has the same class.
 */
export function torusSurface(U: C2, V: C2, bend = 0): (s: number, t: number) => C2 {
  return (s, t) => {
    const f = bend === 0 ? 0 : bend * Math.sin(2 * Math.PI * s) * Math.sin(2 * Math.PI * t);
    return [
      cx(s * U[0].re + t * V[0].re + f * BEND[0].re, s * U[0].im + t * V[0].im + f * BEND[0].im),
      cx(s * U[1].re + t * V[1].re + f * BEND[1].re, s * U[1].im + t * V[1].im + f * BEND[1].im),
    ];
  };
}

export interface Quadrature {
  /** the sum over all triangles */
  value: Complex;
  triangles: number;
  /** the largest |contribution| of a single triangle */
  largest: number;
  /** the vertices of the (N + 1) × (N + 1) parameter grid, row by row (index i·(N + 1) + j for s = i/N, t = j/N) */
  points: C2[];
  /** each triangle's three vertex indices and its contribution */
  faces: { a: number; b: number; c: number; value: Complex }[];
}

/**
 * Integrate dz₁ ∧ dz₂ over a parametrised surface by splitting the parameter square into N × N squares,
 * each cut into two flat triangles. On a flat triangle with edge vectors e, f ∈ ℂ² the integral is
 * ½(e₁f₂ − e₂f₁) exactly, because the form has constant coefficients. Returns null if N is not a
 * positive integer.
 */
export function triangulatedIntegral(surface: (s: number, t: number) => C2, N: number): Quadrature | null {
  if (!Number.isInteger(N) || N < 1) return null;
  const points: C2[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) points.push(surface(i / N, j / N));
  const idx = (i: number, j: number) => i * (N + 1) + j;
  const faces: Quadrature['faces'] = [];
  let re = 0;
  let im = 0;
  let largest = 0;
  const tri = (a: number, b: number, c: number) => {
    const P = points[a];
    const Q = points[b];
    const R = points[c];
    const e1 = cx(Q[0].re - P[0].re, Q[0].im - P[0].im);
    const e2 = cx(Q[1].re - P[1].re, Q[1].im - P[1].im);
    const f1 = cx(R[0].re - P[0].re, R[0].im - P[0].im);
    const f2 = cx(R[1].re - P[1].re, R[1].im - P[1].im);
    const x = cmul(e1, f2);
    const y = cmul(e2, f1);
    const value = cx((x.re - y.re) / 2, (x.im - y.im) / 2);
    re += value.re;
    im += value.im;
    largest = Math.max(largest, Math.hypot(value.re, value.im));
    faces.push({ a, b, c, value });
  };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      // (s, t) → (s + h, t) → (s + h, t + h), then (s, t) → (s + h, t + h) → (s, t + h): both anticlockwise.
      tri(idx(i, j), idx(i + 1, j), idx(i + 1, j + 1));
      tri(idx(i, j), idx(i + 1, j + 1), idx(i, j + 1));
    }
  return { value: cx(re, im), triangles: faces.length, largest, points, faces };
}

// ---------------------------------------------------------------- where the conjecture is known

export type CellReason = 'whole' | 'points' | 'lefschetz' | 'hard-lefschetz' | 'open';

/**
 * Whether the Hodge conjecture is known for every smooth projective variety of dimension n in
 * codimension p (classes in H^{2p}), and why: p = 0 (the variety itself) and p = n (points) trivially,
 * p = 1 by the Lefschetz (1,1) theorem, p = n − 1 by hard Lefschetz from p = 1. Everything else is open
 * in general; the first open cell is n = 4, p = 2. Returns null outside 0 ≤ p ≤ n, n ≥ 1.
 */
export function cellStatus(n: number, p: number): { known: boolean; reason: CellReason } | null {
  if (!Number.isInteger(n) || !Number.isInteger(p) || n < 1 || p < 0 || p > n) return null;
  if (p === 0) return { known: true, reason: 'whole' };
  if (p === n) return { known: true, reason: 'points' };
  if (p === 1) return { known: true, reason: 'lefschetz' };
  if (p === n - 1) return { known: true, reason: 'hard-lefschetz' };
  return { known: false, reason: 'open' };
}
