/**
 * Orthogonality: angles, projections, orthonormal bases, orthogonal matrices, and an experiment on
 * how three ways of computing an orthonormal basis lose orthogonality on ill-conditioned matrices.
 *
 *  - The angle between two vectors (acos clamped to [−1, 1]) and whether it is acute, right or obtuse.
 *  - Projection onto a line, (u·v / u·u) u, and onto the span of several vectors, computed two ways:
 *    with the projection matrix P = A(AᵀA)⁻¹Aᵀ, and as a sum of dot products with an orthonormal basis.
 *  - Gram–Schmidt as a sequence of stages (shadow, remainder, normalise), for step-by-step display.
 *  - Orthogonal matrices: ‖QᵀQ − I‖, rotation or turned over, the axis and angle of a 3D rotation.
 *  - Classical Gram–Schmidt (no reorthogonalisation), modified Gram–Schmidt and Householder QR on
 *    Hilbert and Läuchli matrices, measuring ‖QᵀQ − I‖.
 */

import { det, dot, fromColumns, frobenius, identity, inverse, matMul, matSub, matVec, norm, transpose, vAdd, vScale, vSub, type Matrix, type Vec } from './dense';
import { gramSchmidt, numericalRank, qr } from './decompositions';
import { hilbert, hilbertCondition } from './systems';

/** Lengths at or below this count as zero (inputs are typed or dragged to one or two decimals). */
const TINY = 1e-12;

// ---------------------------------------------------------------------------------------------
// Angles and projection onto a line

/** The angle between u and v in radians, in [0, π], or null when either is the zero vector. */
export function angleBetween(u: Vec, v: Vec): number | null {
  const nu = norm(u);
  const nv = norm(v);
  if (nu <= TINY || nv <= TINY) return null;
  // Rounding can give a cosine of 1.0000000002 for parallel vectors; acos of that is NaN.
  const c = Math.min(1, Math.max(-1, dot(u, v) / (nu * nv)));
  return Math.acos(c);
}

export type AngleKind = 'acute' | 'right' | 'obtuse' | 'undefined';

/** The sign of u·v as a kind of angle; "right" when |u·v| ≤ 10⁻⁹ |u||v|. */
export function angleKind(u: Vec, v: Vec): AngleKind {
  const scale = norm(u) * norm(v);
  if (scale <= TINY * TINY) return 'undefined';
  const d = dot(u, v);
  if (Math.abs(d) <= 1e-9 * scale) return 'right';
  return d > 0 ? 'acute' : 'obtuse';
}

export interface LineProjection {
  /** c = u·v / u·u: the projection is c u. */
  coefficient: number;
  /** The signed length of the shadow, u·v / |u|. */
  scalar: number;
  /** The closest point to v on the line through u. */
  projection: Vec;
  /** v minus its projection: perpendicular to u. */
  error: Vec;
}

/** Project v onto the line through the origin along u, or null when u is the zero vector. */
export function projectOntoLine(v: Vec, u: Vec): LineProjection | null {
  const uu = dot(u, u);
  if (Math.sqrt(uu) <= TINY) return null;
  const coefficient = dot(u, v) / uu;
  const projection = vScale(u, coefficient);
  return { coefficient, scalar: dot(u, v) / Math.sqrt(uu), projection, error: vSub(v, projection) };
}

// ---------------------------------------------------------------------------------------------
// Projection onto a subspace, two ways

/**
 * The projection matrix P = A(AᵀA)⁻¹Aᵀ onto the span of the columns of A = [vectors], or null when the
 * vectors are dependent or nearly so (then AᵀA has no inverse, or no trustworthy one, though the span
 * still has a projection).
 */
export function projectionMatrix(vectors: readonly Vec[]): Matrix | null {
  if (vectors.length === 0) return null;
  const a = fromColumns(vectors);
  // Refuse nearly dependent columns too: AᵀA squares the condition number, so beyond κ(A) ≈ 10⁷ the
  // inverse would carry only a few correct digits.
  if (numericalRank(a, 1e-7) < vectors.length) return null;
  const at = transpose(a);
  const gram = matMul(at, a);
  const inv = gram && inverse(gram, 1e-13);
  if (!inv) return null;
  return matMul(matMul(a, inv) as Matrix, at);
}

export interface SpanProjection {
  /** An orthonormal basis of the span (dependent vectors are skipped). */
  basis: Vec[];
  /** The coordinates qₖ·v of the projection in that basis. */
  coefficients: number[];
  projection: Vec;
  error: Vec;
}

