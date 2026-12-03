/**
 * Kakeya's needle problem and its descendants.
 *
 * - Turning a needle: the deltoid (area π/8) and Pál's equilateral triangle
 *   (area 1/√3, the best convex region).
 * - Kahane's Besicovitch set: segments from (x, 0) to (y/2, 1) with x, y in the
 *   middle-half Cantor set C (base-4 digits 0 and 3). Every horizontal slice is
 *   a projection of the four-corner Cantor set C × C, which has length zero in
 *   almost every direction, so the limit has area zero; the offsets y/2 − x
 *   still fill the whole interval [−1, 1/2], so a unit-height segment survives
 *   in every direction of that fan.
 * - The finite-field Kakeya problem: a set in F_q^n containing a full line in
 *   every direction. Dvir (2008) proved it has at least C(q+n−1, n) points.
 */

// ---------------------------------------------------------------------------
// Turning a needle
// ---------------------------------------------------------------------------

/** Deltoid with cusp-to-tangent needle length 1: a = 1/4 in the standard form. */
const DELTOID_A = 0.25;
export const DELTOID_AREA = 2 * Math.PI * DELTOID_A * DELTOID_A; // π/8
export const TRIANGLE_AREA = 1 / Math.sqrt(3);

export function deltoidPoint(s: number, a = DELTOID_A): [number, number] {
  return [2 * a * Math.cos(s) + a * Math.cos(2 * s), 2 * a * Math.sin(s) - a * Math.sin(2 * s)];
}

/**
 * The needle at angle α: the chord joining the deltoid points at parameters α
 * and α + π. Their difference is 4a·e^{iα}, so every such chord has length 4a
 * and points in direction α; each one is tangent to the deltoid, and sliding α
 * from 0 to π turns the needle end-for-end without leaving the curve.
 */
export function deltoidNeedle(alpha: number, a = DELTOID_A): [[number, number], [number, number]] {
  return [deltoidPoint(alpha, a), deltoidPoint(alpha + Math.PI, a)];
}

// ---------------------------------------------------------------------------
// Kahane's construction
// ---------------------------------------------------------------------------

/** The 2^k intervals of the k-th stage of the middle-half Cantor set in [0, 1]. */
export function cantorIntervals(k: number): [number, number][] {
  let intervals: [number, number][] = [[0, 1]];
  for (let level = 0; level < k; level++) {
    const next: [number, number][] = [];
    for (const [a, b] of intervals) {
      const w = (b - a) / 4;
      next.push([a, a + w], [b - w, b]);
    }
    intervals = next;
  }
  return intervals;
}

/**
 * Stage k of Kahane's set: for each pair of Cantor intervals (I, J), the
 * quadrilateral swept by segments from I × {0} to (J/2) × {1}. 4^k pieces.
 */
export interface Quad {
  bottom: [number, number];
  top: [number, number];
}

export function kahaneQuads(k: number): Quad[] {
  const c = cantorIntervals(k);
  const quads: Quad[] = [];
  for (const I of c) for (const J of c) quads.push({ bottom: I, top: [J[0] / 2, J[1] / 2] });
  return quads;
}

/** Union length of a list of intervals. */
function unionLength(intervals: [number, number][]): number {
  intervals.sort((p, q) => p[0] - q[0]);
  let total = 0;
  let lo = -Infinity;
  let hi = -Infinity;
  for (const [a, b] of intervals) {
    if (a > hi) {
      if (hi > lo) total += hi - lo;
      lo = a;
      hi = b;
    } else hi = Math.max(hi, b);
  }
  if (hi > lo) total += hi - lo;
  return total;
}

/** Area of a stage of Kahane's set, by the midpoint rule over horizontal slices. */
export function kahaneArea(k: number, rows = 512): number {
  const quads = kahaneQuads(k);
  let area = 0;
  const slice: [number, number][] = new Array(quads.length);
  for (let j = 0; j < rows; j++) {
    const y = (j + 0.5) / rows;
    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      slice[i] = [
        (1 - y) * q.bottom[0] + y * q.top[0],
        (1 - y) * q.bottom[1] + y * q.top[1],
      ];
    }
    area += unionLength(slice) / rows;
  }
  return area;
}

/** Offset (horizontal run per unit height) of the segment from (x, 0) to (y/2, 1). */
export function kahaneOffset(x: number, y: number): number {
  return y / 2 - x;
}

