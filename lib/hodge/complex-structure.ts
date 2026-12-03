/**
 * The complex structure on harmonic 1-forms: the quarter-turn ⋆, holomorphic forms and period matrices.
 *
 * On an oriented surface with a metric, the Hodge star on 1-forms turns every arrow by a right angle
 * (⋆dx = dy, ⋆dy = −dx in local coordinates where the metric is a multiple of dx² + dy²), so ⋆⋆ = −1:
 * on harmonic forms ⋆ behaves like multiplication by i. With this convention ⋆dz = −i dz for
 * dz = dx + i dy, and the holomorphic 1-forms are exactly h + i⋆h for harmonic h, the −i eigenspace of ⋆.
 *
 * Flat torus ℂ/(ℤ + ℤτ), τ = s + it with t > 0. A constant form ω = p dx + q dy has periods
 * A = ∫_a ω = p round a (the edge 0 → 1) and B = ∫_b ω = ps + qt round b (the edge 0 → τ), and
 * ⋆ω = −q dx + p dy. In period coordinates the star is the matrix
 *   J(τ) = (1/t) [[ s, −1 ], [ s² + t², −s ]],   trace 0, determinant 1, so J² = −1,
 * and dz has periods 1 and τ. `flatStar` gives J(τ); `flatPeriods` integrates a constant field along the
 * two edges (a separate route, so the two can be compared).
 *
 * On a mesh (`./mesh`, `./dec`): the matrix of ⋆ on a harmonic basis comes from `starOnHarmonic`, whose
 * square is about −1.08 rather than −1 (a discretisation error) and is rescaled by `normaliseStar`.
 * `complexStructure` reports both, and the eigenvalues of the normalised J (g near +i, g near −i).
 * `periodMatrix` builds the holomorphic forms ωⱼ = hⱼ + i⋆hⱼ normalised so that ∫_{aᵢ} ωⱼ = δᵢⱼ and their
 * periods Ωᵢⱼ = ∫_{bᵢ} ωⱼ: symmetric with positive-definite imaginary part (Riemann's relations). On the
 * torus of revolution with radii R > r the exact answer is τ = i·√(R² − r²)/r (`torusModulus`), for the
 * loops a round the tube and b round the hole of `torusLoopPoints`.
 *
 * Stars. `hodgeStars` raises every cotangent weight to at least 5% of the mean. On `torusMesh` every
 * quad is an almost exactly cyclic trapezoid, so the true weight of each diagonal is about 0 and a third
 * of the edges are raised to that floor; the bias does not shrink with the mesh, and it is most of the
 * "J² ≈ −1.08" and of a 4–9% error in τ that stays put on finer meshes. `cotanStars` is the same
 * construction with a floor of 10⁻⁴ of the mean (still positive, which is all the discrete Hodge
 * theorem needs); with it J² → −1 and τ converges to the exact value. This lesson uses it throughout.
 */
import { type Mesh, genusMesh, standardLoopPoints, torusLoopPoints, torusMesh } from './mesh';
import { type Loop, type Stars, faceVectors, harmonicBasis, integrate, loopThroughPoints, normaliseStar, starOnHarmonic } from './dec';
import { type Complex, cx } from './lattice';

// ---------------------------------------------------------------- stars and surfaces

/**
 * The diagonal Hodge stars of the mesh's own geometry, as in `hodgeStars` (barycentric dual areas,
 * cotangent weights, inverse face areas), but with the cotangent weights raised only to `floor` times
 * their mean size where they are smaller.
 */
