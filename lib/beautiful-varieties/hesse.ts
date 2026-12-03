/**
 * Hesse Configuration math utilities
 *
 * - Marching-squares sampler for implicit plane curves f(x, y) = 0
 * - Inflection points of real Weierstrass cubics y² = x³ + ax + b
 *   (zeros of the Hessian determinant restricted to the curve)
 * - The Hesse pencil λ(x³ + y³ + z³) + μ·xyz in the z = 1 affine chart
 * - Combinatorial data of the (9₄, 12₃) configuration = the affine plane AG(2,3)
 */

export interface Point2 {
  x: number;
  y: number;
}

export type Segment = [Point2, Point2];

// ---------------------------------------------------------------------------
// Marching squares: sample the zero set of an implicit function on a grid
// ---------------------------------------------------------------------------

// Edge indices within a cell: 0 = bottom, 1 = right, 2 = top, 3 = left
const EDGE_TABLE: Record<number, [number, number][]> = {
  1: [[3, 0]],
  2: [[0, 1]],
  3: [[3, 1]],
  4: [[1, 2]],
  6: [[0, 2]],
  7: [[3, 2]],
  8: [[2, 3]],
  9: [[0, 2]],
  11: [[1, 2]],
  12: [[3, 1]],
  13: [[0, 1]],
  14: [[3, 0]],
};

/**
 * Sample the curve f(x, y) = 0 over [xMin, xMax] × [yMin, yMax] using
 * marching squares with linear interpolation along cell edges.
 * Returns an unordered list of short line segments.
 */
export function sampleImplicitCurve(
  f: (x: number, y: number) => number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  resolution = 160
): Segment[] {
  const n = Math.max(8, Math.floor(resolution));
  const dx = (xMax - xMin) / n;
  const dy = (yMax - yMin) / n;

  const values = new Float64Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) {
    const y = yMin + j * dy;
    for (let i = 0; i <= n; i++) {
      values[j * (n + 1) + i] = f(xMin + i * dx, y);
    }
  }

  const segments: Segment[] = [];

  const lerpT = (v0: number, v1: number): number => {
    const d = v0 - v1;
    if (Math.abs(d) < 1e-300) return 0.5;
    return Math.min(1, Math.max(0, v0 / d));
  };

  for (let j = 0; j < n; j++) {
    const y0 = yMin + j * dy;
    const y1 = y0 + dy;
    for (let i = 0; i < n; i++) {
      const x0 = xMin + i * dx;
      const x1 = x0 + dx;

      const v00 = values[j * (n + 1) + i]; // bottom-left
      const v10 = values[j * (n + 1) + i + 1]; // bottom-right
      const v11 = values[(j + 1) * (n + 1) + i + 1]; // top-right
      const v01 = values[(j + 1) * (n + 1) + i]; // top-left

      let idx = 0;
      if (v00 < 0) idx |= 1;
      if (v10 < 0) idx |= 2;
      if (v11 < 0) idx |= 4;
      if (v01 < 0) idx |= 8;
      if (idx === 0 || idx === 15) continue;

      const edgePoint = (edge: number): Point2 => {
        switch (edge) {
          case 0: // bottom
            return { x: x0 + lerpT(v00, v10) * dx, y: y0 };
          case 1: // right
            return { x: x1, y: y0 + lerpT(v10, v11) * dy };
          case 2: // top
            return { x: x0 + lerpT(v01, v11) * dx, y: y1 };
          default: // left
            return { x: x0, y: y0 + lerpT(v00, v01) * dy };
        }
      };

      let pairs: [number, number][];
      if (idx === 5 || idx === 10) {
        // Saddle cell: use the center value to pick the topology
        const center = (v00 + v10 + v11 + v01) / 4;
        if (idx === 5) {
          pairs = center < 0 ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
        } else {
          pairs = center < 0 ? [[3, 0], [1, 2]] : [[0, 1], [2, 3]];
        }
      } else {
        pairs = EDGE_TABLE[idx];
      }

      for (const [e0, e1] of pairs) {
        segments.push([edgePoint(e0), edgePoint(e1)]);
      }
    }
  }

  return segments;
}

// ---------------------------------------------------------------------------
// Weierstrass cubics y² = x³ + ax + b and their real inflection points
// ---------------------------------------------------------------------------

