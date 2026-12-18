/**
 * Connections on the plane: an abelian one built from blobs of curvature, an SU(2) one given by
 * polynomials, and the connection a rolling ball carries. Holonomies are computed by stepping
 * along the path, and compared with curvature computed separately.
 */
import { add, cross, exp, IDENTITY, inverse, log, mul, normalise, scale, type Su2, type Vec3 } from './su2';

export interface Point {
  x: number;
  y: number;
}

// --- 1. An abelian connection ---------------------------------------------------------------------

/** A Gaussian blob of curvature: total flux `flux` radians, centred at (x, y), width s. */
export interface Blob extends Point {
  flux: number;
  s: number;
}

export function curvatureAt(blobs: readonly Blob[], p: Point): number {
  let f = 0;
  for (const b of blobs) f += (b.flux / (2 * Math.PI * b.s ** 2)) * Math.exp(-((p.x - b.x) ** 2 + (p.y - b.y) ** 2) / (2 * b.s ** 2));
  return f;
}

/** A with curl A = F: each blob contributes flux enclosed within radius r, divided by 2πr, round its centre. */
export function connectionAt(blobs: readonly Blob[], p: Point, twist = 0): Point {
  let ax = 0;
  let ay = 0;
  for (const b of blobs) {
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const r2 = dx * dx + dy * dy;
    const u = r2 / (2 * b.s ** 2);
    // (1 − e^{−u})/(2πr²), finite at the centre.
    const f = (b.flux / (2 * Math.PI)) * (u < 1e-8 ? 1 / (2 * b.s ** 2) : -Math.expm1(-u) / r2);
    ax -= f * dy;
    ay += f * dx;
  }
  // A pure-gauge piece, the gradient of twist·sin(2x)cos(1.5y): changes A, not its curl.
  ax += twist * 2 * Math.cos(2 * p.x) * Math.cos(1.5 * p.y);
  ay -= twist * 1.5 * Math.sin(2 * p.x) * Math.sin(1.5 * p.y);
  return { x: ax, y: ay };
}

/** ∮A·dl round the closed polygon through `path`, by Simpson's rule on short segments. */
export function loopIntegral(blobs: readonly Blob[], path: readonly Point[], twist = 0): number {
  let total = 0;
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const q = path[(i + 1) % path.length];
    const steps = Math.max(1, Math.min(200, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 0.05)));
    const dx = (q.x - p.x) / steps;
    const dy = (q.y - p.y) / steps;
    for (let k = 0; k < steps; k++) {
      for (const [t, w] of [[0, 1], [0.5, 4], [1, 1]]) {
        const a = connectionAt(blobs, { x: p.x + (k + t) * dx, y: p.y + (k + t) * dy }, twist);
        total += (w / 6) * (a.x * dx + a.y * dy);
      }
    }
  }
  return total;
}

/** How many times the closed polygon winds round p, counted anticlockwise. */
export function windingNumber(path: readonly Point[], p: Point): number {
  let w = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[i];
    const b = path[(i + 1) % path.length];
    if (a.y <= p.y !== b.y <= p.y) {
      const side = (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y);
      if (b.y > a.y ? side > 0 : side < 0) w += b.y > a.y ? 1 : -1;
    }
  }
  return w;
}

/** ∫F over the inside of the loop, each point counted with its winding number, on an n × n grid. */
export function fluxInside(blobs: readonly Blob[], path: readonly Point[], half: number, n = 160): number {
  const h = (2 * half) / n;
  let sum = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const p = { x: -half + (i + 0.5) * h, y: -half + (j + 0.5) * h };
      const w = windingNumber(path, p);
      if (w) sum += w * curvatureAt(blobs, p);
    }
  }
  return sum * h * h;
}

// --- 2. A non-abelian connection -------------------------------------------------------------------

/** A_x and A_y as su(2)-valued polynomials: constant + slope·(the other coordinate). */
export interface Su2Connection {
  ax: Vec3;
  ay: Vec3;
  /** ∂A_x/∂y and ∂A_y/∂x. */
  axY: Vec3;
  ayX: Vec3;
}

const axAt = (c: Su2Connection, p: Point): Vec3 => add(c.ax, scale(c.axY, p.y));
const ayAt = (c: Su2Connection, p: Point): Vec3 => add(c.ay, scale(c.ayX, p.x));

/** Parallel transport along a straight segment: dψ/ds = −A ψ, by the midpoint exponential. */
export function transport(c: Su2Connection, p: Point, q: Point, steps = 24): Su2 {
  let u = IDENTITY;
  const dx = (q.x - p.x) / steps;
  const dy = (q.y - p.y) / steps;
  for (let k = 0; k < steps; k++) {
    const m = { x: p.x + (k + 0.5) * dx, y: p.y + (k + 0.5) * dy };
    u = mul(exp(scale(add(scale(axAt(c, m), dx), scale(ayAt(c, m), dy)), -1)), u);
  }
  return normalise(u);
}

/** Transport anticlockwise round the square of side ε with lower-left corner p. */
export function squareHolonomy(c: Su2Connection, p: Point, eps: number): Su2 {
  const corners = [p, { x: p.x + eps, y: p.y }, { x: p.x + eps, y: p.y + eps }, { x: p.x, y: p.y + eps }];
  let u: Su2 = IDENTITY;
  for (let i = 0; i < 4; i++) u = mul(transport(c, corners[i], corners[(i + 1) % 4]), u);
  return u;
}

/** F = ∂ₓA_y − ∂_yA_x + [A_x, A_y], split into its two parts. */
export function curvature(c: Su2Connection, p: Point): { linear: Vec3; bracket: Vec3; total: Vec3 } {
  const linear = add(c.ayX, scale(c.axY, -1));
  const bracket = cross(axAt(c, p), ayAt(c, p));
  return { linear, bracket, total: add(linear, bracket) };
}

/** −log(holonomy)/ε², which tends to the curvature as the square shrinks. */
export function curvatureFromLoop(c: Su2Connection, p: Point, eps: number): Vec3 {
  return scale(log(squareHolonomy(c, p, eps)), -1 / (eps * eps));
}

// --- 3. The rolling ball ---------------------------------------------------------------------------

/** Roll a ball of radius 1 without slipping by (dx, dy): it turns about the horizontal axis (−dy, dx, 0). */
export function roll(orientation: Su2, dx: number, dy: number): Su2 {
  return normalise(mul(exp([-dy, dx, 0]), orientation));
}

/** The turn a ball picks up when rolled round a w × h rectangle: right, up, left, down. */
export function rollRectangle(w: number, h: number): Su2 {
  let u: Su2 = IDENTITY;
  for (const [dx, dy] of [[w, 0], [0, h], [-w, 0], [0, -h]]) u = roll(u, dx, dy);
  return u;
}

/** Compare two routes: right then up, against up then right. */
export function routesDiffer(w: number, h: number): Su2 {
  const first = roll(roll(IDENTITY, w, 0), 0, h);
  const second = roll(roll(IDENTITY, 0, h), w, 0);
  return mul(first, inverse(second));
}
