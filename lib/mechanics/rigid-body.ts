/**
 * Rigid bodies in three dimensions: the inertia tensor and its principal
 * axes, torque-free tumbling (Euler's equations with a quaternion for the
 * orientation), the polhodes, and the heavy symmetric top.
 *
 * Everything is stepped with the classical Runge–Kutta method and never
 * renormalised, so the conserved quantities are a genuine check.
 */
import { G_EARTH, rk4Step, type Derivative } from './integrators';
import { agm } from './oscillators';
import { type Vec3, add3, cross3, dot3, length3, scale3, sub3, unit3, vec3 } from './vec';

export type Mat3 = [[number, number, number], [number, number, number], [number, number, number]];
export type Triple = [number, number, number];
/** A unit quaternion (w, x, y, z). */
export type Quat = [number, number, number, number];

// ---------------------------------------------------------------------------
// The inertia tensor
// ---------------------------------------------------------------------------

export interface PointMass {
  m: number;
  r: Vec3;
}

export function centreOfMass(masses: readonly PointMass[]): Vec3 {
  let total = 0;
  let sum = vec3();
  for (const p of masses) {
    total += p.m;
    sum = add3(sum, scale3(p.r, p.m));
  }
  return total > 0 ? scale3(sum, 1 / total) : sum;
}

/** The inertia tensor Σm(r²δ − x x) of point masses about a point (their centre of mass by default). */
export function inertiaTensor(masses: readonly PointMass[], about: Vec3 = centreOfMass(masses)): Mat3 {
  let xx = 0;
  let yy = 0;
  let zz = 0;
  let xy = 0;
  let xz = 0;
  let yz = 0;
  for (const { m, r } of masses) {
    const { x, y, z } = sub3(r, about);
    xx += m * (y * y + z * z);
    yy += m * (x * x + z * z);
    zz += m * (x * x + y * y);
    xy -= m * x * y;
    xz -= m * x * z;
    yz -= m * y * z;
  }
  return [
    [xx, xy, xz],
    [xy, yy, yz],
    [xz, yz, zz],
  ];
}

/** Moments of a uniform rectangular block about its three edge directions, M(b² + c²)/12 and so on. */
export function blockMoments(mass: number, a: number, b: number, c: number): Triple {
  const k = mass / 12;
  return [k * (b * b + c * c), k * (a * a + c * c), k * (a * a + b * b)];
}

export function applyTensor(t: Mat3, v: Vec3): Vec3 {
  return {
    x: t[0][0] * v.x + t[0][1] * v.y + t[0][2] * v.z,
    y: t[1][0] * v.x + t[1][1] * v.y + t[1][2] * v.z,
    z: t[2][0] * v.x + t[2][1] * v.y + t[2][2] * v.z,
  };
}

/** Moment of inertia about the direction n: n · I n for the unit vector along n. */
export function momentAbout(t: Mat3, n: Vec3): number {
  const u = unit3(n);
  return dot3(u, applyTensor(t, u));
}

/** Angle between two vectors, in radians; accurate for small angles. */
export function angleBetween(a: Vec3, b: Vec3): number {
  return Math.atan2(length3(cross3(a, b)), dot3(a, b));
}

/** The torque ω × Iω a fixed axle must supply to keep a body turning steadily about it. */
export function bearingTorque(t: Mat3, omega: Vec3): Vec3 {
  return cross3(omega, applyTensor(t, omega));
}

export interface Principal {
  /** Principal moments in increasing order. */
  moments: Triple;
  /** The matching unit axes, a right-handed perpendicular set. */
  axes: [Vec3, Vec3, Vec3];
}