export function cotanStars(mesh: Mesh, floor = 1e-4): Stars {
  const star0 = new Float64Array(mesh.vertexCount);
  const star1 = new Float64Array(mesh.edgeCount);
  const star2 = new Float64Array(mesh.faceCount);
  const p = mesh.positions;
  const at = (v: number) => [p[3 * v], p[3 * v + 1], p[3 * v + 2]];
  for (let f = 0; f < mesh.faceCount; f++) {
    const v = [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]];
    const q = v.map(at);
    const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const len = (a: number[]) => Math.hypot(a[0], a[1], a[2]);
    const area = Math.max(1e-14, 0.5 * len(cross(sub(q[1], q[0]), sub(q[2], q[0]))));
    star2[f] = 1 / area;
    for (let k = 0; k < 3; k++) {
      star0[v[k]] += area / 3;
      const o = q[(k + 2) % 3];
      const u = sub(q[k], o);
      const w = sub(q[(k + 1) % 3], o);
      const cot = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.max(1e-14, len(cross(u, w)));
      star1[mesh.faceEdges[3 * f + k]] += 0.5 * cot;
    }
  }
  let mean = 0;
  for (let e = 0; e < mesh.edgeCount; e++) mean += Math.abs(star1[e]);
  mean /= Math.max(1, mesh.edgeCount);
  for (let e = 0; e < mesh.edgeCount; e++) star1[e] = Math.max(star1[e], floor * mean);
  return { star0, star1, star2 };
}

/** A surface ready for the lesson: mesh, stars, an orthonormal harmonic basis, and the standard loops along edges. */
export interface PreparedSurface {
  mesh: Mesh;
  stars: Stars;
  basis: Float64Array[];
  /** a₁, b₁, a₂, b₂, … snapped to edges */
  loops: Loop[];
  /** the same loops as smooth curves lifted a little off the surface, for drawing */
  drawn: [number, number, number][][];
}

function prepare(mesh: Mesh, points: [number, number, number][][], drawn: [number, number, number][][]): PreparedSurface {
  const stars = cotanStars(mesh);
  const basis = harmonicBasis(mesh, stars);
  return { mesh, stars, basis, loops: points.map((q) => loopThroughPoints(mesh, q)), drawn };
}

/** The torus of revolution `torusMesh(n, m, R, r)` with a round the tube and b round the hole. */
export function preparedTorus(n: number, m: number, R: number, r: number): PreparedSurface {
  return prepare(torusMesh(n, m, R, r), torusLoopPoints(R, r, 64), torusLoopPoints(R, r, 96, 1.04));
}

/** The surface with g holes `genusMesh(g, resolution)` with its standard loops. */
export function preparedGenus(g: number, resolution: number): PreparedSurface {
  return prepare(genusMesh(g, resolution), standardLoopPoints(g, 64), standardLoopPoints(g, 96, 1.06));
}

// ---------------------------------------------------------------- small matrix helpers

/** The product of two square (or compatible) real matrices. */
export function matMul(A: number[][], B: number[][]): number[][] {
  const m = B[0]?.length ?? 0;
  return A.map((row) => Array.from({ length: m }, (_, k) => row.reduce((s, x, j) => s + x * B[j][k], 0)));
}

/** A real matrix applied to a vector. */
export function applyMatrix(A: number[][], v: readonly number[]): number[] {
  return A.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));
}

/** The largest entry of |J² + 1|: how far J is from squaring to −1. */
export function squareDefect(J: number[][]): number {
  const S = matMul(J, J);
  let worst = 0;
  for (let i = 0; i < S.length; i++) for (let k = 0; k < S.length; k++) worst = Math.max(worst, Math.abs(S[i][k] + (i === k ? 1 : 0)));
  return worst;
}

// ---------------------------------------------------------------- flat torus

/** A constant 1-form p dx + q dy on the flat torus: the constant field (p, q). */
export interface FlatField {
  p: number;
  q: number;
}

/** True when τ is a usable lattice parameter: finite with positive imaginary part. */
const goodTau = (tau: Complex) => Number.isFinite(tau.re) && Number.isFinite(tau.im) && tau.im > 0;

/**
 * The periods of a constant field round a (the edge 0 → 1) and b (the edge 0 → τ), computed as line
 * integrals along the two edges by the midpoint rule (exact for a constant field, and independent of
 * the formula for J).
 */
