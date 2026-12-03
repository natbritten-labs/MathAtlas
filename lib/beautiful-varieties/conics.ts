/**
 * Conics, Tangency, and Enumerative Geometry
 *
 * A conic is a degree-2 curve a x² + b xy + c y² + d x + e y + f = 0, so the
 * space of conics is the projective space P⁵ of coefficient vectors up to
 * scale. Everything here is done with the symmetric matrix form
 *
 *        [ a    b/2  d/2 ]
 *    M = [ b/2  c    e/2 ]      point p on the conic  <=>  pᵀ M p = 0
 *        [ d/2  e/2  f   ]
 *
 * which makes tangency and duality clean: the dual conic (the set of lines
 * tangent to it) is given by the adjugate of M.
 */

export interface Point2 {
  x: number;
  y: number;
}

/** Coefficient vector [a, b, c, d, e, f] of a x² + b xy + c y² + d x + e y + f. */
export type ConicCoeffs = [number, number, number, number, number, number];

/** A line ux + vy + w = 0, stored as homogeneous coordinates [u, v, w]. */
export type Line = [number, number, number];

type Mat3 = number[][];

function conicMatrix(k: ConicCoeffs): Mat3 {
  const [a, b, c, d, e, f] = k;
  return [
    [a, b / 2, d / 2],
    [b / 2, c, e / 2],
    [d / 2, e / 2, f],
  ];
}

function matrixToConic(M: Mat3): ConicCoeffs {
  return [M[0][0], 2 * M[0][1], M[1][1], 2 * M[0][2], 2 * M[1][2], M[2][2]];
}

function evalConic(k: ConicCoeffs, x: number, y: number): number {
  const [a, b, c, d, e, f] = k;
  return a * x * x + b * x * y + c * y * y + d * x + e * y + f;
}

/** Adjugate (classical adjoint). For a conic matrix this is the dual conic. */
function adjugate(M: Mat3): Mat3 {
  const c = (i: number, j: number): number => {
    const rows = [0, 1, 2].filter((r) => r !== i);
    const cols = [0, 1, 2].filter((cc) => cc !== j);
    const m =
      M[rows[0]][cols[0]] * M[rows[1]][cols[1]] - M[rows[0]][cols[1]] * M[rows[1]][cols[0]];
    return ((i + j) % 2 === 0 ? 1 : -1) * m;
  };
  // adj(M)_{ij} = cofactor_{ji}
  return [
    [c(0, 0), c(1, 0), c(2, 0)],
    [c(0, 1), c(1, 1), c(2, 1)],
    [c(0, 2), c(1, 2), c(2, 2)],
  ];
}

/** The dual conic: the locus of lines [u,v,w] tangent to the given conic. */
function dualConic(k: ConicCoeffs): ConicCoeffs {
  return matrixToConic(adjugate(conicMatrix(k)));
}

/**
 * A line ux + vy + w = 0 is tangent to the conic exactly when the line,
 * as a point of the dual plane, lies on the dual conic. This returns that
 * quantity — zero means tangent.
 */
function tangencyValue(k: ConicCoeffs, line: Line): number {
  const A = adjugate(conicMatrix(k));
  const [u, v, w] = line;
  const p = [u, v, w];
  let s = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += A[i][j] * p[i] * p[j];
  return s;
}

// ---------------------------------------------------------------------------
// Linear algebra: fitting conics through points
// ---------------------------------------------------------------------------

/**
 * Null space of an m×6 matrix, via Gram–Schmidt on the row space.
 * Returns `count` orthonormal vectors spanning (an approximation to) the
 * orthogonal complement of the rows.
 */
function nullSpace(rows: number[][], count: number): number[][] {
  const n = 6;
  const basis: number[][] = [];

  const dot = (p: number[], q: number[]) => p.reduce((s, v, i) => s + v * q[i], 0);
  const norm = (p: number[]) => Math.sqrt(dot(p, p));

  // Orthonormalise the row space
  const rowBasis: number[][] = [];
  for (const r of rows) {
    let v = [...r];
    for (const b of rowBasis) {
      const d = dot(v, b);
      v = v.map((c, i) => c - d * b[i]);
    }
    const nv = norm(v);
    if (nv > 1e-9) rowBasis.push(v.map((c) => c / nv));
  }

  // Project standard basis vectors off the row space
  for (let k = 0; k < n && basis.length < count; k++) {
    let v: number[] = Array.from({ length: n }, (_, i) => (i === k ? 1 : 0));
    for (const b of [...rowBasis, ...basis]) {
      const d = dot(v, b);
      v = v.map((c, i) => c - d * b[i]);
    }
    const nv = norm(v);
    if (nv > 1e-7) basis.push(v.map((c) => c / nv));
  }

  return basis;
}

