/**
 * The field lines of a point charge moved in any way in space, drawn from its past. At time t a line is
 * the set of places r(τ) + (t − τ) n(τ): light that left the charge at each earlier moment τ, in a direction
 * n that belongs to the line. In the charge's own frame that direction stays put, so it is enough to carry
 * three axes along with the charge without turning them (Fermi–Walker transport). A line that starts along e
 * in that frame leaves along u + Σ eᵢ aᵢ, which is the aberration formula. Units with c = 1.
 */
import { add, dot, norm, scale, sub, type V3 } from './vec';

/** A vector in space and time: x, y, z, and then the time part */
type V4 = [number, number, number, number];

export interface Carried {
  t: number;
  /** Place, velocity and acceleration */
  r: V3;
  v: V3;
  a: V3;
  /** Velocity through space and time, (γv, γ) */
  u: V4;
  /** The three axes carried along with the charge */
  axes: [V4, V4, V4];
}

const rapid = (p: V3): V4 => [...p, Math.sqrt(1 + dot(p, p))];
/** Space minus time, so that u·u = −1 */
const product = (a: V4, b: V4) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] - a[3] * b[3];

export const atRest = (r: V3): Carried => ({
  t: 0, r, v: [0, 0, 0], a: [0, 0, 0], u: [0, 0, 0, 1], axes: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]],
});

/** Give the charge a new momentum (γv) over a time dt, and carry its axes along by the plain boost between the two velocities. */
export function carry(c: Carried, momentum: V3, dt: number): Carried {
  const u = rapid(momentum);
  const v = scale(momentum, 1 / u[3]);
  const both = u.map((x, i) => x + c.u[i]) as V4;
  const size = 1 - product(u, c.u);
  const axes = c.axes.map((e) => {
    // The boost that takes the old u to the new one, for a vector at right angles to the old u
    const k = product(e, u) / size;
    return e.map((x, i) => x + k * both[i]) as V4;
  }) as Carried['axes'];
  return { t: c.t + dt, r: add(c.r, scale(add(c.v, v), dt / 2)), v, a: scale(sub(v, c.v), 1 / dt), u, axes };
}

/** Follow a target with a spring that has no overshoot. The momentum is held in softly, so the speed stays below `cap`. */
export function chase(c: Carried, target: V3, stiffness: number, dt: number, cap: number): Carried {
  const p: V3 = [c.u[0], c.u[1], c.u[2]];
  const pull = sub(scale(sub(target, c.r), stiffness * stiffness), scale(p, 2 * stiffness));
  const next = add(p, scale(pull, dt));
  const top = cap / Math.sqrt(1 - cap * cap);
  const size = norm(next);
  return carry(c, size > 0 ? scale(next, (top * Math.tanh(size / top)) / size) : next, dt);
}

/** The direction in which light leaves the charge along the line that starts out along `e` in the charge's own frame */
export function sentAlong(c: Carried, e: V3): V3 {
  const k = [0, 1, 2].map((i) => c.u[i] + e[0] * c.axes[0][i] + e[1] * c.axes[1][i] + e[2] * c.axes[2][i]) as V3;
  return scale(k, 1 / norm(k));
}

/**
 * Directions for `rings` × `around` lines, each with the same share of the field: even steps in height cut a sphere into
 * equal areas. With `height` below 1, only the belt within that height of the middle is filled.
 */
export function evenRings(rings: number, around: number, height = 1): Float32Array {
  const out = new Float32Array(rings * around * 3);
  for (let i = 0; i < rings; i++) {
    const y = height * (1 - (2 * i + 1) / rings);
    const across = Math.sqrt(1 - y * y);
    for (let j = 0; j < around; j++) {
      const angle = (2 * Math.PI * (j + (i % 2) / 2)) / around;
      out.set([across * Math.cos(angle), y, across * Math.sin(angle)], 3 * (i * around + j));
    }
  }
  return out;
}

/** Directions for `count` lines spread evenly over a sphere with no rows to see: each a golden angle on from the last */
export function evenSpokes(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * i + 1) / count;
    const across = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    out.set([across * Math.cos(angle), y, across * Math.sin(angle)], 3 * i);
  }
  return out;
}