export function flatPeriods(field: FlatField, tau: Complex, steps = 16): [number, number] {
  const along = (ex: number, ey: number) => {
    let s = 0;
    for (let k = 0; k < steps; k++) s += (field.p * ex + field.q * ey) / steps;
    return s;
  };
  return [along(1, 0), along(tau.re, tau.im)];
}

/** The quarter-turn of a constant field: every arrow turned 90° anticlockwise, ⋆(p dx + q dy) = −q dx + p dy. */
export function quarterTurn(field: FlatField): FlatField {
  return { p: -field.q, q: field.p };
}

/** The constant field with periods A round a and B round b; null unless Im τ > 0. */
export function fieldWithPeriods(A: number, B: number, tau: Complex): FlatField | null {
  if (!goodTau(tau) || !Number.isFinite(A) || !Number.isFinite(B)) return null;
  return { p: A, q: (B - tau.re * A) / tau.im };
}

/** The matrix of the star in period coordinates (A, B) on ℂ/(ℤ + ℤτ); null unless Im τ > 0. */
export function flatStar(tau: Complex): number[][] | null {
  if (!goodTau(tau)) return null;
  const { re: s, im: t } = tau;
  return [
    [s / t, -1 / t],
    [(s * s + t * t) / t, -s / t],
  ];
}

/** The periods of dz = dx + i dy round a and b, from the periods of dx and dy (so 1 and τ). */
export function holomorphicPeriods(tau: Complex): [Complex, Complex] {
  const dx = flatPeriods({ p: 1, q: 0 }, tau);
  const dy = flatPeriods({ p: 0, q: 1 }, tau);
  return [cx(dx[0], dy[0]), cx(dx[1], dy[1])];
}

// ---------------------------------------------------------------- eigenvalues of small matrices

/**
 * The eigenvalues of a small real square matrix (n ≤ 8 or so): the characteristic polynomial by the
 * Faddeev–LeVerrier recursion, then its roots by Durand–Kerner iteration. Repeated roots converge more
 * slowly and to about half the digits, which is plenty for display. Sorted by imaginary part, then real.
 */
export function eigenvalues(A: number[][]): Complex[] {
  const n = A.length;
  if (n === 0) return [];
  // coefficients c[0..n] of det(λ − A) = Σ c_k λ^k, c[n] = 1
  const c = new Array<number>(n + 1).fill(0);
  c[n] = 1;
  let M: number[][] = A.map(() => new Array<number>(n).fill(0));
  for (let k = 1; k <= n; k++) {
    const AM = matMul(A, M);
    M = AM.map((row, i) => row.map((x, j) => x + (i === j ? c[n - k + 1] : 0)));
    const AMk = matMul(A, M);
    let trace = 0;
    for (let i = 0; i < n; i++) trace += AMk[i][i];
    c[n - k] = -trace / k;
  }
  const scale = Math.max(1, ...c.map(Math.abs));
  let roots: Complex[] = Array.from({ length: n }, (_, k) => {
    // powers of 0.4 + 0.9i, a standard start that is not symmetric about the real axis
    let z = cx(1, 0);
    for (let j = 0; j < k; j++) z = cx(z.re * 0.4 - z.im * 0.9, z.re * 0.9 + z.im * 0.4);
    return cx(z.re * scale, z.im * scale);
  });
  const evaluate = (z: Complex): Complex => {
    let v = cx(c[n], 0);
    for (let k = n - 1; k >= 0; k--) v = cx(v.re * z.re - v.im * z.im + c[k], v.re * z.im + v.im * z.re);
    return v;
  };
  for (let it = 0; it < 2000; it++) {
    let moved = 0;
    const next = roots.map((z, i) => {
      let den = cx(1, 0);
      roots.forEach((w, j) => {
        if (j === i) return;
        const d = cx(z.re - w.re, z.im - w.im);
        den = cx(den.re * d.re - den.im * d.im, den.re * d.im + den.im * d.re);
      });
      const num = evaluate(z);
      const dd = den.re * den.re + den.im * den.im;
      if (!(dd > 1e-300)) return cx(z.re + 1e-9, z.im + 1e-9);
      const q = cx((num.re * den.re + num.im * den.im) / dd, (num.im * den.re - num.re * den.im) / dd);
      moved = Math.max(moved, Math.hypot(q.re, q.im));
      return cx(z.re - q.re, z.im - q.im);
    });
    roots = next;
    if (moved < 1e-15 * scale) break;
  }
  return roots.sort((a, b) => a.im - b.im || a.re - b.re);
}

