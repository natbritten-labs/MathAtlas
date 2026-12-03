/**
 * Harmonic forms as the smoothest representatives of their classes, for the lesson "The Smoothest
 * Representative".
 *
 *  - `energy`: ‖ω‖², the star1 inner product of a 1-form with itself.
 *  - `bumpPotential` and `swirlForm`: a gradient dα and a rotation δβ painted from smooth bumps placed
 *    at chosen vertices, for building messy flows ω = h + dα (+ δβ).
 *  - `heatRecord` and `runHeatFlow`: heat flow ∂ω/∂t = −Δω, explicit or implicit, recording at each
 *    step the energy, the distance to a given harmonic form, and the periods round given loops.
 *  - `dualHarmonicBasis`: the 2g harmonic forms dual to the standard loops, ∫ over loop i of form j = δᵢⱼ.
 *  - `lowestEigenvalues`: the bottom of the spectrum of the 1-form Laplacian, by subspace iteration
 *    with shifted solves and Rayleigh–Ritz. On a surface with g holes there are exactly 2g zeros.
 *  - `circleShape`, `circleIntegral`, `circleEnergy`: the one-dimensional picture on a circle,
 *    ω = (c + A f′(θ)) dθ, whose integral is 2πc whatever f is and whose energy is 2πc² + A²∫f′².
 *
 * Everything on the mesh is exact linear algebra for the mesh (the dimension 2g, orthogonality, the
 * constancy of periods under heat flow); the mesh's harmonic forms approximate the smooth ones.
 */
import type { Mesh } from './mesh';
import {
  d1,
  d1T,
  heatStep,
  hodgeLaplacian1,
  implicitHeatStep,
  inner1,
  integrate,
  seededRandom,
  solveDense,
  type Loop,
  type Stars,
} from './dec';

// ---------------------------------------------------------------- energy and painted flows

/** The energy ‖ω‖² = Σ star1 · ω² of a 1-form. */
export function energy(stars: Stars, w: ArrayLike<number>): number {
  return inner1(stars, w, w);
}

/** The distance ‖a − b‖ between two 1-forms in the star1 inner product. */
export function distance(stars: Stars, a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let e = 0; e < stars.star1.length; e++) {
    const d = a[e] - b[e];
    s += stars.star1[e] * d * d;
  }
  return Math.sqrt(s);
}

/** A smooth bump centred on a vertex: height · exp(−d² / (2 width²)), d the straight-line distance. */
export interface Bump {
  vertex: number;
  height: number;
  width: number;
}

/** Evaluate a sum of bumps at the point (x, y, z). Bumps with a bad vertex or width are skipped. */
function bumpsAt(mesh: Mesh, bumps: readonly Bump[], x: number, y: number, z: number): number {
  const p = mesh.positions;
  let s = 0;
  for (const { vertex, height, width } of bumps) {
    if (!(width > 0) || !Number.isFinite(height) || !(vertex >= 0 && vertex < mesh.vertexCount)) continue;
    const dx = x - p[3 * vertex];
    const dy = y - p[3 * vertex + 1];
    const dz = z - p[3 * vertex + 2];
    s += height * Math.exp(-(dx * dx + dy * dy + dz * dz) / (2 * width * width));
  }
  return s;
}

/** A function on the vertices: the sum of the bumps at each vertex. Its gradient d0(α) is exact. */
export function bumpPotential(mesh: Mesh, bumps: readonly Bump[]): Float64Array {
  const p = mesh.positions;
  const out = new Float64Array(mesh.vertexCount);
  for (let v = 0; v < mesh.vertexCount; v++) out[v] = bumpsAt(mesh, bumps, p[3 * v], p[3 * v + 1], p[3 * v + 2]);
  return out;
}

/**
 * A rotation (coexact flow) δβ swirling round each bump: with ψ the sum of the bumps at each face's
 * centre, β = ψ · area is a 2-form and δβ = ⋆₁⁻¹ d1ᵀ ⋆₂ β = ⋆₁⁻¹ d1ᵀ ψ. It is co-closed (no sources)
 * and orthogonal to every closed flow, so it carries no period that means anything.
 */
