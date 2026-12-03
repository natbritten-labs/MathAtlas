/**
 * Linear maps of the plane and of space: the named families and their matrices, the straight-line
 * morph from the identity used for animation, and a numerical check of the two rules that make a
 * map linear, for the gallery of maps in the Linear Transformations lesson.
 *
 * Matrices are arrays of rows (as in `dense.ts`); column j is where the j-th basis vector lands.
 */
import { identity, matVec, norm, type Matrix, type Vec } from './dense';
import { seededRng } from '@/lib/crypto/random';

// ---------------------------------------------------------------------------------------------
// Named 2 × 2 matrices
// ---------------------------------------------------------------------------------------------

/** Rotation anticlockwise by θ radians: [[cos θ, −sin θ], [sin θ, cos θ]]. */
export function rotation2(theta: number): Matrix {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
    [c, -s],
    [s, c],
  ];
}

/** Scaling by sx along x and sy along y. */
export function scaling2(sx: number, sy: number): Matrix {
  return [
    [sx, 0],
    [0, sy],
  ];
}

/** Horizontal shear (x, y) ↦ (x + ky, y). */
export function shear2(k: number): Matrix {
  return [
    [1, k],
    [0, 1],
  ];
}

/** Reflection in the line through the origin at angle φ to the x-axis: [[cos 2φ, sin 2φ], [sin 2φ, −cos 2φ]]. */
export function reflection2(phi: number): Matrix {
  const c = Math.cos(2 * phi);
  const s = Math.sin(2 * phi);
  return [
    [c, s],
    [s, -c],
  ];
}

/** Orthogonal projection onto the line through the origin at angle φ: u uᵀ with u = (cos φ, sin φ). */
export function projection2(phi: number): Matrix {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return [
    [c * c, c * s],
    [c * s, s * s],
  ];
}

/** The zero map of ℝⁿ: everything goes to the origin. */
export function zeroMap(n: number): Matrix {
  return Array.from({ length: n }, () => new Array<number>(n).fill(0));
}

// ---------------------------------------------------------------------------------------------
// Named 3 × 3 matrices
// ---------------------------------------------------------------------------------------------

/** Rotation by θ about the z-axis (anticlockwise seen from above). */
export function rotationZ(theta: number): Matrix {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

/**
 * Rotation by θ about the line through the origin along `axis` (right-hand rule), by Rodrigues’
 * formula R = cos θ I + sin θ [n]ₓ + (1 − cos θ) n nᵀ. Null for the zero axis.
 */
export function rotationAxis(axis: Vec, theta: number): Matrix | null {
  const len = norm(axis);
  if (!(len > 1e-12) || !Number.isFinite(len)) return null;
  const [x, y, z] = axis.map((a) => a / len);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const t = 1 - c;
  return [
    [c + t * x * x, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, c + t * y * y, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, c + t * z * z],
  ];
}

/** Scaling by sx, sy, sz along the three axes. */
export function scaling3(sx: number, sy: number, sz: number): Matrix {
  return [
    [sx, 0, 0],
    [0, sy, 0],
    [0, 0, sz],
  ];
}

/** Shear that slides each horizontal layer sideways in proportion to its height: (x, y, z) ↦ (x + kz, y, z). */
export function shear3(k: number): Matrix {
  return [
    [1, 0, k],
    [0, 1, 0],
    [0, 0, 1],
  ];
}

/** Orthogonal projection onto the plane through the origin with normal n: I − n nᵀ / (nᵀn). Null for n = 0. */
export function projectionOntoPlane(normal: Vec): Matrix | null {
  const nn = normal.reduce((s, a) => s + a * a, 0);
  if (!(nn > 1e-24) || !Number.isFinite(nn)) return null;
  return normal.map((ni, i) => normal.map((nj, j) => (i === j ? 1 : 0) - (ni * nj) / nn));
}

/** Reflection in the plane through the origin with normal n: I − 2 n nᵀ / (nᵀn). Null for n = 0. */
export function reflectionInPlane(normal: Vec): Matrix | null {
  const nn = normal.reduce((s, a) => s + a * a, 0);
  if (!(nn > 1e-24) || !Number.isFinite(nn)) return null;
  return normal.map((ni, i) => normal.map((nj, j) => (i === j ? 1 : 0) - (2 * ni * nj) / nn));
}

/**
 * Squash space towards the plane through the origin with normal n by a fraction t: I − t n nᵀ / (nᵀn).
 * The direction n is scaled by 1 − t and the plane is left alone, so t = 0 is the identity, t = 1 the
 * projection onto the plane (flat) and t = 2 the reflection in it. Null for n = 0.
 */
export function squashTowardsPlane(normal: Vec, t: number): Matrix | null {
  const nn = normal.reduce((s, a) => s + a * a, 0);
  if (!(nn > 1e-24) || !Number.isFinite(nn) || !Number.isFinite(t)) return null;
  return normal.map((ni, i) => normal.map((nj, j) => (i === j ? 1 : 0) - (t * ni * nj) / nn));
}

// ---------------------------------------------------------------------------------------------
// Animation
// ---------------------------------------------------------------------------------------------

/**
 * The matrix a fraction t of the way from the identity to A, entry by entry: (1 − t)I + tA.
 * This is a straight line through matrices, not a path of rotations: halfway to a rotation by
 * 180° it is the zero matrix, and halfway to any rotation it shrinks lengths. t is clamped to [0, 1].
 */
export function interpolateFromIdentity(a: Matrix, t: number): Matrix {
  const s = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 1));
  const id = identity(a.length);
  return a.map((row, i) => row.map((x, j) => (1 - s) * id[i][j] + s * x));
}