export function weierstrassF(a: number, b: number): (x: number, y: number) => number {
  return (x, y) => y * y - x * x * x - a * x - b;
}

export function weierstrassDiscriminant(a: number, b: number): number {
  return -16 * (4 * a * a * a + 27 * b * b);
}

/**
 * The Hessian condition for inflection points, restricted to the curve.
 *
 * For F = y² - x³ - ax - b the curvature numerator
 *   K = F_xx·F_y² - 2·F_xy·F_x·F_y + F_yy·F_x²
 * reduces, after substituting y² = x³ + ax + b, to a quartic in x alone:
 *   K(x) = 0  ⟺  3x⁴ + 6ax² + 12bx - a² = 0.
 * (This is the classical 3-division polynomial ψ₃ — inflection points of a
 * Weierstrass cubic are exactly its 3-torsion points.)
 */
function inflectionQuartic(a: number, b: number, x: number): number {
  return 3 * x * x * x * x + 6 * a * x * x + 12 * b * x - a * a;
}

/**
 * Find the real affine inflection points of y² = x³ + ax + b numerically:
 * scan for sign changes of the restricted Hessian quartic, bisect to the
 * roots, and keep those that actually lie on the real curve (x³ + ax + b ≥ 0).
 *
 * For every smooth real Weierstrass cubic this yields exactly 2 affine points
 * (x₀, ±y₀); the third real inflection is the point at infinity (0 : 1 : 0),
 * collinear with them on the vertical line x = x₀.
 */
export function findRealInflections(a: number, b: number): Point2[] {
  const K = (x: number) => inflectionQuartic(a, b, x);
  const g = (x: number) => x * x * x + a * x + b;

  const roots: number[] = [];
  const lo = -12;
  const hi = 12;
  const steps = 3000;
  let xPrev = lo;
  let vPrev = K(lo);
  for (let i = 1; i <= steps; i++) {
    const x = lo + ((hi - lo) * i) / steps;
    const v = K(x);
    if (vPrev === 0) {
      roots.push(xPrev);
    } else if (vPrev * v < 0) {
      // Bisect the bracket [xPrev, x]
      let a0 = xPrev;
      let b0 = x;
      let fa = vPrev;
      for (let k = 0; k < 80; k++) {
        const m = (a0 + b0) / 2;
        const fm = K(m);
        if (fa * fm <= 0) {
          b0 = m;
        } else {
          a0 = m;
          fa = fm;
        }
      }
      roots.push((a0 + b0) / 2);
    }
    xPrev = x;
    vPrev = v;
  }

  const points: Point2[] = [];
  for (const r of roots) {
    const gr = g(r);
    if (gr < -1e-9) continue; // root of the Hessian off the real curve
    const y = Math.sqrt(Math.max(0, gr));
    if (y > 1e-7) {
      points.push({ x: r, y }, { x: r, y: -y });
    } else {
      points.push({ x: r, y: 0 });
    }
  }
  return points;
}

// ---------------------------------------------------------------------------
// The Hesse pencil λ(x³ + y³ + z³) + μ·xyz in the affine chart z = 1
// ---------------------------------------------------------------------------

/**
 * Member of the Hesse pencil for [λ : μ] = [cos θ : sin θ], restricted to
 * the z = 1 chart: f(x, y) = cos θ · (x³ + y³ + 1) + sin θ · xy.
 * θ ∈ [0, π) sweeps the real pencil parameter t = μ/λ = tan θ once
 * (t runs through all of R ∪ {∞}).
 */
export function hessePencilF(theta: number): (x: number, y: number) => number {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return (x, y) => c * (x * x * x + y * y * y + 1) + s * x * y;
}

/** Pencil parameter t = μ/λ = tan θ (±∞ at θ = π/2). */
export function pencilT(theta: number): number {
  const c = Math.cos(theta);
  if (Math.abs(c) < 1e-12) return Infinity;
  return Math.sin(theta) / c;
}

/**
 * The 9 base points of the pencil are the inflections of the Fermat cubic
 * x³ + y³ + z³ = 0. Three are real: (1:-1:0), (1:0:-1), (0:1:-1) — all on the
 * line x + y + z = 0. In the z = 1 chart the visible real base points are
 * (-1, 0) and (0, -1); the third, (1:-1:0), sits at infinity in the
 * direction (1, -1).
 */