export function swirlForm(mesh: Mesh, stars: Stars, bumps: readonly Bump[]): Float64Array {
  const p = mesh.positions;
  const psi = new Float64Array(mesh.faceCount);
  for (let f = 0; f < mesh.faceCount; f++) {
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = 0; k < 3; k++) {
      const v = mesh.faces[3 * f + k];
      x += p[3 * v] / 3;
      y += p[3 * v + 1] / 3;
      z += p[3 * v + 2] / 3;
    }
    psi[f] = bumpsAt(mesh, bumps, x, y, z);
  }
  const out = d1T(mesh, psi);
  for (let e = 0; e < out.length; e++) out[e] /= stars.star1[e];
  return out;
}

/** The sum Σ cᵢ · formᵢ of 1-forms of the same length. */
export function combine(coefficients: readonly number[], forms: readonly ArrayLike<number>[], length: number): Float64Array {
  const out = new Float64Array(length);
  forms.forEach((w, i) => {
    const c = coefficients[i] ?? 0;
    if (c === 0) return;
    for (let e = 0; e < length; e++) out[e] += c * w[e];
  });
  return out;
}

// ---------------------------------------------------------------- residuals

/**
 * How far a 1-form is from harmonic: the largest |dω| over the faces (swirl, as a density: divided by
 * the face area) and the largest |δω| over the vertices (sources, divided by the vertex's dual area),
 * each relative to the size of ω (its root-mean-square value per unit length). Zero for a harmonic form.
 */
export function harmonicResiduals(mesh: Mesh, stars: Stars, w: ArrayLike<number>): { curl: number; divergence: number } {
  const size = Math.sqrt(energy(stars, w) / Math.max(1e-300, totalArea(stars)));
  if (!(size > 0)) return { curl: 0, divergence: 0 };
  const curl = d1(mesh, w);
  let maxCurl = 0;
  for (let f = 0; f < curl.length; f++) maxCurl = Math.max(maxCurl, Math.abs(curl[f] * stars.star2[f]));
  const weighted = new Float64Array(mesh.edgeCount);
  for (let e = 0; e < weighted.length; e++) weighted[e] = stars.star1[e] * w[e];
  const div = new Float64Array(mesh.vertexCount);
  for (let e = 0; e < mesh.edgeCount; e++) {
    div[mesh.edges[2 * e + 1]] += weighted[e];
    div[mesh.edges[2 * e]] -= weighted[e];
  }
  let maxDiv = 0;
  for (let v = 0; v < div.length; v++) maxDiv = Math.max(maxDiv, Math.abs(div[v] / stars.star0[v]));
  return { curl: maxCurl / size, divergence: maxDiv / size };
}

function totalArea(stars: Stars): number {
  let s = 0;
  for (let v = 0; v < stars.star0.length; v++) s += stars.star0[v];
  return s;
}

// ---------------------------------------------------------------- heat flow

export interface HeatRecord {
  t: number;
  energy: number;
  /** ‖ω − h‖ for the harmonic form h given */
  distance: number;
  /** the integrals of ω round the loops given */
  periods: number[];
}

/** The numbers recorded for ω at time t. */
function heatRecord(stars: Stars, w: ArrayLike<number>, t: number, harmonic: ArrayLike<number>, loops: readonly Loop[]): HeatRecord {
  return { t, energy: energy(stars, w), distance: distance(stars, w, harmonic), periods: loops.map((l) => integrate(w, l)) };
}

export type HeatMethod = 'explicit' | 'implicit';

/** One step of heat flow by either method (explicit is stable only for dt < 2 / λmax). */
function heatAdvance(mesh: Mesh, stars: Stars, w: ArrayLike<number>, dt: number, method: HeatMethod): Float64Array {
  return method === 'explicit' ? heatStep(mesh, stars, w, dt) : implicitHeatStep(mesh, stars, w, dt);
}

/**
 * Run heat flow from ω₀ for `steps` steps of size dt, recording after each step (and at t = 0).
 * `harmonic` is the harmonic part of ω₀, found independently (by `hodgeDecomposition`).
 */
export function runHeatFlow(
  mesh: Mesh,
  stars: Stars,
  w0: ArrayLike<number>,
  options: { steps: number; dt: number; method: HeatMethod; harmonic: ArrayLike<number>; loops: readonly Loop[] },
): { form: Float64Array; records: HeatRecord[] } {
  const { steps, dt, method, harmonic, loops } = options;
  let w: Float64Array = Float64Array.from(w0);
  const records = [heatRecord(stars, w, 0, harmonic, loops)];
  for (let i = 1; i <= steps; i++) {
    w = heatAdvance(mesh, stars, w, dt, method);
    records.push(heatRecord(stars, w, i * dt, harmonic, loops));
  }
  return { form: w, records };
}