/** Project v onto the span of `vectors` through an orthonormal basis: p = Σ (qₖ·v) qₖ. */
export function projectOntoSpan(v: Vec, vectors: readonly Vec[]): SpanProjection {
  const { basis } = gramSchmidt(vectors);
  const coefficients = basis.map((q) => dot(q, v));
  const projection = basis.reduce((acc, q, k) => vAdd(acc, vScale(q, coefficients[k])), v.map(() => 0));
  return { basis, coefficients, projection, error: vSub(v, projection) };
}

/** Project v with the projection matrix, or null when the vectors are dependent. */
export function projectWithMatrix(v: Vec, vectors: readonly Vec[]): { P: Matrix; projection: Vec; error: Vec } | null {
  const P = projectionMatrix(vectors);
  if (!P) return null;
  const projection = matVec(P, v) as Vec;
  return { P, projection, error: vSub(v, projection) };
}

// ---------------------------------------------------------------------------------------------
// Gram–Schmidt, stage by stage

export type GramSchmidtStage =
  /** The shadow of aⱼ on qₖ: coefficient qₖ·aⱼ and the vector (qₖ·aⱼ) qₖ. */
  | { kind: 'shadow'; input: number; onto: number; coefficient: number; vector: Vec }
  /** aⱼ minus all its shadows. */
  | { kind: 'remainder'; input: number; remainder: Vec; length: number }
  /** The remainder scaled to length 1: the new qₖ (k counts only the vectors kept). */
  | { kind: 'normalise'; input: number; q: number; unit: Vec; length: number }
  /** The remainder is zero: aⱼ was already in the span of the earlier q's. */
  | { kind: 'dependent'; input: number; length: number }
  /** The finished orthonormal set. */
  | { kind: 'done'; basis: Vec[] };

/**
 * The stages of Gram–Schmidt on `vectors`, in the order a person would do them: for each aⱼ, its
 * shadow on each q found so far, then the remainder, then either its normalisation or the verdict
 * that it adds nothing new. Numbers come from `gramSchmidt` in ./decompositions.
 */
export function gramSchmidtStages(vectors: readonly Vec[]): GramSchmidtStage[] {
  const { basis, steps } = gramSchmidt(vectors);
  const kept: number[] = [];
  const stages: GramSchmidtStage[] = [];
  for (const step of steps) {
    step.projections.forEach((p, k) => stages.push({ kind: 'shadow', input: step.index, onto: k, coefficient: p.coefficient, vector: p.vector }));
    const length = norm(step.remainder);
    if (step.projections.length > 0) stages.push({ kind: 'remainder', input: step.index, remainder: step.remainder, length });
    if (step.unit) {
      stages.push({ kind: 'normalise', input: step.index, q: kept.length, unit: step.unit, length });
      kept.push(step.index);
    } else {
      stages.push({ kind: 'dependent', input: step.index, length: 0 });
    }
  }
  stages.push({ kind: 'done', basis });
  return stages;
}

// ---------------------------------------------------------------------------------------------
// Orthogonal matrices

/** ‖QᵀQ − I‖ (Frobenius) for the columns of Q: 0 exactly when the columns are orthonormal. */
export function orthogonalityLoss(q: Matrix): number {
  const n = q[0]?.length ?? 0;
  if (n === 0) return 0;
  return frobenius(matSub(matMul(transpose(q), q) as Matrix, identity(n)));
}

export interface OrthogonalVerdict {
  loss: number;
  det: number;
  /** "rotation" (det +1), "turned over" (det −1: includes a reflection), or not orthogonal at all. */
  kind: 'rotation' | 'turned over' | 'not orthogonal';
}

/** Is the square matrix Q orthogonal (to within tol), and does it keep or reverse orientation? */
export function orthogonalVerdict(q: Matrix, tol = 1e-8): OrthogonalVerdict {
  const loss = orthogonalityLoss(q);
  const d = det(q);
  if (loss > tol) return { loss, det: d, kind: 'not orthogonal' };
  return { loss, det: d, kind: d > 0 ? 'rotation' : 'turned over' };
}

/** The rotation by `angle` (radians, right-hand rule) about the unit vector `axis` (Rodrigues). */
export function rotationAbout(axis: Vec, angle: number): Matrix {
  const [x, y, z] = axis;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    [c + x * x * t, x * y * t - z * s, x * z * t + y * s],
    [y * x * t + z * s, c + y * y * t, y * z * t - x * s],
    [z * x * t - y * s, z * y * t + x * s, c + z * z * t],
  ];
}

/**
 * The axis (unit vector) and angle in [0, π] of a 3 × 3 rotation, or null if Q is not a rotation.
 * For the identity the angle is 0 and the axis is reported as e₃.
 */
