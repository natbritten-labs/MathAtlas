/**
 * Peeling a ball of radius 1 in one long strip, and laying the strip on a table.
 *
 * The cut keeps exactly the same width everywhere. Take a small circle of angular radius rho round one pole and all
 * great circles that touch it. A curve that crosses all of them at right angles (an involute of the small circle)
 * comes back after each turn moved along by the length of the small circle, so width = 2 pi sin(rho). The same great
 * circles touch the opposite small circle too, so the strip runs from one little cap to the other and covers all the rest.
 *
 * A place on the strip is (phi, t): which great circle, and how far along it from the first small circle. The strip lies
 * between two lines of constant t + phi sin(rho), and the metric is du² + cos²(rho) sin²(t) dphi², with u = t + phi sin(rho).
 */
import { vec3, type Vec3 } from './types';

export interface Cut {
  width: number;
  /** Angular radius of the cap that is left at each pole */
  rho: number;
  /** The strip runs from phi = 0, at the lower pole, to here */
  end: number;
}

export function cutOrange(width: number): Cut {
  const rho = Math.asin(width / (2 * Math.PI));
  return { width, rho, end: (Math.PI + width) / Math.sin(rho) };
}

/** From where to where the strip reaches along great circle phi. At both ends it narrows to a point against the cap. */
export function reach(cut: Cut, phi: number): [number, number] {
  const middle = Math.PI + cut.width / 2 - phi * Math.sin(cut.rho);
  return [Math.max(0, middle - cut.width / 2), Math.min(Math.PI, middle + cut.width / 2)];
}

/** The line along the strip that keeps its length when the strip is pressed flat: its middle */
export function spine(cut: Cut, phi: number): number {
  const [low, high] = reach(cut, phi);
  return (low + high) / 2;
}

/** Point of the ball, the direction across the strip and the direction along it. The poles are at y = 1 and y = −1. */
export function onBall({ rho }: Cut, phi: number, t: number): { point: Vec3; across: Vec3; along: Vec3 } {
  const touch: Vec3 = { x: Math.sin(rho) * Math.cos(phi), y: Math.cos(rho), z: Math.sin(rho) * Math.sin(phi) };
  const east: Vec3 = { x: -Math.sin(phi), y: 0, z: Math.cos(phi) };
  const point = vec3.add(vec3.scale(touch, Math.cos(t)), vec3.scale(east, Math.sin(t)));
  const across = vec3.add(vec3.scale(touch, -Math.sin(t)), vec3.scale(east, Math.cos(t)));
  return { point, across, along: vec3.cross(across, point) };
}

/** Length of the strip's middle line, without the two narrowing ends. Along it cos(t) grows evenly with the length. */
export function stripLength({ width, rho }: Cut): number {
  return (2 * Math.cos(width / 2)) / Math.tan(rho);
}

/** By which part the peel is too short, `off` to the side of the middle line, for the flat place it is pressed into */
export function shortfall(middle: number, off: number): number {
  return 1 - Math.sin(middle + off) / (Math.sin(middle) + off * Math.cos(middle));
}

/**
 * The strip pressed flat. Every line across it stays straight and as long as it was, and the middle line keeps its
 * length and its geodesic curvature, which is cot(t). This leaves the edges too short: see `shortfall`.
 * Lines across are at evenly spaced phi; the place of (phi, t) on the table is (x, z) + (t + phi sin rho)(cos turn, sin turn).
 */
export function pressFlat(cut: Cut, count: number) {
  const x = new Float64Array(count), z = new Float64Array(count), turn = new Float64Array(count);
  const [c, s] = [Math.cos(cut.rho), Math.sin(cut.rho)];
  const fine = Math.max(1, Math.ceil(cut.end / count / 0.02));
  const step = cut.end / (count - 1) / fine;
  const rate = (phi: number, a: number) => {
    const t = spine(cut, phi);
    const speed = c * (Math.sin(t) - (t + phi * s) * Math.cos(t));
    return [speed * Math.sin(a), -speed * Math.cos(a), -c * Math.cos(t)];
  };
  for (let i = 1; i < count; i++) {
    let [px, pz, pa] = [x[i - 1], z[i - 1], turn[i - 1]];
    for (let j = 0; j < fine; j++) {
      const phi = ((i - 1) * fine + j) * step;
      const k1 = rate(phi, pa), k2 = rate(phi + step / 2, pa + (k1[2] * step) / 2);
      const k3 = rate(phi + step / 2, pa + (k2[2] * step) / 2), k4 = rate(phi + step, pa + k3[2] * step);
      px += (step * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])) / 6;
      pz += (step * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])) / 6;
      pa += (step * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2])) / 6;
    }
    x[i] = px; z[i] = pz; turn[i] = pa;
  }
  return { x, z, turn };
}
export type Pressed = ReturnType<typeof pressFlat>;

/** Where (phi, t) of the strip lies on the table, for line number i of `count` */
export function onTable(cut: Cut, flat: Pressed, i: number, t: number): [number, number] {
  const u = t + ((i * cut.end) / (flat.x.length - 1)) * Math.sin(cut.rho);
  return [flat.x[i] + u * Math.cos(flat.turn[i]), flat.z[i] + u * Math.sin(flat.turn[i])];
}

/** The triangle of shortest paths between three points of the unit ball: its angles, and how much more than 180° they make */
export function threadTriangle(corners: [Vec3, Vec3, Vec3]) {
  const angle = (at: Vec3, b: Vec3, c: Vec3) => {
    const [p, q] = [b, c].map((v) => vec3.normalize(vec3.sub(v, vec3.scale(at, vec3.dot(at, v)))));
    return Math.acos(Math.min(1, Math.max(-1, vec3.dot(p, q))));
  };
  const [a, b, c] = corners;
  const angles = [angle(a, b, c), angle(b, c, a), angle(c, a, b)];
  return { angles, excess: angles[0] + angles[1] + angles[2] - Math.PI };
}

/** A sheet rolled up with curvature `curl` along x: where the point at distance x from its middle line goes, across and up */
export function rollSheet(x: number, curl: number): [number, number] {
  if (Math.abs(curl) < 1e-6) return [x, (curl * x * x) / 2];
  return [Math.sin(curl * x) / curl, (1 - Math.cos(curl * x)) / curl];
}