/** Principal moments and axes of a symmetric 3 × 3 tensor, by Jacobi rotations. */
export function principalAxes(tensor: Mat3): Principal {
  const a = tensor.map((row) => row.slice());
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 30; sweep++) {
    const off = a[0][1] ** 2 + a[0][2] ** 2 + a[1][2] ** 2;
    const scale = a[0][0] ** 2 + a[1][1] ** 2 + a[2][2] ** 2;
    if (off <= 1e-34 * scale || off === 0) break;
    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      if (a[p][q] === 0) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.hypot(theta, 1));
      const c = 1 / Math.hypot(t, 1);
      const s = t * c;
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k];
        const aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
        const vkp = v[k][p];
        const vkq = v[k][q];
        v[k][p] = c * vkp - s * vkq;
        v[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const order = [0, 1, 2].sort((i, j) => a[i][i] - a[j][j]);
  const axis = (i: number): Vec3 => {
    const u = unit3({ x: v[0][i], y: v[1][i], z: v[2][i] });
    // Choose the sign that makes the largest component positive, so the axes do not jump about.
    const big = [u.x, u.y, u.z].reduce((m, c) => (Math.abs(c) > Math.abs(m) + 1e-9 ? c : m), 0);
    return big < 0 ? scale3(u, -1) : u;
  };
  const e1 = axis(order[0]);
  const e2 = axis(order[1]);
  return {
    moments: [a[order[0]][order[0]], a[order[1]][order[1]], a[order[2]][order[2]]],
    axes: [e1, e2, cross3(e1, e2)],
  };
}

// ---------------------------------------------------------------------------
// Orientation
// ---------------------------------------------------------------------------

/** Turn a body vector into space coordinates with the body's orientation. */
export function rotateBy(q: ArrayLike<number>, v: Vec3): Vec3 {
  const u = { x: q[1], y: q[2], z: q[3] };
  const t = scale3(cross3(u, v), 2);
  return add3(v, add3(scale3(t, q[0]), cross3(u, t)));
}

/** The smallest rotation taking the direction `from` to the direction `to`. */
export function rotationBetween(from: Vec3, to: Vec3): Quat {
  const a = unit3(from);
  const b = unit3(to);
  const w = 1 + dot3(a, b);
  if (w < 1e-12) {
    const p = unit3(cross3(a, Math.abs(a.x) < 0.8 ? vec3(1, 0, 0) : vec3(0, 1, 0)));
    return [0, p.x, p.y, p.z];
  }
  const c = cross3(a, b);
  const n = Math.hypot(w, c.x, c.y, c.z);
  return [w / n, c.x / n, c.y / n, c.z / n];
}

// ---------------------------------------------------------------------------
// Torque-free rotation
// ---------------------------------------------------------------------------

/** [ω₁, ω₂, ω₃ in the body frame, then the orientation quaternion]. */
export type SpinState = number[];

/** Angular velocity of a state, in the body frame. */
export const bodyOmega = (y: ArrayLike<number>): Vec3 => ({ x: y[0], y: y[1], z: y[2] });

/** Angular momentum of a state, in the body frame. */
export const bodyMomentum = (I: Triple, y: ArrayLike<number>): Vec3 => ({ x: I[0] * y[0], y: I[1] * y[1], z: I[2] * y[2] });

/** Orientation quaternion of a state. */
export const orientation = (y: ArrayLike<number>): Quat => [y[3], y[4], y[5], y[6]];

/** Angular momentum of a state in the space frame, where it should never change. */
export const spaceMomentum = (I: Triple, y: ArrayLike<number>): Vec3 => rotateBy(orientation(y), bodyMomentum(I, y));

export function rotationalEnergy(I: Triple, w: Vec3): number {
  return 0.5 * (I[0] * w.x * w.x + I[1] * w.y * w.y + I[2] * w.z * w.z);
}

/**
 * Euler's equations I₁ω̇₁ = (I₂ − I₃)ω₂ω₃ (and cyclic) with the orientation.
 *
 * `loss` (in (kg·m²/s)⁻¹) is a simple model of a body that is not quite
 * rigid: the frame of the body slips round by a little extra rotation
 * loss·L × ω, which drains kinetic energy at the rate loss·|L × ω|² and
 * leaves the angular momentum in space exactly alone.
 */
export function freeBodyDerivative(I: Triple, loss = 0): Derivative {
  return (_t, y, out) => {
    const w = bodyOmega(y);
    const L = bodyMomentum(I, y);
    const turn = loss === 0 ? w : add3(w, scale3(cross3(L, w), loss));
    const rate = cross3(L, turn);
    out[0] = rate.x / I[0];
    out[1] = rate.y / I[1];
    out[2] = rate.z / I[2];
    out[3] = -0.5 * (y[4] * turn.x + y[5] * turn.y + y[6] * turn.z);
    out[4] = 0.5 * (y[3] * turn.x + y[5] * turn.z - y[6] * turn.y);
    out[5] = 0.5 * (y[3] * turn.y + y[6] * turn.x - y[4] * turn.z);
    out[6] = 0.5 * (y[3] * turn.z + y[4] * turn.y - y[5] * turn.x);
  };
}