/** Ease in and out (smoothstep) for a morph: 0 ↦ 0, 1 ↦ 1, flat at both ends. */
export function ease(t: number): number {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
}

// ---------------------------------------------------------------------------------------------
// Which maps are linear?
// ---------------------------------------------------------------------------------------------

/** A point of the plane as [x, y]. */
type P2 = [number, number];

export interface PlaneMap {
  id: string;
  name: string;
  /** The formula, in readable form, with the parameter written as its symbol. */
  formula: string;
  /** Whether the map is linear for every value of its parameter (the identity cases aside). */
  linear: boolean;
  param: { symbol: string; min: number; max: number; step: number; initial: number; unit?: 'deg' };
  /** The parameter value at which a non-linear map becomes the identity, if any. */
  identityAt?: number;
  apply: (p: P2, param: number) => P2;
  /** Its matrix, for the linear maps. */
  matrix?: (param: number) => Matrix;
}

const DEG = Math.PI / 180;

function fromMatrix(m: (k: number) => Matrix): (p: P2, k: number) => P2 {
  return (p, k) => {
    const a = m(k);
    return [a[0][0] * p[0] + a[0][1] * p[1], a[1][0] * p[0] + a[1][1] * p[1]];
  };
}

/** The gallery: five linear maps and three that are not. Angles are in degrees. */
export const PLANE_MAPS: readonly PlaneMap[] = [
  {
    id: 'rotation',
    name: 'Rotation',
    formula: 'turn every point by θ about the origin',
    linear: true,
    param: { symbol: 'θ', min: -180, max: 180, step: 5, initial: 40, unit: 'deg' },
    apply: fromMatrix((k) => rotation2(k * DEG)),
    matrix: (k) => rotation2(k * DEG),
  },
  {
    id: 'shear',
    name: 'Shear',
    formula: '(x, y) ↦ (x + ky, y)',
    linear: true,
    param: { symbol: 'k', min: -2, max: 2, step: 0.1, initial: 0.8 },
    apply: fromMatrix(shear2),
    matrix: shear2,
  },
  {
    id: 'scaling',
    name: 'Stretch',
    formula: '(x, y) ↦ (sx, y)',
    linear: true,
    param: { symbol: 's', min: -2, max: 3, step: 0.1, initial: 1.8 },
    apply: fromMatrix((k) => scaling2(k, 1)),
    matrix: (k) => scaling2(k, 1),
  },
  {
    id: 'reflection',
    name: 'Reflection',
    formula: 'mirror in the line at angle φ',
    linear: true,
    param: { symbol: 'φ', min: 0, max: 180, step: 5, initial: 60, unit: 'deg' },
    apply: fromMatrix((k) => reflection2(k * DEG)),
    matrix: (k) => reflection2(k * DEG),
  },
  {
    id: 'projection',
    name: 'Projection',
    formula: 'drop every point straight onto the line at angle φ',
    linear: true,
    param: { symbol: 'φ', min: 0, max: 180, step: 5, initial: 30, unit: 'deg' },
    apply: fromMatrix((k) => projection2(k * DEG)),
    matrix: (k) => projection2(k * DEG),
  },
  {
    id: 'translation',
    name: 'Translation',
    formula: '(x, y) ↦ (x + a, y + a/2)',
    linear: false,
    identityAt: 0,
    param: { symbol: 'a', min: -2, max: 2, step: 0.1, initial: 1 },
    apply: (p, a) => [p[0] + a, p[1] + a / 2],
  },
  {
    id: 'swirl',
    name: 'Swirl',
    formula: 'turn each point by k × (its distance)² degrees',
    linear: false,
    identityAt: 0,
    param: { symbol: 'k', min: -20, max: 20, step: 1, initial: 8 },
    apply: (p, k) => {
      const angle = k * DEG * (p[0] * p[0] + p[1] * p[1]);
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return [c * p[0] - s * p[1], s * p[0] + c * p[1]];
    },
  },
  {
    id: 'bend',
    name: 'Bend',
    formula: '(x, y) ↦ (x, y + kx²)',
    linear: false,
    identityAt: 0,
    param: { symbol: 'k', min: -0.6, max: 0.6, step: 0.05, initial: 0.3 },
    apply: (p, k) => [p[0], p[1] + k * p[0] * p[0]],
  },
];