export function rotationAxisAngle(q: Matrix): { axis: Vec; angle: number } | null {
  if (q.length !== 3 || q[0].length !== 3 || orthogonalVerdict(q, 1e-7).kind !== 'rotation') return null;
  // The unit quaternion (w, x, y, z) of Q, by Shepperd's method: divide by the largest of the four
  // candidates, so the result stays accurate near a half turn, where the usual formula fails.
  const [m00, m11, m22] = [q[0][0], q[1][1], q[2][2]];
  const tr = m00 + m11 + m22;
  let w: number;
  let x: number;
  let y: number;
  let z: number;
  if (tr >= m00 && tr >= m11 && tr >= m22) {
    const s = 2 * Math.sqrt(Math.max(1e-300, 1 + tr));
    w = s / 4;
    x = (q[2][1] - q[1][2]) / s;
    y = (q[0][2] - q[2][0]) / s;
    z = (q[1][0] - q[0][1]) / s;
  } else if (m00 >= m11 && m00 >= m22) {
    const s = 2 * Math.sqrt(Math.max(1e-300, 1 + m00 - m11 - m22));
    w = (q[2][1] - q[1][2]) / s;
    x = s / 4;
    y = (q[0][1] + q[1][0]) / s;
    z = (q[0][2] + q[2][0]) / s;
  } else if (m11 >= m22) {
    const s = 2 * Math.sqrt(Math.max(1e-300, 1 + m11 - m00 - m22));
    w = (q[0][2] - q[2][0]) / s;
    x = (q[0][1] + q[1][0]) / s;
    y = s / 4;
    z = (q[1][2] + q[2][1]) / s;
  } else {
    const s = 2 * Math.sqrt(Math.max(1e-300, 1 + m22 - m00 - m11));
    w = (q[1][0] - q[0][1]) / s;
    x = (q[0][2] + q[2][0]) / s;
    y = (q[1][2] + q[2][1]) / s;
    z = s / 4;
  }
  if (w < 0) [w, x, y, z] = [-w, -x, -y, -z];
  const sinHalf = Math.hypot(x, y, z);
  if (sinHalf < 1e-12) return { axis: [0, 0, 1], angle: 0 };
  return { axis: [x / sinHalf, y / sinHalf, z / sinHalf], angle: 2 * Math.atan2(sinHalf, w) };
}

export interface QRPicture {
  Q: Matrix;
  R: Matrix;
  /** Rᵢⱼ recomputed as qᵢ·aⱼ (equal to R: this is what Gram–Schmidt computes). */
  dots: Matrix;
  /** ‖A − QR‖ (Frobenius). */
  residual: number;
  /** Q = Rot · F, where F = diag(1, 1, −1) when Q turns space over and I otherwise. */
  rotation: Matrix;
  turnedOver: boolean;
}

/**
 * Householder QR of a 3 × n matrix (n = 2 or 3) arranged for a picture: when n < 3 the last column of Q
 * is free (R's last row is zero), so it is chosen to make Q a rotation. Q is then written as a
 * rotation times (possibly) the reflection z ↦ −z.
 */
export function qrPicture(a: Matrix): QRPicture {
  const { Q, R } = qr(a);
  const n = a[0].length;
  if (n < 3 && det(Q) < 0) for (let i = 0; i < 3; i++) Q[i][2] = -Q[i][2];
  const turnedOver = det(Q) < 0;
  const F = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, turnedOver ? -1 : 1],
  ];
  const rotation = matMul(Q, F) as Matrix; // F is its own inverse, so Q = (QF)F.
  const dots = matMul(transpose(Q), a) as Matrix;
  const residual = frobenius(matSub(a, matMul(Q, R) as Matrix));
  return { Q, R, dots, residual, rotation, turnedOver };
}

// ---------------------------------------------------------------------------------------------
// Three ways to orthonormalise, and how much orthogonality each loses

/**
 * Classical Gram–Schmidt with no reorthogonalisation, as in textbooks: rᵢⱼ = qᵢ·aⱼ uses the original
 * column aⱼ. Returns Q (m × n) and R (n × n). A column that cancels to exactly zero is left zero.
 */
export function classicalGramSchmidt(a: Matrix): { Q: Matrix; R: Matrix } {
  const m = a.length;
  const n = a[0].length;
  const cols = Array.from({ length: n }, (_, j) => a.map((r) => r[j]));
  const qs: Vec[] = [];
  const R = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    let v = cols[j].slice();
    for (let i = 0; i < j; i++) {
      R[i][j] = dot(qs[i], cols[j]);
      v = vSub(v, vScale(qs[i], R[i][j]));
    }
    R[j][j] = norm(v);
    qs.push(R[j][j] > 0 ? vScale(v, 1 / R[j][j]) : new Array<number>(m).fill(0));
  }
  return { Q: fromColumns(qs), R };
}