// ---------------------------------------------------------------- complex structure on a mesh

export interface ComplexStructure {
  /** the star on the harmonic basis, as computed: ⋆hⱼ = Σᵢ raw[i][j] hᵢ */
  raw: number[][];
  /** the mean of the diagonal of raw², about −1.08 on a fine torus */
  rawSquareDiagonal: number;
  /** the largest off-diagonal entry of raw², in size */
  rawSquareOffDiagonal: number;
  /** raw rescaled so that J² = −1 on average */
  J: number[][];
  /** the largest entry of |J² + 1| after rescaling */
  squareError: number;
  /** the eigenvalues of J */
  eigenvalues: Complex[];
  /** how many eigenvalues lie near +i and near −i (within 0.25) */
  plus: number;
  minus: number;
}

/**
 * The complex structure on the harmonic forms of a mesh, from an orthonormal harmonic basis. Null if the
 * star cannot be computed or does not square to something negative. With an empty basis (genus 0)
 * everything is empty.
 */
export function complexStructure(mesh: Mesh, stars: Stars, basis: Float64Array[]): ComplexStructure | null {
  const n = basis.length;
  if (n === 0) return { raw: [], rawSquareDiagonal: 0, rawSquareOffDiagonal: 0, J: [], squareError: 0, eigenvalues: [], plus: 0, minus: 0 };
  let raw: number[][];
  try {
    raw = starOnHarmonic(mesh, stars, basis);
  } catch {
    return null;
  }
  if (!raw.every((row) => row.every(Number.isFinite))) return null;
  const S = matMul(raw, raw);
  let diag = 0;
  let off = 0;
  for (let i = 0; i < n; i++)
    for (let k = 0; k < n; k++) {
      if (i === k) diag += S[i][k] / n;
      else off = Math.max(off, Math.abs(S[i][k]));
    }
  const normalised = normaliseStar(raw);
  if (!normalised) return null;
  const J = normalised.J;
  const eig = eigenvalues(J);
  const near = (z: Complex, sign: number) => Math.hypot(z.re, z.im - sign) < 0.25;
  return {
    raw,
    rawSquareDiagonal: diag,
    rawSquareOffDiagonal: off,
    J,
    squareError: squareDefect(J),
    eigenvalues: eig,
    plus: eig.filter((z) => near(z, 1)).length,
    minus: eig.filter((z) => near(z, -1)).length,
  };
}

/** The harmonic form Σ cⱼ hⱼ as numbers on edges. */
export function combine(basis: readonly Float64Array[], c: readonly number[], edgeCount: number): Float64Array {
  const out = new Float64Array(edgeCount);
  basis.forEach((h, j) => {
    const k = c[j] ?? 0;
    if (k !== 0) for (let e = 0; e < edgeCount; e++) out[e] += k * h[e];
  });
  return out;
}

export interface Perpendicularity {
  /** the mean |cos| of the angle between the arrows of h and ⋆h on each face (0 when perpendicular) */
  meanAbsCos: number;
  /** the mean of |⋆h| / |h| per face (1 when equally long) */
  lengthRatio: number;
  /** the mean signed sine, n · (h × ⋆h) / (|h||⋆h|): +1 when ⋆h is h turned anticlockwise seen from outside */
  turn: number;
}

