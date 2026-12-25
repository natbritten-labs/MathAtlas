/** Magnetic fields of currents: straight pieces, circular loops (exactly, by elliptic integrals) and coils. SI. */
import { MU0 } from './constants';
import { type V3, cross, dot, norm, sub } from './vec';

/** Field of a straight piece of wire from a to b carrying current I. `core` is the wire's radius. */
export function segmentField(a: V3, b: V3, I: number, p: V3, core = 1e-3): V3 {
  const r1 = sub(p, a);
  const r2 = sub(p, b);
  const l1 = norm(r1);
  const l2 = norm(r2);
  const L = norm(sub(b, a));
  if (L < 1e-12) return [0, 0, 0];
  const c = cross(r1, r2);
  const d2 = dot(c, c) / (L * L);
  // Inside the wire the field falls to zero at its middle.
  const soften = d2 < core * core ? d2 / (core * core) : 1;
  const den = l1 * l2 * (l1 * l2 + dot(r1, r2));
  if (!(den > 1e-30)) return [0, 0, 0];
  const s = ((MU0 * I) / (4 * Math.PI)) * ((l1 + l2) / den) * soften;
  return [c[0] * s, c[1] * s, c[2] * s];
}

export function wireField(points: readonly V3[], closed: boolean, I: number, p: V3, core = 1e-3): V3 {
  const B: V3 = [0, 0, 0];
  const n = points.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const s = segmentField(points[i], points[(i + 1) % n], I, p, core);
    B[0] += s[0];
    B[1] += s[1];
    B[2] += s[2];
  }
  return B;
}

/**
 * Coils cut through by the page, seen from the side. For a field along the axis one way (`along` > 0), the
 * current comes out of the page where the wire is a quarter turn anticlockwise from that way (`side` 1), and
 * goes in where it is a quarter turn clockwise (`side` −1). Positive means out.
 */
export const outOfPage = (side: 1 | -1, along: number) => side * along;

/** Complete elliptic integrals K and E of parameter m = k², by the arithmetic–geometric mean. */
export function ellipticKE(m: number): [number, number] {
  let a = 1;
  let b = Math.sqrt(1 - m);
  let sum = m / 2;
  let pow = 0.5;
  for (let i = 0; i < 30 && Math.abs(a - b) > 1e-16 * a; i++) {
    const c = (a - b) / 2;
    [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
    pow *= 2;
    sum += pow * c * c;
  }
  const K = Math.PI / (2 * a);
  return [K, K * (1 - sum)];
}

/** Field of a loop of radius a about the z axis in the plane z = 0: [B_ρ, B_z] at (ρ, z). */
export function loopField(a: number, I: number, rho: number, z: number): [number, number] {
  const k = MU0 * I;
  if (rho < 1e-9 * a) return [0, (k * a * a) / (2 * (a * a + z * z) ** 1.5)];
  const s2 = (a + rho) ** 2 + z * z;
  const d2 = Math.max(1e-12 * a * a, (a - rho) ** 2 + z * z);
  const [K, E] = ellipticKE(Math.min(1 - 1e-14, (4 * a * rho) / s2));
  const f = k / (2 * Math.PI * Math.sqrt(s2));
  return [f * (z / rho) * (-K + ((a * a + rho * rho + z * z) / d2) * E), f * (K + ((a * a - rho * rho - z * z) / d2) * E)];
}

/** Flux of that loop's field through a coaxial circle of radius b a distance d away, per ampere: Maxwell's mutual inductance, H. */
export function mutualInductance(a: number, b: number, d: number): number {
  if (a <= 0 || b <= 0) return 0;
  const m = Math.min(1 - 1e-12, (4 * a * b) / ((a + b) ** 2 + d * d));
  const k = Math.sqrt(m);
  const [K, E] = ellipticKE(m);
  return MU0 * Math.sqrt(a * b) * ((2 / k - k) * K - (2 / k) * E);
}

/** Self-inductance of a round loop of radius a in round wire of radius w, current on its surface. */
export const selfInductance = (a: number, w: number) => MU0 * a * (Math.log((8 * a) / w) - 2);

/** Follow a field in space with fourth-order Runge–Kutta steps of length h. */
export function traceLine3(f: (p: V3) => V3, start: V3, h: number, steps: number, stop?: (p: V3, i: number) => boolean): V3[] {
  const out: V3[] = [start];
  let p = start;
  const dir = (q: V3): V3 => {
    const b = f(q);
    const n = norm(b);
    return n > 0 ? [b[0] / n, b[1] / n, b[2] / n] : [0, 0, 0];
  };
  const go = (q: V3, d: V3, s: number): V3 => [q[0] + s * d[0], q[1] + s * d[1], q[2] + s * d[2]];
  for (let i = 0; i < steps; i++) {
    const k1 = dir(p);
    if (k1[0] === 0 && k1[1] === 0 && k1[2] === 0) break;
    const k2 = dir(go(p, k1, h / 2));
    const k3 = dir(go(p, k2, h / 2));
    const k4 = dir(go(p, k3, h));
    p = [p[0] + (h * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])) / 6, p[1] + (h * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])) / 6, p[2] + (h * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2])) / 6];
    out.push(p);
    if (stop?.(p, i)) break;
  }
  return out;
}
