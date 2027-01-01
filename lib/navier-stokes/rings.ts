/**
 * Vortex rings, by the law of Biot and Savart with a rounded core (Rosenhead 1930, Moore 1972):
 *   u(p) = Γ/4π ∮ dl × (p − l) / (|p − l|² + a²)^{3/2}.
 * The rounded kernel keeps the flow smooth everywhere and, since it is a curl, free of divergence. A thin
 * ring of radius R moves along its axis at Γ/(4πR) (ln(8R/a) − 1).
 *
 * Rings that share an axis stay round, and their flow has a closed form in complete elliptic integrals.
 * Any other curve is cut into short straight pieces, whose parts are added up.
 */

export type Vec3 = [number, number, number];

/** A ring round the x axis. Its circulation is positive if it moves towards greater x. */
export interface Ring { x: number; radius: number; circulation: number; core: number }

/** Complete elliptic integrals K and E of parameter m, by the arithmetic–geometric mean */
export function elliptic(m: number): { k: number; e: number } {
  let a = 1;
  let b = Math.sqrt(1 - m);
  let c2 = m / 2;
  let power = 0.5;
  for (let i = 0; i < 12 && Math.abs(a - b) > 1e-15; i++) {
    const c = (a - b) / 2;
    [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
    power *= 2;
    c2 += power * c * c;
  }
  const k = Math.PI / (2 * a);
  return { k, e: k * (1 - c2) };
}

/** The flow of a ring at a place `along` its axis from it and `out` from the axis: [along, outwards] */
export function ringFlow({ radius, circulation, core }: Omit<Ring, 'x'>, along: number, out: number): [number, number] {
  const d = along * along + out * out + radius * radius + core * core;
  const b = 2 * out * radius;
  const { k, e } = elliptic((2 * b) / (d + b));
  const root = Math.sqrt(d + b);
  // ∮ dθ (d − b cos θ)^{−3/2}, and the same with a cos θ on top
  const plain = (4 * e) / ((d - b) * root);
  const leaning = b < 1e-3 * d ? (1.5 * Math.PI * b) / d ** 2.5 : (d * plain - (4 * k) / root) / b;
  const scale = (circulation * radius) / (4 * Math.PI);
  return [scale * (radius * plain - out * leaning), scale * along * leaning];
}

/** The speed of a thin ring along its axis */
export const thinRingSpeed = ({ radius, circulation, core }: Omit<Ring, 'x'>) =>
  (circulation / (4 * Math.PI * radius)) * (Math.log((8 * radius) / core) - 1);

/** Rings on one axis carry each other and themselves. Their impulse, π Σ Γ R², never changes. */
export function carryRings(rings: readonly Ring[], dt: number, viscosity = 0): Ring[] {
  const change = (at: readonly Ring[]) => at.map((r) => {
    let along = 0;
    let out = 0;
    for (const s of at) {
      // The same rounding for both of a pair, so that what one gains the other loses
      const core = Math.sqrt((r.core * r.core + s.core * s.core) / 2);
      const u = ringFlow({ radius: s.radius, circulation: s.circulation, core }, r.x - s.x, r.radius);
      along += u[0];
      out += u[1];
    }
    return [along, out];
  });
  const moved = (by: number[][], h: number) => rings.map((r, i) => ({ ...r, x: r.x + h * by[i][0], radius: r.radius + h * by[i][1] }));
  const k1 = change(rings);
  const k2 = change(moved(k1, dt / 2));
  const k3 = change(moved(k2, dt / 2));
  const k4 = change(moved(k3, dt));
  return rings.map((r, i) => {
    const step = (j: number) => (dt / 6) * (k1[i][j] + 2 * k2[i][j] + 2 * k3[i][j] + k4[i][j]);
    // Friction widens the core
    return { ...r, x: r.x + step(0), radius: r.radius + step(1), core: Math.sqrt(r.core * r.core + 4 * viscosity * dt) };
  });
}

/** A closed curve in short pieces: the middle of each, and its length and direction */
export interface Curve { middles: Vec3[]; pieces: Vec3[] }

export function closedCurve(points: readonly Vec3[]): Curve {
  const middles: Vec3[] = [];
  const pieces: Vec3[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    middles.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]);
    pieces.push([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
  });
  return { middles, pieces };
}

/** Two directions square to `axis` and to each other, turning the right way round it */
export function across(axis: Vec3): [Vec3, Vec3] {
  const [x, y, z] = axis;
  const e: Vec3 = Math.abs(y) < 0.9 ? [-z, 0, x] : [0, z, -y];
  const l = Math.hypot(...e);
  const u: Vec3 = [e[0] / l, e[1] / l, e[2] / l];
  return [u, [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]]];
}

/** Points of a ring that moves along the unit vector `axis`. `uneven` stretches its radius a little at each angle. */
export function ringPoints(centre: Vec3, axis: Vec3, radius: number, count: number, uneven: (angle: number) => number = () => 0): Vec3[] {
  const [u, v] = across(axis);
  return Array.from({ length: count }, (_, i) => {
    const t = (2 * Math.PI * i) / count;
    const r = radius * (1 + uneven(t));
    const [c, s] = [r * Math.cos(t), r * Math.sin(t)];
    return [centre[0] + c * u[0] + s * v[0], centre[1] + c * u[1] + s * v[1], centre[2] + c * u[2] + s * v[2]];
  });
}

/** The flow round a curve at a place, with its circulation and its core */
export function curveFlow({ middles, pieces }: Curve, circulation: number, core: number, p: Vec3): Vec3 {
  const out: Vec3 = [0, 0, 0];
  middles.forEach((m, i) => {
    const [a, b, c] = pieces[i];
    const [x, y, z] = [p[0] - m[0], p[1] - m[1], p[2] - m[2]];
    const w = circulation / (4 * Math.PI * (x * x + y * y + z * z + core * core) ** 1.5);
    out[0] += w * (b * z - c * y);
    out[1] += w * (c * x - a * z);
    out[2] += w * (a * y - b * x);
  });
  return out;
}
