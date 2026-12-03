/**
 * Straight lines on the flat square torus: the unit square [0, 1)² with opposite sides glued.
 *
 * A line starts at a point and runs in a fixed direction; when it reaches a side it carries on from the
 * matching point of the opposite side. `linePieces` follows it and returns the straight pieces it draws
 * inside the square, counting how often it crosses the glued vertical side (x = 0 ~ 1) and the glued
 * horizontal side (y = 0 ~ 1).
 *
 * In an integer direction (p, q) the line closes: after length √(p² + q²)/gcd(p, q) it is back where it
 * started, having gone p/gcd times round one way and q/gcd times round the other, so it is a closed loop
 * in the class (p, q)/gcd. With an irrational slope it never closes (Kronecker); how near it comes is
 * governed by the continued fraction of the slope, whose convergents give the best near-returns.
 */

export interface TorusPiece {
  from: [number, number];
  to: [number, number];
}

export interface TorusWalk {
  pieces: TorusPiece[];
  /** times the line crossed the glued vertical side x = 0 ~ 1 */
  verticalCrossings: number;
  /** times the line crossed the glued horizontal side y = 0 ~ 1 */
  horizontalCrossings: number;
  /** where the line is after the full length, in [0, 1)² */
  end: [number, number];
  /** the length actually followed (less than asked for only if the piece limit was reached) */
  length: number;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x;
}

const wrap = (v: number) => {
  const w = v - Math.floor(v);
  return w >= 1 ? 0 : w;
};

/**
 * Follow the line from `start` in direction (dx, dy) (any non-zero vector; it is normalised) for the
 * given length, as straight pieces inside the unit square. Stops early after `maxPieces` pieces.
 */
export function linePieces(start: [number, number], dx: number, dy: number, length: number, maxPieces = 20000): TorusWalk {
  const norm = Math.hypot(dx, dy);
  const s: [number, number] = [wrap(start[0]), wrap(start[1])];
  const empty: TorusWalk = { pieces: [], verticalCrossings: 0, horizontalCrossings: 0, end: s, length: 0 };
  if (!(norm > 0) || !Number.isFinite(norm) || !(length > 0) || !Number.isFinite(length)) return empty;
  const ux = dx / norm;
  const uy = dy / norm;
  const eps = 1e-12;
  let x = s[0];
  let y = s[1];
  let left = length;
  let vertical = 0;
  let horizontal = 0;
  const pieces: TorusPiece[] = [];
  while (left > eps && pieces.length < maxPieces) {
    // After a wrap the point sits on the side it entered by (x = 0 moving right, x = 1 moving left).
    const tx = ux > eps ? (1 - x) / ux : ux < -eps ? x / -ux : Infinity;
    const ty = uy > eps ? (1 - y) / uy : uy < -eps ? y / -uy : Infinity;
    const t = Math.min(tx, ty, left);
    const nx = x + t * ux;
    const ny = y + t * uy;
    pieces.push({ from: [x, y], to: [nx, ny] });
    left -= t;
    x = nx;
    y = ny;
    const hitX = tx !== Infinity && Math.abs(t - tx) <= 1e-12 * Math.max(1, tx);
    const hitY = ty !== Infinity && Math.abs(t - ty) <= 1e-12 * Math.max(1, ty);
    if (hitX) {
      vertical++;
      x = ux > 0 ? 0 : 1;
    }
    if (hitY) {
      horizontal++;
      y = uy > 0 ? 0 : 1;
    }
    if (!hitX && !hitY) break;
  }
  const followed = length - Math.max(0, left);
  return { pieces, verticalCrossings: vertical, horizontalCrossings: horizontal, end: [wrap(x), wrap(y)], length: followed };
}

export interface ClosedLine {
  /** the class of the closed line: (p, q) divided by their greatest common divisor */
  p: number;
  q: number;
  /** how many times (p, q) is a multiple of the class */
  multiple: number;
  /** the length after which the line first returns to its start */
  length: number;
}