// ---------------------------------------------------------------- the dual basis

/**
 * The harmonic forms dual to the loops: from any basis of harmonic forms and 2g loops whose classes
 * form a basis, the forms D_j with ∫ over loop i of D_j = δᵢⱼ. With P_ij = ∫ over loop i of basis_j,
 * D = basis · P⁻¹. Null if the counts differ or P is singular (the loops do not span).
 */
export function dualHarmonicBasis(basis: readonly Float64Array[], loops: readonly Loop[]): Float64Array[] | null {
  const n = basis.length;
  if (loops.length !== n) return null;
  if (n === 0) return [];
  const P = loops.map((loop) => basis.map((h) => integrate(h, loop)));
  const identity = basis.map((_, i) => basis.map((__, j) => (i === j ? 1 : 0)));
  let inverse: number[][];
  try {
    inverse = solveDense(P, identity);
  } catch {
    return null;
  }
  const E = basis[0].length;
  return basis.map((_, j) => combine(basis.map((__, k) => inverse[k][j]), basis, E));
}

/** The period matrix: entry (i, j) is the integral of form j round loop i. */
export function periodMatrix(forms: readonly ArrayLike<number>[], loops: readonly Loop[]): number[][] {
  return loops.map((loop) => forms.map((w) => integrate(w, loop)));
}

// ---------------------------------------------------------------- the spectrum

/**
 * The symmetric matrix A = ⋆₁Δ = ⋆₁ d0 ⋆₀⁻¹ d0ᵀ ⋆₁ + d1ᵀ ⋆₂ d1, applied without allocating: the same
 * operator as `hodgeLaplacian1` multiplied by ⋆₁, which makes it symmetric for conjugate gradients.
 */
function weightedLaplacian(mesh: Mesh, stars: Stars) {
  const { star0, star1, star2 } = stars;
  const { edges, faceEdges, faceSigns, edgeCount: E, vertexCount: V, faceCount: F } = mesh;
  const div = new Float64Array(V);
  const curl = new Float64Array(F);
  const apply = (x: Float64Array, out: Float64Array) => {
    div.fill(0);
    for (let e = 0; e < E; e++) {
      const t = star1[e] * x[e];
      div[edges[2 * e + 1]] += t;
      div[edges[2 * e]] -= t;
    }
    for (let v = 0; v < V; v++) div[v] /= star0[v];
    for (let e = 0; e < E; e++) out[e] = star1[e] * (div[edges[2 * e + 1]] - div[edges[2 * e]]);
    for (let f = 0; f < F; f++) {
      const i = 3 * f;
      curl[f] = star2[f] * (faceSigns[i] * x[faceEdges[i]] + faceSigns[i + 1] * x[faceEdges[i + 1]] + faceSigns[i + 2] * x[faceEdges[i + 2]]);
    }
    for (let f = 0; f < F; f++) for (let k = 0; k < 3; k++) out[faceEdges[3 * f + k]] += faceSigns[3 * f + k] * curl[f];
  };
  // Its diagonal: star1² (1/star0[a] + 1/star0[b]) from the first term, Σ star2 over the two faces from the second.
  const diagonal = new Float64Array(E);
  for (let e = 0; e < E; e++) diagonal[e] = star1[e] * star1[e] * (1 / star0[edges[2 * e]] + 1 / star0[edges[2 * e + 1]]);
  for (let f = 0; f < F; f++) for (let k = 0; k < 3; k++) diagonal[faceEdges[3 * f + k]] += star2[f];
  return { apply, diagonal };
}

/**
 * Preconditioned conjugate gradients for (σ⋆₁ + ⋆₁Δ) x = b, starting from x (overwritten with the
 * answer). The preconditioner is the diagonal.
 */