export const HESSE_REAL_BASE_POINTS: Point2[] = [
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

/**
 * Degenerate members of the pencil (each a triangle of 3 lines) occur at
 * t = ∞ (the triangle xyz = 0) and at t³ = -27, i.e. t = -3, -3ω, -3ω².
 * Only t = ∞ and t = -3 are reachable on the real slider.
 */
export const THETA_FERMAT = 0; // t = 0, the Fermat cubic itself (smooth)
export const THETA_TRIANGLE_XYZ = Math.PI / 2; // t = ∞: xyz = 0
export const THETA_TRIANGLE_MINUS3 = Math.PI - Math.atan(3); // t = -3

/**
 * At t = -3 the member factors as
 *   x³ + y³ + z³ - 3xyz = (x + y + z)(x + ωy + ω²z)(x + ω²y + ωz).
 * Its real locus in the z = 1 chart is the line x + y + 1 = 0 together with
 * the single isolated real point (1, 1), where the two complex-conjugate
 * lines cross.
 */
export const MINUS3_ISOLATED_POINT: Point2 = { x: 1, y: 1 };

// ---------------------------------------------------------------------------
// The (9₄, 12₃) configuration as the affine plane AG(2, 3)
// ---------------------------------------------------------------------------

interface HesseConfigPoint {
  id: number;
  /** Coordinates in F₃² */
  fx: number;
  fy: number;
}

interface HesseConfigLine {
  id: number;
  /** Ids of the 3 points on this line, sorted by fx */
  pointIds: [number, number, number];
  /** Equation over F₃, e.g. "y = 2x + 1" */
  label: string;
  /** Whether the line is straight in the standard 3×3 grid drawing */
  straight: boolean;
}

/** The 9 points: F₃², with id = 3·fy + fx. */
export const HESSE_CONFIG_POINTS: HesseConfigPoint[] = Array.from(
  { length: 9 },
  (_, id) => ({ id, fx: id % 3, fy: Math.floor(id / 3) })
);

function collinearOnGrid(ids: [number, number, number]): boolean {
  const [p, q, r] = ids.map((id) => HESSE_CONFIG_POINTS[id]);
  return (q.fx - p.fx) * (r.fy - p.fy) - (q.fy - p.fy) * (r.fx - p.fx) === 0;
}

function buildLines(): HesseConfigLine[] {
  const lines: HesseConfigLine[] = [];
  const pointId = (fx: number, fy: number) => 3 * fy + fx;

  // Vertical lines x = c
  for (let c = 0; c < 3; c++) {
    const ids: [number, number, number] = [pointId(c, 0), pointId(c, 1), pointId(c, 2)];
    lines.push({ id: lines.length, pointIds: ids, label: `x = ${c}`, straight: collinearOnGrid(ids) });
  }
  // Horizontal lines y = c
  for (let c = 0; c < 3; c++) {
    const ids: [number, number, number] = [pointId(0, c), pointId(1, c), pointId(2, c)];
    lines.push({ id: lines.length, pointIds: ids, label: `y = ${c}`, straight: collinearOnGrid(ids) });
  }
  // Slope-1 lines y = x + c and slope-2 lines y = 2x + c (mod 3)
  for (const slope of [1, 2]) {
    for (let c = 0; c < 3; c++) {
      const ids = [0, 1, 2].map((fx) => pointId(fx, (slope * fx + c) % 3)) as [
        number,
        number,
        number,
      ];
      const slopePart = slope === 1 ? 'y = x' : 'y = 2x';
      const label = c === 0 ? slopePart : `${slopePart} + ${c}`;
      lines.push({ id: lines.length, pointIds: ids, label, straight: collinearOnGrid(ids) });
    }
  }
  return lines;
}

/**
 * The 12 lines of AG(2, 3). Exactly 8 are straight in the 3×3 grid drawing;
 * the 4 "broken diagonals" must bend — Sylvester–Gallai forbids drawing the
 * full configuration with straight real lines.
 */
export const HESSE_CONFIG_LINES: HesseConfigLine[] = buildLines();

/** Ids of the 4 lines through a given point (one per slope class). */
export function hesseLinesThroughPoint(pointId: number): number[] {
  return HESSE_CONFIG_LINES.filter((l) => l.pointIds.includes(pointId)).map((l) => l.id);
}