/** The closed line in integer direction (p, q), or null for (0, 0) or non-integers. */
export function closedLine(p: number, q: number): ClosedLine | null {
  if (!Number.isInteger(p) || !Number.isInteger(q) || (p === 0 && q === 0)) return null;
  const g = gcd(p, q);
  const a = p / g;
  const b = q / g;
  return { p: a, q: b, multiple: g, length: Math.hypot(a, b) };
}

/** The first `terms` partial quotients [a₀; a₁, a₂, …] of a real number (fewer if it is rational and they run out). */
export function continuedFraction(x: number, terms = 12): number[] {
  if (!Number.isFinite(x)) return [];
  const out: number[] = [];
  let v = x;
  for (let k = 0; k < terms; k++) {
    const a = Math.floor(v);
    out.push(a);
    const frac = v - a;
    if (frac < 1e-12) break;
    v = 1 / frac;
    if (!Number.isFinite(v) || v > 1e12) break;
  }
  return out;
}

export interface Convergent {
  /** numerator */
  num: number;
  /** denominator */
  den: number;
}

/** The convergents num/den of the continued fraction of x: the best rational approximations. */
export function convergents(x: number, terms = 12): Convergent[] {
  const a = continuedFraction(x, terms);
  const out: Convergent[] = [];
  let [h0, h1] = [1, a[0] ?? 0];
  let [k0, k1] = [0, 1];
  if (a.length) out.push({ num: h1, den: k1 });
  for (let i = 1; i < a.length; i++) {
    [h0, h1] = [h1, a[i] * h1 + h0];
    [k0, k1] = [k1, a[i] * k1 + k0];
    out.push({ num: h1, den: k1 });
  }
  return out;
}

export interface NearReturn {
  /** the copy (m, n) of the starting point the line passes closest to: m steps across, n up */
  m: number;
  n: number;
  /** how far the line misses that copy, measured square to the line */
  distance: number;
  /** how far along the line the near-miss happens */
  at: number;
}

/**
 * For the line of slope s > 0 (direction (1, s)) followed for the given length, the closest it comes to
 * closing: the copy (m, n) of its starting point, with 0 < m ≤ the horizontal distance travelled, that
 * the line passes nearest, found by trying every m. Null if the line has not yet gone once across.
 */
export function nearestReturn(slope: number, length: number): NearReturn | null {
  if (!(slope > 0) || !Number.isFinite(slope) || !(length > 0) || !Number.isFinite(length)) return null;
  const scale = Math.hypot(1, slope);
  const mMax = Math.floor(length / scale);
  let best: NearReturn | null = null;
  for (let m = 1; m <= mMax; m++) {
    const n = Math.round(m * slope);
    const distance = Math.abs(m * slope - n) / scale;
    // Along the line, the foot of the perpendicular from (m, n).
    const at = (m + n * slope) / scale;
    if (at > length) continue;
    if (!best || distance < best.distance - 1e-15) best = { m, n, distance, at };
  }
  return best;
}

/** Slopes with famous continued fractions: √2 = [1; 2, 2, …], the golden ratio = [1; 1, 1, …], π − 3 = [0; 7, 15, 1, 292, …]. */
export const IRRATIONAL_SLOPES = {
  sqrt2: Math.SQRT2,
  golden: (1 + Math.sqrt(5)) / 2,
  piMinus3: Math.PI - 3,
} as const;

/** The point of the doughnut over (x, y) in the square: x goes round the hole (angle 2πx), y round the tube (angle 2πy). */
export function torusPoint(x: number, y: number, R: number, r: number, lift = 1): [number, number, number] {
  const u = 2 * Math.PI * x;
  const v = 2 * Math.PI * y;
  const rr = r * lift;
  return [(R + rr * Math.cos(v)) * Math.cos(u), (R + rr * Math.cos(v)) * Math.sin(u), rr * Math.sin(v)];
}