export interface LinearityCheck {
  /** T(u + v) and T(u) + T(v). */
  sumImage: P2;
  sumOfImages: P2;
  /** |T(u + v) − (T(u) + T(v))|. */
  additiveGap: number;
  /** T(cu) and cT(u). */
  scaledImage: P2;
  imageScaled: P2;
  /** |T(cu) − cT(u)|. */
  homogeneousGap: number;
  /** T(0) and how far it is from the origin. */
  originImage: P2;
  originShift: number;
  additive: boolean;
  homogeneous: boolean;
  fixesOrigin: boolean;
}

/**
 * Test the two rules on given vectors: T(u + v) = T(u) + T(v) and T(cu) = cT(u), and whether T(0) = 0.
 * Gaps below `tol` (relative to the size of the vectors involved) count as zero, so rounding in a
 * linear map does not make it fail.
 */
export function checkLinearity(t: (p: P2) => P2, u: P2, v: P2, c = 2, tol = 1e-9): LinearityCheck {
  const tu = t(u);
  const tv = t(v);
  const sumImage = t([u[0] + v[0], u[1] + v[1]]);
  const sumOfImages: P2 = [tu[0] + tv[0], tu[1] + tv[1]];
  const scaledImage = t([c * u[0], c * u[1]]);
  const imageScaled: P2 = [c * tu[0], c * tu[1]];
  const originImage = t([0, 0]);
  const additiveGap = Math.hypot(sumImage[0] - sumOfImages[0], sumImage[1] - sumOfImages[1]);
  const homogeneousGap = Math.hypot(scaledImage[0] - imageScaled[0], scaledImage[1] - imageScaled[1]);
  const originShift = Math.hypot(originImage[0], originImage[1]);
  const size = 1 + Math.hypot(...sumImage) + Math.hypot(...sumOfImages) + Math.hypot(...scaledImage) + Math.hypot(...imageScaled);
  return {
    sumImage,
    sumOfImages,
    additiveGap,
    scaledImage,
    imageScaled,
    homogeneousGap,
    originImage,
    originShift,
    additive: additiveGap <= tol * size,
    homogeneous: homogeneousGap <= tol * size,
    fixesOrigin: originShift <= tol,
  };
}

/**
 * Whether a map passes both rules on a fixed set of 40 seeded random pairs of vectors (and c = 2,
 * −1 and 0.5). A map that passes is linear as far as these samples can tell; one failure is proof
 * that it is not.
 */
export function passesOnSamples(t: (p: P2) => P2): boolean {
  const rng = seededRng(2026);
  const r = () => (rng() - 0.5) * 6;
  for (let i = 0; i < 40; i++) {
    const u: P2 = [r(), r()];
    const v: P2 = [r(), r()];
    for (const c of [2, -1, 0.5]) {
      const check = checkLinearity(t, u, v, c);
      if (!check.additive || !check.homogeneous) return false;
    }
  }
  return true;
}

/** The images of e₁ and e₂ as the columns of a 2 × 2 matrix: the matrix of T if T is linear. */
export function matrixFromImages(t: (p: P2) => P2): Matrix {
  const a = t([1, 0]);
  const b = t([0, 1]);
  return [
    [a[0], b[0]],
    [a[1], b[1]],
  ];
}

/** A x computed as a combination of columns: x₁ (column 1) + x₂ (column 2) + …, returning each term too. */
export function combineColumns(a: Matrix, x: Vec): { terms: Vec[]; result: Vec } | null {
  const n = a[0]?.length ?? 0;
  if (x.length !== n || a.length === 0) return null;
  const terms = x.map((xj, j) => a.map((row) => xj * row[j]));
  const result = matVec(a, x);
  return result ? { terms, result } : null;
}