/** The unique conic through 5 points (generically). */
function conicThrough5(points: Point2[]): ConicCoeffs | null {
  if (points.length < 5) return null;
  const rows = points
    .slice(0, 5)
    .map(({ x, y }) => [x * x, x * y, y * y, x, y, 1]);
  const ns = nullSpace(rows, 1);
  if (ns.length === 0) return null;
  return ns[0] as ConicCoeffs;
}

/** A basis for the pencil (2-dimensional family) of conics through 4 points. */
function pencilThrough4(points: Point2[]): [ConicCoeffs, ConicCoeffs] | null {
  if (points.length < 4) return null;
  const rows = points.slice(0, 4).map(({ x, y }) => [x * x, x * y, y * y, x, y, 1]);
  const ns = nullSpace(rows, 2);
  if (ns.length < 2) return null;
  return [ns[0] as ConicCoeffs, ns[1] as ConicCoeffs];
}

function combine(
  k1: ConicCoeffs,
  k2: ConicCoeffs,
  s: number,
  t: number
): ConicCoeffs {
  return k1.map((v, i) => s * v + t * k2[i]) as ConicCoeffs;
}

// ---------------------------------------------------------------------------
// Solving tangency conditions
// ---------------------------------------------------------------------------

/**
 * Conics in the pencil s·k1 + t·k2 that are tangent to `line`.
 *
 * tangencyValue is a quadratic form in (s, t) because the adjugate is
 * quadratic in the matrix entries, so this is a quadratic equation —
 * at most 2 solutions. This is the 4-points-and-1-line case: 2 conics.
 */