/**
 * Spin a body at `spin` rad/s about an axis tilted `tilt` radians away from
 * principal axis `axis` (0, 1 or 2), oriented so that L points along +z in
 * space. The tilt leans towards axis 0, or towards axis 1 when spinning
 * about axis 0.
 */
export function spinAbout(I: Triple, axis: number, spin: number, tilt: number): SpinState {
  const w = [0, 0, 0];
  w[axis] = spin * Math.cos(tilt);
  w[axis === 0 ? 1 : 0] = spin * Math.sin(tilt);
  const L = { x: I[0] * w[0], y: I[1] * w[1], z: I[2] * w[2] };
  return [...w, ...rotationBetween(L, vec3(0, 0, 1))];
}

/**
 * The square of the growth rate of a small tilt away from a principal axis,
 * for a spin ω about it: ω²(Iᵢ − Iⱼ)(Iₖ − Iᵢ)/(IⱼIₖ). Positive means the
 * tilt grows exponentially, negative that it goes round at that rate.
 */
export function tiltGrowthSquared(I: Triple, axis: number, spin: number): number {
  const i = I[axis];
  const j = I[(axis + 1) % 3];
  const k = I[(axis + 2) % 3];
  return (spin * spin * (i - j) * (k - i)) / (j * k);
}

/**
 * Exact time between one flip and the next for a torque-free body with
 * I₁ ≤ I₂ ≤ I₃: half the period of ω₂, from its elliptic-function solution.
 * Infinite on the separatrix. When two moments are equal nothing flips, and
 * this is the time the slow, steady roll about the third axis takes to turn
 * the body half way round.
 */
export function flipInterval(I: Triple, w: Vec3): number {
  const [i1, i2, i3] = I;
  // L² − 2E I₁, 2E I₃ − L² and L² − 2E I₂, each written so that nothing cancels.
  const a = i2 * (i2 - i1) * w.y * w.y + i3 * (i3 - i1) * w.z * w.z;
  const b = i1 * (i3 - i1) * w.x * w.x + i2 * (i3 - i2) * w.y * w.y;
  const c = i3 * (i3 - i2) * w.z * w.z - i1 * (i2 - i1) * w.x * w.x;
  // Round axis 3 when c > 0, round axis 1 when c < 0; `strong` is the larger of the two products.
  const strong = c > 0 ? (i3 - i2) * a : (i2 - i1) * b;
  const complement = ((i3 - i1) * Math.abs(c)) / strong;
  if (!(complement > 0)) return Infinity;
  const rate = Math.sqrt(strong / (i1 * i2 * i3));
  const quarter = Math.PI / (2 * agm(1, Math.sqrt(complement)));
  return (2 * quarter) / rate;
}

/** The extra waiting time between flips for each factor of ten in the initial tilt: 2 ln 10 / λ. */
export function flipDelayPerDecade(I: Triple, spin: number): number {
  const growth = tiltGrowthSquared(I, 1, spin);
  return growth > 0 ? (2 * Math.LN10) / Math.sqrt(growth) : Infinity;
}

/** Measures times between flips: feed it the component of L along the watched axis at each time. */
export interface FlipWatch {
  t: number;
  previous: number;
  crossings: number[];
}

export const newFlipWatch = (component: number): FlipWatch => ({ t: 0, previous: component, crossings: [] });

/** Record a step; returns true when the axis has just turned over. */
export function watchFlip(watch: FlipWatch, h: number, component: number): boolean {
  const before = watch.previous;
  watch.t += h;
  watch.previous = component;
  if (before * component >= 0 || before === 0) return false;
  watch.crossings.push(watch.t - (h * component) / (component - before));
  if (watch.crossings.length > 20) watch.crossings.shift();
  return true;
}

/** The last measured time between flips, or null before two have happened. */
export function lastFlipInterval(watch: FlipWatch): number | null {
  const n = watch.crossings.length;
  return n < 2 ? null : watch.crossings[n - 1] - watch.crossings[n - 2];
}

/** Simulate a spin about the middle axis and time the gap between its first two flips (null if none by tMax). */
export function measureFlipInterval(I: Triple, spin: number, tilt: number, h: number, tMax: number): number | null {
  const f = freeBodyDerivative(I);
  let y = spinAbout(I, 1, spin, tilt);
  const watch = newFlipWatch(y[1]);
  while (watch.t < tMax) {
    y = rk4Step(f, 0, y, h);
    watchFlip(watch, h, y[1]);
    const gap = lastFlipInterval(watch);
    if (gap !== null) return gap;
  }
  return null;
}