/**
 * For a target offset in [−1, 1/2], a pair (x, y) of points of the Cantor set
 * with y/2 − x equal to it — written digit by digit, since each base-4 digit of
 * y/2 − x is 1.5·(e − 2d) with d, e ∈ {0, 1}, and those four values are
 * consecutive multiples of 1.5.
 */
export function kahaneWitness(offset: number, digits = 24): { x: number; y: number } {
  // offset = 1.5 · Σ m_i 4^{−i}, m_i ∈ {−2, −1, 0, 1}. Shift to m_i + 2 ∈ {0..3}.
  // Σ (m_i + 2) 4^{−i} = offset/1.5 + 2/3.
  let r = Math.min(Math.max(offset / 1.5 + 2 / 3, 0), 1 - 1e-15);
  let x = 0;
  let y = 0;
  let scale = 1;
  for (let i = 0; i < digits; i++) {
    scale /= 4;
    const digit = Math.min(3, Math.floor(r * 4));
    r = r * 4 - digit;
    const m = digit - 2; // e − 2d with d, e ∈ {0, 1}
    const d = m < 0 ? 1 : 0;
    const e = m + 2 * d;
    x += 3 * d * scale;
    y += 3 * e * scale;
  }
  return { x, y };
}

// ---------------------------------------------------------------------------
// Finite fields
// ---------------------------------------------------------------------------

const mod = (a: number, q: number) => ((a % q) + q) % q;

/**
 * A Kakeya set in F_q^2 (q an odd prime): the lines y = m·x + m² for every
 * slope m, plus the vertical line x = 0. A point is covered by a sloped line
 * exactly when x² + 4y is a square, so the set has about q²/2 points.
 */
export function kakeyaPlane(q: number): { points: Set<number>; lines: number[][] } {
  const points = new Set<number>();
  const lines: number[][] = [];
  for (let m = 0; m < q; m++) {
    const line: number[] = [];
    for (let x = 0; x < q; x++) {
      const y = mod(m * x + m * m, q);
      line.push(x * q + y);
      points.add(x * q + y);
    }
    lines.push(line);
  }
  const vertical: number[] = [];
  for (let y = 0; y < q; y++) {
    vertical.push(y);
    points.add(y);
  }
  lines.push(vertical);
  return { points, lines };
}

/**
 * A Kakeya set in F_q^3: for every direction (1, a, b) the line
 * (x, a·x + a², b·x + b²); for every direction (0, 1, b) the line
 * (0, y, b·y + b²) inside the plane x = 0; and the line (0, 0, z). Points are
 * encoded as x·q² + y·q + z. `lines[i]` lists the points of the i-th line;
 * `directions[i]` its direction vector.
 */
export function kakeyaSpace(q: number): {
  points: Set<number>;
  lines: number[][];
  directions: [number, number, number][];
} {
  const points = new Set<number>();
  const lines: number[][] = [];
  const directions: [number, number, number][] = [];
  const enc = (x: number, y: number, z: number) => x * q * q + y * q + z;
  const addLine = (dir: [number, number, number], pts: number[]) => {
    lines.push(pts);
    directions.push(dir);
    for (const p of pts) points.add(p);
  };
  for (let a = 0; a < q; a++)
    for (let b = 0; b < q; b++) {
      const pts: number[] = [];
      for (let x = 0; x < q; x++) pts.push(enc(x, mod(a * x + a * a, q), mod(b * x + b * b, q)));
      addLine([1, a, b], pts);
    }
  for (let b = 0; b < q; b++) {
    const pts: number[] = [];
    for (let y = 0; y < q; y++) pts.push(enc(0, y, mod(b * y + b * b, q)));
    addLine([0, 1, b], pts);
  }
  const pts: number[] = [];
  for (let z = 0; z < q; z++) pts.push(enc(0, 0, z));
  addLine([0, 0, 1], pts);
  return { points, lines, directions };
}

/** Number of directions (points of the projective space) in F_q^n. */
export function directionCount(q: number, n: number): number {
  return (q ** n - 1) / (q - 1);
}

/** Dvir's lower bound: a Kakeya set in F_q^n has at least C(q + n − 1, n) points. */
export function dvirBound(q: number, n: number): number {
  let num = 1;
  let den = 1;
  for (let i = 0; i < n; i++) {
    num *= q + i;
    den *= i + 1;
  }
  return num / den;
}