function shiftedSolve(
  op: ReturnType<typeof weightedLaplacian>,
  star1: Float64Array,
  sigma: number,
  b: Float64Array,
  x: Float64Array,
  tolerance: number,
  scratch: { r: Float64Array; z: Float64Array; p: Float64Array; q: Float64Array },
): void {
  const E = b.length;
  const { r, z, p, q } = scratch;
  const diag = op.diagonal;
  const apply = (v: Float64Array, out: Float64Array) => {
    op.apply(v, out);
    for (let e = 0; e < E; e++) out[e] += sigma * star1[e] * v[e];
  };
  apply(x, r);
  let bb = 0;
  let rz = 0;
  let rr = 0;
  for (let e = 0; e < E; e++) {
    r[e] = b[e] - r[e];
    const d = diag[e] + sigma * star1[e];
    z[e] = r[e] / d;
    p[e] = z[e];
    bb += b[e] * b[e];
    rz += r[e] * z[e];
    rr += r[e] * r[e];
  }
  const stop = tolerance * tolerance * Math.max(bb, 1e-300);
  for (let it = 0; it < 5000 && rr > stop; it++) {
    apply(p, q);
    let pq = 0;
    for (let e = 0; e < E; e++) pq += p[e] * q[e];
    if (!(pq > 0)) break;
    const a = rz / pq;
    let next = 0;
    rr = 0;
    for (let e = 0; e < E; e++) {
      x[e] += a * p[e];
      r[e] -= a * q[e];
      z[e] = r[e] / (diag[e] + sigma * star1[e]);
      next += r[e] * z[e];
      rr += r[e] * r[e];
    }
    const beta = next / rz;
    rz = next;
    for (let e = 0; e < E; e++) p[e] = z[e] + beta * p[e];
  }
}

/** Eigenvalues (ascending) and eigenvectors (as columns) of a small symmetric matrix, by cyclic Jacobi rotations. */
export function symmetricEigen(matrix: readonly (readonly number[])[]): { values: number[]; vectors: number[][] } {
  const n = matrix.length;
  const A = matrix.map((row) => row.slice());
  const V: number[][] = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    let scale = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (i !== j) off += A[i][j] * A[i][j];
        scale += A[i][j] * A[i][j];
      }
    if (!(off > 1e-30 * Math.max(scale, 1e-300))) break;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        if (A[p][q] === 0) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k];
          const aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p];
          const vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
  }
  const order = A.map((_, i) => i).sort((i, j) => A[i][i] - A[j][j]);
  return { values: order.map((i) => A[i][i]), vectors: V.map((row) => order.map((i) => row[i])) };
}

/** Gram–Schmidt (twice) in the star1 inner product; drops vectors that depend on earlier ones. */
function orthonormalise(stars: Stars, forms: readonly Float64Array[]): Float64Array[] {
  const out: Float64Array[] = [];
  for (const f of forms) {
    const v = Float64Array.from(f);
    const before = Math.sqrt(energy(stars, v));
    for (let pass = 0; pass < 2; pass++)
      for (const q of out) {
        const c = inner1(stars, v, q);
        for (let e = 0; e < v.length; e++) v[e] -= c * q[e];
      }
    const size = Math.sqrt(energy(stars, v));
    if (!(size > 1e-10 * before)) continue;
    for (let e = 0; e < v.length; e++) v[e] /= size;
    out.push(v);
  }
  return out;
}

export interface SpectrumState {
  /** the current estimates of the lowest eigenvalues (Ritz values), ascending; empty before the first round */
  values: number[];
  /** completed rounds of subspace iteration */
  rounds: number;
  /** the largest change in the wanted values over the last round, relative to the largest of them */
  change: number;
  done: boolean;
}

/**
 * The lowest `count` eigenvalues of the 1-form Laplacian Δ = dδ + δd, by subspace iteration, one
 * linear solve at a time so that a page can spread the work over animation frames. A block of
 * `count + extra` random forms is repeatedly replaced by the solutions of (σ + Δ) y = x, which
 * magnifies the parts with small eigenvalues by 1/(σ + λ), and then rotated by Rayleigh–Ritz (the
 * eigenvectors of the small matrix ⟨xᵢ, Δxⱼ⟩). Solves are warm-started and loose at first, tightening
 * as the values settle. The harmonic forms come out as eigenvalue 0 (to about 10⁻²⁰ of the gap).
 */