/** The steady wobble of a body with two equal moments: its symmetry axis circles L at |L|/I⊥. */
export function symmetricWobbleRate(transverse: number, momentum: number): number {
  return momentum / transverse;
}

// ---------------------------------------------------------------------------
// Polhodes
// ---------------------------------------------------------------------------

/** The range of kinetic energy possible at angular momentum L: from L²/2I₃ to L²/2I₁. */
export function energyRange(I: Triple, L: number): [number, number] {
  return [(L * L) / (2 * I[2]), (L * L) / (2 * I[0])];
}

/** Which axis the polhode at this energy goes round: 0 (least moment), 2 (greatest) or 1 for the separatrix. */
export function polhodeAxis(I: Triple, L: number, energy: number): 0 | 1 | 2 {
  const cross = (L * L) / (2 * I[1]);
  if (Math.abs(energy - cross) < 1e-9 * cross) return 1;
  return energy > cross ? 0 : 2;
}

/**
 * The curve of constant energy on the sphere of constant |L| in the body
 * frame, as directions of L. `sign` picks one of the two opposite loops; on
 * the separatrix the two signs give two great circles.
 */
export function polhode(I: Triple, L: number, energy: number, sign: 1 | -1 = 1, n = 240): Vec3[] {
  const e = (2 * energy) / (L * L);
  const [a1, a2, a3] = [1 / I[0], 1 / I[1], 1 / I[2]];
  const out: Vec3[] = [];
  const axis = polhodeAxis(I, L, energy);
  for (let i = 0; i <= n; i++) {
    const s = (2 * Math.PI * i) / n;
    const c = Math.cos(s);
    const d = Math.sin(s);
    if (axis === 1) {
      // l₁²(a₁ − a₂) = l₃²(a₂ − a₃): two planes through the middle axis.
      const p = unit3(vec3(Math.sqrt(Math.max(0, a2 - a3)), 0, sign * Math.sqrt(Math.max(0, a1 - a2))));
      out.push(vec3(p.x * d, c, p.z * d));
    } else if (axis === 0) {
      const gap = Math.max(0, a1 - e);
      const y = Math.sqrt(gap / (a1 - a2)) * c;
      const z = Math.sqrt(gap / (a1 - a3)) * d;
      out.push(vec3(sign * Math.sqrt(Math.max(0, 1 - y * y - z * z)), y, z));
    } else {
      const gap = Math.max(0, e - a3);
      const x = Math.sqrt(gap / (a1 - a3)) * c;
      const y = Math.sqrt(gap / (a2 - a3)) * d;
      out.push(vec3(x, y, sign * Math.sqrt(Math.max(0, 1 - x * x - y * y))));
    }
  }
  return out;
}

/** A tumbling state with the given |L| and energy, on its polhode, with L along +z in space. */
export function stateOnPolhode(I: Triple, L: number, energy: number, sign: 1 | -1 = 1): SpinState {
  const curve = polhode(I, L, energy, sign, 8);
  const l = scale3(curve[1], L);
  return [l.x / I[0], l.y / I[1], l.z / I[2], ...rotationBetween(l, vec3(0, 0, 1))];
}

// ---------------------------------------------------------------------------
// The heavy symmetric top
// ---------------------------------------------------------------------------

/** A symmetric top with a fixed pivot on its axis. */
export interface Top {
  mass: number;
  /** Pivot to centre of mass, m. */
  distance: number;
  /** Moment about the axle. */
  axial: number;
  /** Moment about any line through the pivot at right angles to the axle. */
  transverse: number;
  g: number;
}

/** A uniform disc of the given radius on a light axle. */
export function discTop(mass: number, radius: number, distance: number, g = G_EARTH): Top {
  const axial = 0.5 * mass * radius * radius;
  return { mass, distance, axial, transverse: axial / 2 + mass * distance * distance, g };
}

/** A wheel with all its mass in the rim. */
export function wheelTop(mass: number, radius: number, distance: number, g = G_EARTH): Top {
  const axial = mass * radius * radius;
  return { mass, distance, axial, transverse: axial / 2 + mass * distance * distance, g };
}