/** Modified Gram–Schmidt: each shadow is taken from what is left so far, rᵢⱼ = qᵢ·v. */
export function modifiedGramSchmidt(a: Matrix): { Q: Matrix; R: Matrix } {
  const m = a.length;
  const n = a[0].length;
  const qs: Vec[] = [];
  const R = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    let v = a.map((r) => r[j]);
    for (let i = 0; i < j; i++) {
      R[i][j] = dot(qs[i], v);
      v = vSub(v, vScale(qs[i], R[i][j]));
    }
    R[j][j] = norm(v);
    qs.push(R[j][j] > 0 ? vScale(v, 1 / R[j][j]) : new Array<number>(m).fill(0));
  }
  return { Q: fromColumns(qs), R };
}

/** The Läuchli matrix: a row of three 1s above ε times the 3 × 3 identity (4 × 3). */
export function lauchli(eps: number): Matrix {
  return [
    [1, 1, 1],
    [eps, 0, 0],
    [0, eps, 0],
    [0, 0, eps],
  ];
}

/** Its 2-norm condition number: AᵀA = 11ᵀ + ε²I has eigenvalues 3 + ε², ε², ε². */
export function lauchliCondition(eps: number): number {
  return Math.sqrt(3 + eps * eps) / Math.abs(eps);
}

export interface LossRow {
  /** Hilbert size n, or the exponent k in ε = 10⁻ᵏ. */
  x: number;
  condition: number;
  classical: number;
  modified: number;
  householder: number;
}

/** ‖QᵀQ − I‖ for the n columns produced by each method on the matrix A (m × n). */
export function lossOf(a: Matrix): Omit<LossRow, 'x' | 'condition'> {
  const n = a[0].length;
  const h = qr(a).Q.map((r) => r.slice(0, n));
  return {
    classical: orthogonalityLoss(classicalGramSchmidt(a).Q),
    modified: orthogonalityLoss(modifiedGramSchmidt(a).Q),
    householder: orthogonalityLoss(h),
  };
}

/** The experiment on Hilbert matrices of sizes 2 … nMax. */
export function hilbertExperiment(nMax = 12): LossRow[] {
  const rows: LossRow[] = [];
  for (let n = 2; n <= nMax; n++) rows.push({ x: n, condition: hilbertCondition(n), ...lossOf(hilbert(n)) });
  return rows;
}

/** The experiment on Läuchli matrices with ε = 10⁻ᵏ for the given exponents k. */
export function lauchliExperiment(exponents: readonly number[]): LossRow[] {
  return exponents.map((k) => {
    const eps = 10 ** -k;
    return { x: k, condition: lauchliCondition(eps), ...lossOf(lauchli(eps)) };
  });
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (e: number) => (e < 0 ? '⁻' : '') + String(Math.abs(e)).replace(/\d/g, (d) => SUPERSCRIPTS[Number(d)]);

/**
 * A positive quantity for display in scientific notation with two significant figures, "1.4 × 10⁻⁷";
 * plain decimals between 0.01 and 1000; "0" for zero and "—" for anything not finite.
 */
export function formatSci(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const sign = x < 0 ? '−' : '';
  const a = Math.abs(x);
  let e = Math.floor(Math.log10(a));
  let m = Math.round((a / 10 ** e) * 10) / 10;
  if (m >= 10) {
    m = 1;
    e += 1;
  }
  if (e >= -2 && e <= 2) return sign + String(Number(a.toPrecision(2)));
  return `${sign}${m.toFixed(1)} × 10${superscript(e)}`;
}

/**
 * Of all pairs of columns of Q, the angle (in degrees) furthest from 90°, with the pair: how badly
 * "perpendicular" columns can fail to be. Zero columns are skipped; null with fewer than two left.
 */
export function worstAngle(q: Matrix): { degrees: number; i: number; j: number } | null {
  const n = q[0]?.length ?? 0;
  const cols = Array.from({ length: n }, (_, j) => q.map((r) => r[j]));
  let best: { degrees: number; i: number; j: number } | null = null;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const t = angleBetween(cols[i], cols[j]);
      if (t === null) continue;
      const degrees = (t * 180) / Math.PI;
      if (!best || Math.abs(degrees - 90) > Math.abs(best.degrees - 90)) best = { degrees, i, j };
    }
  return best;
}