export function spectrumIteration(
  mesh: Mesh,
  stars: Stars,
  count: number,
  options: { sigma?: number; extra?: number; maxRounds?: number; seed?: number; tolerance?: number } = {},
) {
  const { sigma = 0.25, extra = 4, maxRounds = 60, seed = 3, tolerance = 1e-9 } = options;
  const E = mesh.edgeCount;
  const wanted = Math.max(0, Math.min(count, E));
  const k = Math.min(wanted + extra, E);
  const { star1 } = stars;
  const op = weightedLaplacian(mesh, stars);
  const random = seededRandom(seed);
  let X: Float64Array[] = Array.from({ length: k }, () => Float64Array.from({ length: E }, () => 2 * random() - 1));
  let theta: number[] = [];
  let Y: Float64Array[] = [];
  let column = 0;
  let solveTolerance = 1e-4;
  const scratch = { r: new Float64Array(E), z: new Float64Array(E), p: new Float64Array(E), q: new Float64Array(E) };
  const b = new Float64Array(E);
  const state: SpectrumState = { values: [], rounds: 0, change: Infinity, done: wanted === 0 };

  const rayleighRitz = () => {
    const Q = orthonormalise(stars, Y);
    const AQ = Q.map((q) => {
      const out = new Float64Array(E);
      op.apply(q, out);
      return out;
    });
    // ⟨qᵢ, Δqⱼ⟩ in the star1 inner product is the plain dot product qᵢ · (⋆₁Δ qⱼ).
    const dot = (a: Float64Array, c: Float64Array) => {
      let s = 0;
      for (let e = 0; e < E; e++) s += a[e] * c[e];
      return s;
    };
    const H = Q.map((qi, i) => Q.map((qj, j) => (dot(qi, AQ[j]) + dot(qj, AQ[i])) / 2));
    const { values, vectors } = symmetricEigen(H);
    X = values.map((_, c) => combine(Q.map((__, r) => vectors[r][c]), Q, E));
    const previous = theta;
    theta = values;
    state.rounds++;
    const n = Math.min(wanted, theta.length);
    if (previous.length >= n) {
      const top = Math.max(1e-300, Math.abs(theta[n - 1]));
      let change = 0;
      for (let i = 0; i < n; i++) change = Math.max(change, Math.abs(theta[i] - previous[i]));
      state.change = change / top;
      solveTolerance = Math.max(1e-12, Math.min(1e-4, 1e-3 * state.change));
      if (state.change <= tolerance && solveTolerance <= 1e-11) state.done = true;
    }
    if (state.rounds >= maxRounds) state.done = true;
    state.values = theta.slice(0, n);
    Y = [];
    column = 0;
  };

  /** Do one linear solve (and the Rayleigh–Ritz step when a round is complete). */
  const step = (): SpectrumState => {
    if (state.done) return state;
    const x = X[column];
    for (let e = 0; e < E; e++) b[e] = star1[e] * x[e];
    const g = theta.length > column ? 1 / (sigma + Math.max(0, theta[column])) : 1 / sigma;
    const y = new Float64Array(E);
    for (let e = 0; e < E; e++) y[e] = g * x[e];
    shiftedSolve(op, star1, sigma, b, y, solveTolerance, scratch);
    Y.push(y);
    column++;
    if (column >= X.length) rayleighRitz();
    return state;
  };

  /** The current eigenvectors (orthonormal in the star1 inner product) for the values reported. */
  const vectors = () => X.slice(0, state.values.length);

  return { step, state, vectors, blockSize: k };
}

export interface Spectrum {
  values: number[];
  vectors: Float64Array[];
  /** the largest ‖Δx − λx‖ over the vectors, relative to the largest Ritz value of the block */
  residual: number;
  rounds: number;
}

/** Run `spectrumIteration` to the end. */
export function lowestEigenvalues(mesh: Mesh, stars: Stars, count: number, options: Parameters<typeof spectrumIteration>[3] = {}): Spectrum {
  const it = spectrumIteration(mesh, stars, count, options);
  while (!it.state.done) it.step();
  const values = it.state.values;
  const vectors = it.vectors();
  const scale = Math.max(1e-300, ...values.map(Math.abs));
  let residual = 0;
  vectors.forEach((x, i) => {
    const lx = hodgeLaplacian1(mesh, stars, x);
    for (let e = 0; e < lx.length; e++) lx[e] -= values[i] * x[e];
    residual = Math.max(residual, Math.sqrt(energy(stars, lx)) / scale);
  });
  return { values, vectors, residual, rounds: it.state.rounds };
}

/**
 * How many of the values count as zero: those at most `threshold` times the largest value given.
 * With the 2g + 6 lowest eigenvalues of a surface's Laplacian this is 2g.
 */