/** Friction at the pivot and in the air. */
export interface TopFriction {
  /** Sliding friction × radius of the rounded tip, as a fraction of mgl. */
  tip: number;
  /** Drag on the spin, as a rate in 1/s. */
  drag: number;
  /** Drag on the tipping of the axle, as a rate in 1/s. */
  tipping: number;
}

/**
 * [axis nx, ny, nz, L about the pivot Lx, Ly, Lz, drawing angle χ], in the
 * space frame with z up. Written this way there is no special case when the
 * top is upright, and the fast spin itself never has to be resolved.
 */
export type TopState = number[];

export const topAxis = (y: ArrayLike<number>): Vec3 => ({ x: y[0], y: y[1], z: y[2] });
export const topMomentum = (y: ArrayLike<number>): Vec3 => ({ x: y[3], y: y[4], z: y[5] });
export const topTilt = (y: ArrayLike<number>): number => Math.atan2(Math.hypot(y[0], y[1]), y[2]);

/** The torque of the weight about the pivot, l n × (−mg ẑ). */
export function topTorque(top: Top, y: ArrayLike<number>): Vec3 {
  const k = top.mass * top.g * top.distance;
  return { x: -k * y[1], y: k * y[0], z: 0 };
}

/** Angular velocity in the space frame. */
export function topOmega(top: Top, y: ArrayLike<number>): Vec3 {
  const n = topAxis(y);
  const L = topMomentum(y);
  const along = dot3(L, n);
  return add3(scale3(sub3(L, scale3(n, along)), 1 / top.transverse), scale3(n, along / top.axial));
}

/** Slip rate, rad/s, below which rubbing at the tip fades out instead of keeping its full size. */
const TIP_SOFTENING = 3;

export function topDerivative(top: Top, friction?: TopFriction): Derivative {
  return (_t, y, out) => {
    const w = topOmega(top, y);
    const n = topAxis(y);
    const rate = cross3(w, n);
    let torque = topTorque(top, y);
    if (friction) {
      // Rubbing of a rounded tip: a torque against the horizontal part of ω, softened where that is tiny.
      const size = friction.tip * top.mass * top.g * top.distance;
      const slip = Math.hypot(w.x, w.y, TIP_SOFTENING);
      torque = add3(torque, { x: (-size * w.x) / slip, y: (-size * w.y) / slip, z: 0 });
      // Air drag, on the spin about the axle and on the tipping of the axle.
      const across = cross3(n, rate);
      torque = add3(torque, scale3(n, -friction.drag * top.axial * dot3(w, n)));
      torque = add3(torque, scale3(across, -friction.tipping * top.transverse));
    }
    out[0] = rate.x;
    out[1] = rate.y;
    out[2] = rate.z;
    out[3] = torque.x;
    out[4] = torque.y;
    out[5] = torque.z;
    const swing = (n.x * rate.y - n.y * rate.x) / Math.max(1e-3, 1 + n.z);
    out[6] = dot3(w, n) + swing;
  };
}

/**
 * Release a top leaning `theta` from the vertical (towards +x), spinning at
 * `spin` rad/s about its axle, with its axis already circling the vertical
 * at `precession` rad/s.
 */
export function releaseTop(top: Top, theta: number, spin: number, precession = 0): TopState {
  const n = vec3(Math.sin(theta), 0, Math.cos(theta));
  const swing = vec3(0, precession * Math.sin(theta), 0);
  const L = add3(scale3(n, top.axial * spin), scale3(cross3(n, swing), top.transverse));
  return [n.x, n.y, n.z, L.x, L.y, L.z, 0];
}

/** The three conserved quantities of a frictionless top. */
export function topConserved(top: Top, y: ArrayLike<number>): { energy: number; vertical: number; axial: number } {
  const n = topAxis(y);
  const L = topMomentum(y);
  const axial = dot3(L, n);
  const across = dot3(L, L) - axial * axial;
  return {
    energy: across / (2 * top.transverse) + (axial * axial) / (2 * top.axial) + top.mass * top.g * top.distance * n.z,
    vertical: L.z,
    axial,
  };
}

/** The fast-top precession rate mgl/(Iω). */
export function fastPrecession(top: Top, spin: number): number {
  return (top.mass * top.g * top.distance) / (top.axial * spin);
}