/**
 * How nearly the arrows of ⋆h are the arrows of h turned by a right angle, face by face (from
 * `faceVectors`). Faces are weighted by area × |h| × |⋆h|, so the few faces near a zero of the flow,
 * where the direction is meaningless, count for little. Null if either form vanishes.
 */
export function perpendicularity(mesh: Mesh, h: ArrayLike<number>, sh: ArrayLike<number>): Perpendicularity | null {
  const u = faceVectors(mesh, h);
  const v = faceVectors(mesh, sh);
  const p = mesh.positions;
  let weight = 0;
  let cosSum = 0;
  let sinSum = 0;
  let lenH = 0;
  let lenS = 0;
  for (let f = 0; f < mesh.faceCount; f++) {
    const [a, b, c] = [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]];
    const e1 = [p[3 * b] - p[3 * a], p[3 * b + 1] - p[3 * a + 1], p[3 * b + 2] - p[3 * a + 2]];
    const e2 = [p[3 * c] - p[3 * a], p[3 * c + 1] - p[3 * a + 1], p[3 * c + 2] - p[3 * a + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const twiceArea = Math.hypot(n[0], n[1], n[2]);
    if (!(twiceArea > 0)) continue;
    const x = [u[3 * f], u[3 * f + 1], u[3 * f + 2]];
    const y = [v[3 * f], v[3 * f + 1], v[3 * f + 2]];
    const lx = Math.hypot(x[0], x[1], x[2]);
    const ly = Math.hypot(y[0], y[1], y[2]);
    if (!(lx > 0) || !(ly > 0)) continue;
    const w = (twiceArea / 2) * lx * ly;
    const cos = (x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) / (lx * ly);
    const cr = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const sin = (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2]) / (twiceArea * lx * ly);
    weight += w;
    cosSum += w * Math.abs(cos);
    sinSum += w * sin;
    lenH += (twiceArea / 2) * lx * lx;
    lenS += (twiceArea / 2) * lx * ly;
  }
  if (!(weight > 0) || !(lenH > 0)) return null;
  return { meanAbsCos: cosSum / weight, lengthRatio: lenS / lenH, turn: sinSum / weight };
}

// ---------------------------------------------------------------- period matrix

export interface PeriodMatrix {
  g: number;
  /** Ω[i][j] = ∫ over bᵢ of ωⱼ */
  omega: Complex[][];
  /** ωⱼ = hⱼ' + i⋆hⱼ' with hⱼ' = Σₖ coefficients[j][k] (basis form k) */
  coefficients: number[][];
  /** the largest |∫_{aᵢ} ωⱼ − δᵢⱼ|, checking the normalisation (rounding size) */
  normalisationError: number;
  /** the largest |Ωᵢⱼ − Ωⱼᵢ| */
  symmetryError: number;
  /** the largest |Ωᵢⱼ| */
  size: number;
  /** the eigenvalues of the symmetric part of Im Ω, smallest first */
  imaginaryEigenvalues: number[];
}

/**
 * The normalised holomorphic forms and the period matrix of a surface, from an orthonormal harmonic
 * basis, the normalised star J on it, and the loops a₁, b₁, a₂, b₂, … along edges. With P the matrix of
 * periods of the basis (rows: loops), ω(c) = Σ cₖ hₖ + i ⋆(Σ cₖ hₖ) has ∫ ω(c) = P c + i P J c round each
 * loop, so ωⱼ is found by solving the real 2g × 2g system Re ∫_{aᵢ} ω = δᵢⱼ, Im ∫_{aᵢ} ω = 0. Null if the
 * sizes do not fit or the system is singular.
 */