export function countZeros(values: readonly number[], threshold = 1e-8): number {
  if (values.length === 0) return 0;
  const scale = Math.max(...values.map(Math.abs));
  if (!(scale > 0)) return values.length;
  return values.filter((v) => Math.abs(v) <= threshold * scale).length;
}

// ---------------------------------------------------------------- one dimension: the circle

export type CircleShapeKind = 'one-bump' | 'two-bumps' | 'wiggle';

/** A smooth periodic function f on the circle with its derivative, scaled so that max |f| = 1. */
export interface CircleShape {
  f: (theta: number) => number;
  df: (theta: number) => number;
}

/**
 * The shapes for the circle demo: a single bump exp(κ(cos(θ − φ) − 1)), two bumps of different
 * heights, or a random smooth wiggle Σ (aₖ cos kθ + bₖ sin kθ)/k² for k = 1 … 6 (seeded). Each is
 * divided by its largest absolute value on a fine grid, so the amplitude slider means "height".
 */
export function circleShape(kind: CircleShapeKind, seed = 1): CircleShape {
  let raw: CircleShape;
  if (kind === 'one-bump') {
    const kappa = 4;
    const phi = Math.PI / 3;
    raw = {
      f: (t) => Math.exp(kappa * (Math.cos(t - phi) - 1)),
      df: (t) => -kappa * Math.sin(t - phi) * Math.exp(kappa * (Math.cos(t - phi) - 1)),
    };
  } else if (kind === 'two-bumps') {
    const kappa = 6;
    const bump = (phi: number, h: number): CircleShape => ({
      f: (t) => h * Math.exp(kappa * (Math.cos(t - phi) - 1)),
      df: (t) => -h * kappa * Math.sin(t - phi) * Math.exp(kappa * (Math.cos(t - phi) - 1)),
    });
    const a = bump(0.4, 1);
    const b = bump(0.4 + 2.6, -0.7);
    raw = { f: (t) => a.f(t) + b.f(t), df: (t) => a.df(t) + b.df(t) };
  } else {
    const random = seededRandom(seed);
    const terms = Array.from({ length: 6 }, (_, i) => ({ k: i + 1, a: 2 * random() - 1, b: 2 * random() - 1 }));
    raw = {
      f: (t) => terms.reduce((s, { k, a, b }) => s + (a * Math.cos(k * t) + b * Math.sin(k * t)) / (k * k), 0),
      df: (t) => terms.reduce((s, { k, a, b }) => s + (-a * Math.sin(k * t) + b * Math.cos(k * t)) / k, 0),
    };
  }
  let peak = 0;
  for (let i = 0; i < 2048; i++) peak = Math.max(peak, Math.abs(raw.f((2 * Math.PI * i) / 2048)));
  const s = peak > 0 ? 1 / peak : 1;
  return { f: (t) => s * raw.f(t), df: (t) => s * raw.df(t) };
}

/**
 * ∫₀^{2π} g(θ) dθ for a smooth periodic g by the trapezoid rule with n points, which for periodic
 * functions converges faster than any power of 1/n.
 */
export function periodicIntegral(g: (theta: number) => number, n = 512): number {
  if (!(n >= 1)) return 0;
  let s = 0;
  for (let i = 0; i < n; i++) s += g((2 * Math.PI * i) / n);
  return (2 * Math.PI * s) / n;
}

/** The integral of ω = (c + A f′) dθ round the circle, computed numerically: 2πc whatever f is. */
export function circleIntegral(c: number, amplitude: number, shape: CircleShape, n = 512): number {
  return periodicIntegral((t) => c + amplitude * shape.df(t), n);
}

/** The energy ∫ ω² dθ of ω = (c + A f′) dθ, computed numerically from ω itself. */
export function circleEnergy(c: number, amplitude: number, shape: CircleShape, n = 512): number {
  return periodicIntegral((t) => (c + amplitude * shape.df(t)) ** 2, n);
}

/** The same energy split the other way: 2πc² + A² ∫ f′² dθ (the cross term ∫ 2cA f′ vanishes). */
export function circleEnergySplit(c: number, amplitude: number, shape: CircleShape, n = 512): { winding: number; gradient: number; total: number } {
  const winding = 2 * Math.PI * c * c;
  const gradient = amplitude * amplitude * periodicIntegral((t) => shape.df(t) ** 2, n);
  return { winding, gradient, total: winding + gradient };
}
