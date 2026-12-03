/**
 * The wobbly table, in the simplified model used by the demo. A square table
 * has its feet at the corners of a square of circumradius R centred on the
 * origin, turned by θ. Rest feet 1, 2 and 3 on the ground z = h(x, y); they
 * fix a plane, and foot 0 sits on that plane too (the feet of a rigid square
 * table are coplanar). Its gap is the height of that plane above the ground
 * at foot 0: positive means foot 0 dangles, negative means it would have to
 * sink into the ground.
 *
 * Feet are taken at fixed horizontal positions: tilting a real table shifts
 * them sideways a little, which the model ignores. Because the four feet form
 * a square, the plane through three of them meets the fourth corner at
 * z₁ + z₃ − z₂, so gap(θ) = z₁ + z₃ − z₂ − z₀, and turning by 90° relabels the
 * feet so that gap(θ + 90°) = −gap(θ). The intermediate value theorem then
 * gives an angle between 0° and 90° where all four feet touch.
 */

import { bisection, seededRandom } from './numeric';

export type Ground = (x: number, y: number) => number;

/**
 * A smooth bumpy floor: a few gentle Gaussian bumps and dips plus a long
 * wave, gentle enough that the table only tilts a little.
 */
export function makeGround(seed: number, amplitude = 0.22): Ground {
  const rand = seededRandom(seed);
  const bumps = Array.from({ length: 6 }, () => ({
    x: (rand() - 0.5) * 4,
    y: (rand() - 0.5) * 4,
    h: (rand() - 0.5) * 2 * amplitude,
    s: 0.5 + rand() * 0.6,
  }));
  const kx = 0.6 + rand() * 0.8;
  const ky = 0.6 + rand() * 0.8;
  const phase = rand() * 2 * Math.PI;
  return (x, y) => {
    let z = 0.35 * amplitude * Math.sin(kx * x + phase) * Math.cos(ky * y - phase / 2);
    for (const b of bumps) z += b.h * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.s * b.s));
    return z;
  };
}

/** The four feet, counter-clockwise, foot 0 first: corners at θ + 45° + k·90°. */
export function feet(theta: number, R: number): [number, number][] {
  return [0, 1, 2, 3].map((k) => {
    const phi = theta + Math.PI / 4 + (k * Math.PI) / 2;
    return [R * Math.cos(phi), R * Math.sin(phi)];
  });
}

/** The plane z = ax + by + c through three points. */
export function planeThrough(
  p: [number, number, number],
  q: [number, number, number],
  r: [number, number, number]
): { a: number; b: number; c: number } {
  // normal = (q − p) × (r − p)
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  const nx = u[1] * w[2] - u[2] * w[1];
  const ny = u[2] * w[0] - u[0] * w[2];
  const nz = u[0] * w[1] - u[1] * w[0];
  const a = -nx / nz;
  const b = -ny / nz;
  return { a, b, c: p[2] - a * p[0] - b * p[1] };
}

/**
 * Rest feet 1, 2, 3 on the ground; return the plane they define, the height
 * of that plane under foot 0, and the gap between it and the ground there.
 */
export function restTable(ground: Ground, theta: number, R: number) {
  const pts = feet(theta, R).map(([x, y]) => [x, y, ground(x, y)] as [number, number, number]);
  const plane = planeThrough(pts[1], pts[2], pts[3]);
  const [x0, y0, z0] = pts[0];
  const footHeight = plane.a * x0 + plane.b * y0 + plane.c;
  return { feet: pts, plane, footHeight, gap: footHeight - z0 };
}

/** The gap under foot 0 at angle θ. */
export function legGap(ground: Ground, theta: number, R: number): number {
  return restTable(ground, theta, R).gap;
}

/**
 * An angle in [0, 90°] where all four feet touch, by bisection on the gap,
 * with every bracket along the way.
 */
export function findLevelAngle(ground: Ground, R: number, steps = 40) {
  const g = (t: number) => legGap(ground, t, R);
  return bisection(g, 0, Math.PI / 2, steps);
}