export function periodMatrix(basis: readonly Float64Array[], J: number[][], loops: readonly Loop[]): PeriodMatrix | null {
  const n = basis.length;
  if (n === 0 || n % 2 !== 0 || loops.length !== n || J.length !== n) return null;
  const g = n / 2;
  const P = loops.map((loop) => basis.map((h) => integrate(h, loop)));
  const PJ = matMul(P, J);
  const aRows = Array.from({ length: g }, (_, i) => 2 * i);
  const bRows = Array.from({ length: g }, (_, i) => 2 * i + 1);
  const M = [...aRows.map((r) => P[r]), ...aRows.map((r) => PJ[r])];
  const coefficients: number[][] = [];
  for (let j = 0; j < g; j++) {
    const rhs = Array.from({ length: n }, (_, k) => (k === j ? 1 : 0));
    const c = solve(M, rhs);
    if (!c) return null;
    coefficients.push(c);
  }
  const periodsOf = (row: number, c: number[]): Complex => cx(dotRow(P[row], c), dotRow(PJ[row], c));
  let normalisationError = 0;
  for (let i = 0; i < g; i++)
    for (let j = 0; j < g; j++) {
      const z = periodsOf(aRows[i], coefficients[j]);
      normalisationError = Math.max(normalisationError, Math.hypot(z.re - (i === j ? 1 : 0), z.im));
    }
  const omega = bRows.map((r) => coefficients.map((c) => periodsOf(r, c)));
  let symmetryError = 0;
  let size = 0;
  for (let i = 0; i < g; i++)
    for (let j = 0; j < g; j++) {
      symmetryError = Math.max(symmetryError, Math.hypot(omega[i][j].re - omega[j][i].re, omega[i][j].im - omega[j][i].im));
      size = Math.max(size, Math.hypot(omega[i][j].re, omega[i][j].im));
    }
  const Y = omega.map((row, i) => row.map((z, j) => (z.im + omega[j][i].im) / 2));
  const imaginaryEigenvalues = eigenvalues(Y)
    .map((z) => z.re)
    .sort((a, b) => a - b);
  const all = [normalisationError, symmetryError, size, ...imaginaryEigenvalues, ...omega.flat().flatMap((z) => [z.re, z.im])];
  if (!all.every(Number.isFinite)) return null;
  return { g, omega, coefficients, normalisationError, symmetryError, size, imaginaryEigenvalues };
}

const dotRow = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

/** Solve A x = b by Gaussian elimination with partial pivoting; null if A is (nearly) singular. */
function solve(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  const scale = Math.max(1e-300, ...A.flat().map(Math.abs));
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[pivot][c])) pivot = r;
    if (!(Math.abs(M[pivot][c]) > 1e-10 * scale)) return null;
    [M[c], M[pivot]] = [M[pivot], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = M.map((row, i) => row[n] / M[i][i]);
  return x.every(Number.isFinite) ? x : null;
}

/**
 * The exact modulus of the torus of revolution with tube radius r round a circle of radius R > r:
 * τ = i·√(R² − r²)/r, for a round the tube and b round the hole. The metric (R + r cos v)² du² + r² dv²
 * is (R + r cos v)² (du² + dσ²) with dσ = r dv/(R + r cos v), and σ runs once round the tube in
 * 2πr/√(R² − r²) while u runs round the hole in 2π. Returns Im τ, or null if R ≤ r or r ≤ 0.
 */
export function torusModulus(R: number, r: number): number | null {
  if (!Number.isFinite(R) || !Number.isFinite(r) || !(r > 0) || !(R > r)) return null;
  return Math.sqrt(R * R - r * r) / r;
}

/**
 * The coefficients (in the harmonic basis) of the harmonic form with period 1 round loop k and 0 round
 * every other loop: the form dual to that loop. Null if the period matrix of the basis is singular.
 */
export function dualCoefficients(basis: readonly Float64Array[], loops: readonly Loop[], k: number): number[] | null {
  const n = basis.length;
  if (n === 0 || loops.length !== n || !(k >= 0 && k < n)) return null;
  const P = loops.map((loop) => basis.map((h) => integrate(h, loop)));
  return solve(P, Array.from({ length: n }, (_, i) => (i === k ? 1 : 0)));
}