function pencilTangentToLine(
  k1: ConicCoeffs,
  k2: ConicCoeffs,
  line: Line
): ConicCoeffs[] {
  // Sample the quadratic q(s,t) = tangencyValue(s·k1 + t·k2) at three ratios
  const q = (s: number, t: number) => tangencyValue(combine(k1, k2, s, t), line);
  // q(s,1) = A s² + B s + C
  const C = q(0, 1);
  const qp = q(1, 1);
  const qm = q(-1, 1);
  const A = (qp + qm) / 2 - C;
  const B = (qp - qm) / 2;

  const out: ConicCoeffs[] = [];
  if (Math.abs(A) < 1e-12) {
    if (Math.abs(B) > 1e-12) out.push(combine(k1, k2, -C / B, 1));
  } else {
    const disc = B * B - 4 * A * C;
    if (disc >= 0) {
      const r = Math.sqrt(disc);
      out.push(combine(k1, k2, (-B + r) / (2 * A), 1));
      out.push(combine(k1, k2, (-B - r) / (2 * A), 1));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Duality: "tangent to a line" <-> "passes through a point"
// ---------------------------------------------------------------------------

/** A line through two points, in homogeneous coordinates. */
export function lineThrough(p: Point2, q: Point2): Line {
  // cross product of (p.x, p.y, 1) and (q.x, q.y, 1)
  return [p.y - q.y, q.x - p.x, p.x * q.y - q.x * p.y];
}

/** Two points on a line, for drawing it across a viewport of the given extent. */
export function linePoints(line: Line, extent: number): [Point2, Point2] {
  const [u, v, w] = line;
  if (Math.abs(v) > Math.abs(u)) {
    return [
      { x: -extent, y: -(w + u * -extent) / v },
      { x: extent, y: -(w + u * extent) / v },
    ];
  }
  return [
    { x: -(w + v * -extent) / u, y: -extent },
    { x: -(w + v * extent) / u, y: extent },
  ];
}

// ---------------------------------------------------------------------------
// The characteristic numbers of conics
// ---------------------------------------------------------------------------

interface CharacteristicCase {
  /** Number of point conditions */
  points: number;
  /** Number of line (tangency) conditions */
  lines: number;
  /** The classical count */
  count: number;
  /** How this demo computes it */
  method: 'linear' | 'quadratic' | 'dual-quadratic' | 'dual-linear' | 'numeric';
  note: string;
}

/**
 * The characteristic numbers of plane conics: how many conics pass through p
 * given points and are tangent to l given lines, for p + l = 5. The sequence
 * reads 1, 2, 4, 4, 2, 1 — palindromic, because projective duality swaps
 * points with lines and carries conics to conics.
 */
export const CHARACTERISTIC_NUMBERS: CharacteristicCase[] = [
  {
    points: 5,
    lines: 0,
    count: 1,
    method: 'linear',
    note: 'Five points impose five linear conditions on the six coefficients, leaving a unique conic.',
  },
  {
    points: 4,
    lines: 1,
    count: 2,
    method: 'quadratic',
    note: 'Four points leave a pencil of conics; tangency to a line is one quadratic condition on the pencil, giving 2 solutions.',
  },
  {
    points: 3,
    lines: 2,
    count: 4,
    method: 'numeric',
    note: 'Three points leave a 2-parameter family; two tangency conditions cut it down to 4 conics.',
  },
  {
    points: 2,
    lines: 3,
    count: 4,
    method: 'numeric',
    note: 'The mirror image of the previous case under duality — again 4.',
  },
  {
    points: 1,
    lines: 4,
    count: 2,
    method: 'dual-quadratic',
    note: 'Dual to 4 points and 1 line: work in the dual plane, solve, and dualise back. 2 solutions.',
  },
  {
    points: 0,
    lines: 5,
    count: 1,
    method: 'dual-linear',
    note: 'Dual to five points: a unique conic tangent to five general lines.',
  },
];

/** Steiner's 1848 answer, and the true one. */
export const STEINER_WRONG = 7776; // 6^5
export const TRUE_COUNT = 3264;

// ---------------------------------------------------------------------------
// The appetizer: lines in 3-space
// ---------------------------------------------------------------------------

export type Vec3 = [number, number, number];

export interface Line3 {
  /** A point on the line */
  p: Vec3;
  /** Direction vector */
  d: Vec3;
}

const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale3 = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const dot3 = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len3 = (a: Vec3): number => Math.sqrt(dot3(a, a));

/** Distance between two lines (0 when they meet or are parallel and equal). */
function lineLineDistance(a: Line3, b: Line3): number {
  const n = cross3(a.d, b.d);
  const nl = len3(n);
  if (nl < 1e-12) {
    // parallel: distance from b.p to line a
    const w = sub3(b.p, a.p);
    const proj = scale3(a.d, dot3(w, a.d) / dot3(a.d, a.d));
    return len3(sub3(w, proj));
  }
  return Math.abs(dot3(sub3(b.p, a.p), n)) / nl;
}

/**
 * The lines meeting four given lines in 3-space — generically exactly two.
 *
 * Three pairwise skew lines lie on a unique quadric surface, and the
 * transversals to all three form its opposite ruling. The fourth line cuts
 * that quadric in two points, and through each passes one ruling line: hence
 * two. This is the smallest interesting problem in Schubert calculus.
 *
 * Method: sweep a point P along the first line; the unique line through P
 * meeting lines 2 and 3 is the intersection of the plane through P and line 2
 * with the plane through P and line 3. Requiring that line to also meet line 4
 * is one scalar equation, solved here by scanning for sign changes and
 * bisecting. Candidates are then validated against all four lines.
 */
export function transversalsToFourLines(lines: Line3[], tol = 1e-6): Line3[] {
  if (lines.length < 4) return [];
  const [L0, L1, L2, L3] = lines;

  const pointAt = (t: number): Vec3 => add3(L0.p, scale3(L0.d, t));

  /** The transversal through P(t) meeting L1 and L2, or null if degenerate. */
  const transversalAt = (t: number): Line3 | null => {
    const P = pointAt(t);
    const n1 = cross3(sub3(L1.p, P), L1.d);
    const n2 = cross3(sub3(L2.p, P), L2.d);
    const dir = cross3(n1, n2);
    if (len3(dir) < 1e-9) return null;
    return { p: P, d: dir };
  };

  /** Coplanarity of that transversal with L3: zero exactly when they meet. */
  const g = (t: number): number => {
    const T = transversalAt(t);
    if (!T) return NaN;
    const n = cross3(T.d, L3.d);
    const nl = len3(n);
    if (nl < 1e-12) return NaN;
    return dot3(sub3(L3.p, T.p), n) / nl;
  };

  // Sweep the projective parameter t = tan(theta) so the whole line is covered
  const roots: number[] = [];
  const STEPS = 2000;
  let prevTheta = -Math.PI / 2 + 1e-4;
  let prevVal = g(Math.tan(prevTheta));

  for (let i = 1; i <= STEPS; i++) {
    const theta = -Math.PI / 2 + 1e-4 + ((Math.PI - 2e-4) * i) / STEPS;
    const t = Math.tan(theta);
    const val = g(t);
    if (Number.isFinite(val) && Number.isFinite(prevVal) && prevVal * val < 0) {
      // bisect in theta
      let lo = prevTheta;
      let hi = theta;
      let loVal = prevVal;
      for (let k = 0; k < 80; k++) {
        const mid = (lo + hi) / 2;
        const mv = g(Math.tan(mid));
        if (!Number.isFinite(mv)) break;
        if (loVal * mv < 0) {
          hi = mid;
        } else {
          lo = mid;
          loVal = mv;
        }
      }
      roots.push(Math.tan((lo + hi) / 2));
    }
    if (Number.isFinite(val)) {
      prevVal = val;
      prevTheta = theta;
    }
  }

  // Build, validate, and de-duplicate
  const out: Line3[] = [];
  for (const t of roots) {
    const T = transversalAt(t);
    if (!T) continue;
    const scale = Math.max(1, len3(T.d));
    const ok = lines.every((L) => lineLineDistance(T, L) < tol * scale * 1e3);
    if (!ok) continue;
    const dn = scale3(T.d, 1 / len3(T.d));
    const dup = out.some(
      (S) =>
        lineLineDistance(S, T) < 1e-6 &&
        Math.abs(Math.abs(dot3(scale3(S.d, 1 / len3(S.d)), dn)) - 1) < 1e-6
    );
    if (!dup) out.push({ p: T.p, d: dn });
  }
  return out;
}

/** Preset configurations of four lines, each with two real transversals. */
export const FOUR_LINE_PRESETS: { name: string; lines: Line3[] }[] = [
  {
    name: 'Configuration A',
    lines: [
      { p: [-1.4, -1.2, -1.1], d: [1, 0.15, 0.25] },
      { p: [1.3, -0.9, 1.2], d: [0.1, 1, -0.3] },
      { p: [-0.6, 1.35, -0.8], d: [0.35, -0.2, 1] },
      { p: [0.9, 0.7, -1.3], d: [-0.7, 0.55, 0.8] },
    ],
  },
  {
    name: 'Configuration B',
    lines: [
      { p: [-1.5, 0, 0], d: [0.2, 1, 0.4] },
      { p: [1.5, 0, 0], d: [0.15, 1, -0.5] },
      { p: [0, -1.5, 0.6], d: [1, 0.25, 0.3] },
      { p: [0, 1.4, -0.7], d: [1, -0.3, 0.45] },
    ],
  },
  {
    name: 'Configuration C',
    lines: [
      { p: [-1.2, -1.4, 0.9], d: [0.9, 0.4, -0.2] },
      { p: [1.1, -1.0, -1.2], d: [-0.3, 1, 0.5] },
      { p: [0.4, 1.3, 1.1], d: [0.6, -0.35, -0.9] },
      { p: [-1.0, 0.8, -1.0], d: [0.5, 0.2, 1] },
    ],
  },
];

// ---------------------------------------------------------------------------
// The middle cases: a 2-parameter family cut by two tangency conditions
// ---------------------------------------------------------------------------

/** Basis of the linear family of conics through the given points. */
function familyThroughPoints(points: Point2[]): ConicCoeffs[] {
  const rows = points.map(({ x, y }) => [x * x, x * y, y * y, x, y, 1]);
  const dim = 6 - rows.length;
  return nullSpace(rows, dim) as ConicCoeffs[];
}

function combine3(
  basis: ConicCoeffs[],
  s: number,
  t: number,
  u: number
): ConicCoeffs {
  return basis[0].map(
    (_, i) => s * basis[0][i] + t * basis[1][i] + u * (basis[2]?.[i] ?? 0)
  ) as ConicCoeffs;
}

/** Coefficients of q(s,t) = A s² + B st + C t² + D s + E t + F for the
 *  tangency condition of the family basis (with u fixed to 1) and one line. */
function quadraticCoeffs(
  basis: ConicCoeffs[],
  line: Line
): [number, number, number, number, number, number] {
  const q = (s: number, t: number) => tangencyValue(combine3(basis, s, t, 1), line);
  const F = q(0, 0);
  const qs = q(1, 0);
  const qsm = q(-1, 0);
  const qt = q(0, 1);
  const qtm = q(0, -1);
  const qst = q(1, 1);
  const A = (qs + qsm) / 2 - F;
  const D = (qs - qsm) / 2;
  const C = (qt + qtm) / 2 - F;
  const E = (qt - qtm) / 2;
  const B = qst - A - C - D - E - F;
  return [A, B, C, D, E, F];
}

/** Real roots of a t² + b t + c. */
function quadRoots(a: number, b: number, c: number): number[] {
  if (Math.abs(a) < 1e-14) {
    return Math.abs(b) < 1e-14 ? [] : [-c / b];
  }
  const disc = b * b - 4 * a * c;
  if (disc < 0) return [];
  const r = Math.sqrt(disc);
  return [(-b + r) / (2 * a), (-b - r) / (2 * a)];
}

/**
 * Conics in a 2-parameter family (3 basis elements) tangent to two lines.
 *
 * Each tangency is a quadratic condition, so by Bézout there are 2 × 2 = 4
 * solutions over the complex numbers — the characteristic number for
 * 3 points and 2 lines. Some may be complex; this returns only the real ones,
 * found by sweeping s, solving the first quadratic for t, and bisecting the
 * second along each branch.
 */
function solveTwoTangencies(
  basis: ConicCoeffs[],
  lineA: Line,
  lineB: Line,
  sRange = 60,
  steps = 4000
): ConicCoeffs[] {
  if (basis.length < 3) return [];
  const [A1, B1, C1, D1, E1, F1] = quadraticCoeffs(basis, lineA);
  const q2c = quadraticCoeffs(basis, lineB);

  const q2 = (s: number, t: number) => {
    const [A, B, C, D, E, F] = q2c;
    return A * s * s + B * s * t + C * t * t + D * s + E * t + F;
  };

  // Branches of q1 = 0 solved for t as a function of s
  const branchAt = (s: number): number[] => {
    const a = C1;
    const b = B1 * s + E1;
    const c = A1 * s * s + D1 * s + F1;
    return quadRoots(a, b, c).sort((p, q) => p - q);
  };

  const found: { s: number; t: number }[] = [];
  let prev: { s: number; roots: number[] } | null = null;

  for (let i = 0; i <= steps; i++) {
    const s = -sRange + (2 * sRange * i) / steps;
    const roots = branchAt(s);
    if (prev && prev.roots.length === roots.length) {
      for (let bi = 0; bi < roots.length; bi++) {
        const vPrev = q2(prev.s, prev.roots[bi]);
        const vCur = q2(s, roots[bi]);
        if (Number.isFinite(vPrev) && Number.isFinite(vCur) && vPrev * vCur < 0) {
          // bisect along this branch
          let lo = prev.s;
          let hi = s;
          let loVal = vPrev;
          for (let k = 0; k < 70; k++) {
            const mid = (lo + hi) / 2;
            const mr = branchAt(mid);
            if (mr.length <= bi) break;
            const mv = q2(mid, mr[bi]);
            if (loVal * mv < 0) hi = mid;
            else {
              lo = mid;
              loVal = mv;
            }
          }
          const sFinal = (lo + hi) / 2;
          const rFinal = branchAt(sFinal);
          if (rFinal.length > bi) found.push({ s: sFinal, t: rFinal[bi] });
        }
      }
    }
    prev = { s, roots };
  }

  // De-duplicate in the projective sense (compare normalised coefficients)
  const out: ConicCoeffs[] = [];
  for (const { s, t } of found) {
    const k = combine3(basis, s, t, 1);
    const scale = Math.max(...k.map(Math.abs));
    if (!Number.isFinite(scale) || scale < 1e-12) continue;
    const norm = k.map((v) => v / scale) as ConicCoeffs;
    const dup = out.some((o) => {
      const os = Math.max(...o.map(Math.abs));
      const on = o.map((v) => v / os);
      const same = on.every((v, i) => Math.abs(v - norm[i]) < 1e-4);
      const opp = on.every((v, i) => Math.abs(v + norm[i]) < 1e-4);
      return same || opp;
    });
    if (!dup) out.push(k);
  }
  return out;
}

// ---------------------------------------------------------------------------
// The unified solver for all six characteristic cases
// ---------------------------------------------------------------------------

/** Dual of a point (x, y): the line with coefficients [x, y, 1]. */
function dualOfPoint(p: Point2): Line {
  return [p.x, p.y, 1];
}

/** Dual of a line [u, v, w]: the point (u/w, v/w). Requires w != 0. */
function dualOfLine(l: Line): Point2 {
  return { x: l[0] / l[2], y: l[1] / l[2] };
}

/**
 * All conics through the given points and tangent to the given lines,
 * for (points + lines) = 5.
 *
 * The line-heavy cases are solved by duality: a conic passes through a point
 * exactly when its dual conic is tangent to the dual line, and vice versa, so
 * "1 point and 4 lines" becomes "4 points and 1 line" in the dual plane.
 * Every case is solved live; none are hardcoded.
 */
export function solveCharacteristic(points: Point2[], lines: Line[]): ConicCoeffs[] {
  const p = points.length;
  const l = lines.length;
  if (p + l !== 5) return [];

  // Line-heavy: solve the dual problem, then dualise the answers back.
  if (l > p) {
    const dualPoints = lines.map(dualOfLine);
    const dualLines = points.map(dualOfPoint);
    const dualSolutions = solveCharacteristic(dualPoints, dualLines);
    return dualSolutions.map(dualConic);
  }

  if (l === 0) {
    const k = conicThrough5(points);
    return k ? [k] : [];
  }
  if (l === 1) {
    const pen = pencilThrough4(points);
    if (!pen) return [];
    return pencilTangentToLine(pen[0], pen[1], lines[0]);
  }
  // l === 2, p === 3
  const basis = familyThroughPoints(points);
  return solveTwoTangencies(basis, lines[0], lines[1]);
}

/** Sample points along a conic inside a square viewport, as polyline pieces.
 *  Uses marching squares on the quadratic form — robust for every conic type
 *  (ellipse, hyperbola, parabola, or a degenerate pair of lines). */
export function sampleConic(
  k: ConicCoeffs,
  extent: number,
  resolution = 220
): [Point2, Point2][] {
  const segs: [Point2, Point2][] = [];
  const n = resolution;
  const step = (2 * extent) / n;
  const val = (i: number, j: number) =>
    evalConic(k, -extent + i * step, -extent + j * step);

  const interp = (
    x1: number,
    y1: number,
    v1: number,
    x2: number,
    y2: number,
    v2: number
  ): Point2 => {
    const t = v1 / (v1 - v2);
    return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
  };

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x0 = -extent + i * step;
      const y0 = -extent + j * step;
      const x1 = x0 + step;
      const y1 = y0 + step;
      const v00 = val(i, j);
      const v10 = val(i + 1, j);
      const v11 = val(i + 1, j + 1);
      const v01 = val(i, j + 1);
      const crossings: Point2[] = [];
      if (v00 * v10 < 0) crossings.push(interp(x0, y0, v00, x1, y0, v10));
      if (v10 * v11 < 0) crossings.push(interp(x1, y0, v10, x1, y1, v11));
      if (v11 * v01 < 0) crossings.push(interp(x1, y1, v11, x0, y1, v01));
      if (v01 * v00 < 0) crossings.push(interp(x0, y1, v01, x0, y0, v00));
      if (crossings.length >= 2) segs.push([crossings[0], crossings[1]]);
      if (crossings.length === 4) segs.push([crossings[2], crossings[3]]);
    }
  }
  return segs;
}