/** Precession rate of a gyroscope whose angular momentum L is at an angle to the torque’s fixed direction: τ/(L sin θ). */
export function gyroscopeRate(torque: number, momentum: number, theta = Math.PI / 2): number {
  return torque / (momentum * Math.sin(theta));
}

/**
 * The slower rate at which the top can circle at a steady tilt, the root of
 * I₁cos θ Ω² − I₃ωΩ + mgl = 0; null when the spin is too slow for any.
 */
export function steadyPrecession(top: Top, theta: number, spin: number): number | null {
  const a = top.transverse * Math.cos(theta);
  const b = top.axial * spin;
  const c = top.mass * top.g * top.distance;
  const disc = b * b - 4 * a * c;
  if (disc < 0 || b === 0) return null;
  return (2 * c) / (b + Math.sign(b) * Math.sqrt(disc));
}

/** The slowest spin at which an upright top stands stably: I₃ω = 2√(I₁ mgl). */
export function sleepingSpin(top: Top): number {
  return (2 * Math.sqrt(top.transverse * top.mass * top.g * top.distance)) / top.axial;
}

/**
 * The least and greatest tilt the axis can reach, from the energy and the
 * two conserved angular momenta: the values of u = cos θ where
 * (1 − u²)·2I₁(E − mgl u) = (L_z − L₃u)².
 */
export function nutationLimits(top: Top, y: ArrayLike<number>): [number, number] {
  const { energy, vertical, axial } = topConserved(top, y);
  const k = 2 * top.transverse;
  const e = k * (energy - (axial * axial) / (2 * top.axial));
  const m = k * top.mass * top.g * top.distance;
  if (m === 0) return [topTilt(y), topTilt(y)];
  // m u³ − (e + L₃²)u² + (2L_zL₃ − m)u + (e − L_z²), divided by m.
  const b = -(e + axial * axial) / m;
  const c = (2 * vertical * axial - m) / m;
  const d = (e - vertical * vertical) / m;
  const p = c - (b * b) / 3;
  const q = (2 * b * b * b) / 27 - (b * c) / 3 + d;
  const r = Math.sqrt(Math.max(0, -p / 3));
  const angle = r === 0 ? 0 : Math.acos(Math.max(-1, Math.min(1, -q / (2 * r * r * r)))) / 3;
  const roots = [0, 1, 2].map((i) => 2 * r * Math.cos(angle - (2 * Math.PI * i) / 3) - b / 3).sort((x, z) => x - z);
  const toAngle = (u: number) => Math.acos(Math.max(-1, Math.min(1, u)));
  return [toAngle(roots[1]), toAngle(roots[0])];
}

/** Times the circling of a top’s axis and records the range of its tilt. */
export interface TopWatch {
  t: number;
  /** Total azimuth turned, rad. */
  azimuth: number;
  minTilt: number;
  maxTilt: number;
  /** Times and azimuths when the axis was at its highest, for averaging over whole nods. */
  peaks: [number, number][];
  tilts: [number, number];
}

export function newTopWatch(y: ArrayLike<number>): TopWatch {
  const tilt = topTilt(y);
  return { t: 0, azimuth: 0, minTilt: tilt, maxTilt: tilt, peaks: [], tilts: [tilt, tilt] };
}

export function watchTop(watch: TopWatch, before: ArrayLike<number>, after: ArrayLike<number>, h: number): void {
  watch.t += h;
  const turn = Math.atan2(before[0] * after[1] - before[1] * after[0], before[0] * after[0] + before[1] * after[1]);
  watch.azimuth += turn;
  const tilt = topTilt(after);
  const [a, b] = watch.tilts;
  if (b < a - 1e-12 && tilt > b + 1e-12) {
    watch.peaks.push([watch.t - h, watch.azimuth - turn]);
    if (watch.peaks.length > 12) watch.peaks.shift();
  }
  watch.tilts = [b, tilt];
  watch.minTilt = Math.min(watch.minTilt, tilt);
  watch.maxTilt = Math.max(watch.maxTilt, tilt);
}

/** Mean precession rate, over whole nods if the axis is nodding; null before there is anything to average. */
export function measuredPrecession(watch: TopWatch): number | null {
  const n = watch.peaks.length;
  if (n >= 2) return (watch.peaks[n - 1][1] - watch.peaks[0][1]) / (watch.peaks[n - 1][0] - watch.peaks[0][0]);
  return watch.t > 0.2 ? watch.azimuth / watch.t : null;
}
