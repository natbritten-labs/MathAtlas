/**
 * Unit quaternions as turns of space. A turn carries v to q v q⁻¹, so doing p first and then q is the
 * product qp: the later turn stands on the left. q and −q are the same turn.
 */
import { carry, times, type Quat } from '@/lib/group-theory/belt';

export { carry, times, type Quat };
export type Vec3 = readonly [number, number, number];
export const ONE: Quat = [1, 0, 0, 0];
export const conj = (q: Quat): Quat => [q[0], -q[1], -q[2], -q[3]];
export const negate = (q: Quat): Quat => [-q[0], -q[1], -q[2], -q[3]];
export const dotQ = (a: Quat, b: Quat): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export const lengthQ = (q: Quat): number => Math.hypot(q[0], q[1], q[2], q[3]);
export function unitQ(q: Quat): Quat {
  const l = lengthQ(q);
  return l > 0 ? [q[0] / l, q[1] / l, q[2] / l, q[3] / l] : ONE;
}
export function turn(axis: Vec3, angle: number): Quat {
  const l = Math.hypot(...axis) || 1;
  const s = Math.sin(angle / 2) / l;
  return [Math.cos(angle / 2), s * axis[0], s * axis[1], s * axis[2]];
}
/** Angle in [0, π] and axis of the turn that q stands for. */
export function axisAngle(q: Quat): { axis: Vec3; angle: number } {
  const p = q[0] < 0 ? negate(q) : q;
  const s = Math.hypot(p[1], p[2], p[3]);
  if (s < 1e-9) return { axis: [0, 0, 1], angle: 0 };
  return { axis: [p[1] / s, p[2] / s, p[3] / s], angle: 2 * Math.atan2(s, p[0]) };
}
/** The angle of the turn that takes orientation a to orientation b. */
export const between = (a: Quat, b: Quat): number => axisAngle(times(b, conj(a))).angle;
/** The steady shortest turn from a to b. */
export function slerp(a: Quat, b: Quat, t: number): Quat {
  let d = dotQ(a, b);
  const c = d < 0 ? negate(b) : b;
  d = Math.min(1, Math.abs(d));
  if (d > 0.99999) return unitQ([0, 1, 2, 3].map((i) => a[i] + t * (c[i] - a[i])) as unknown as Quat);
  const w = Math.acos(d);
  const [s, u] = [Math.sin((1 - t) * w) / Math.sin(w), Math.sin(t * w) / Math.sin(w)];
  return [0, 1, 2, 3].map((i) => s * a[i] + u * c[i]) as unknown as Quat;
}

/** Heading about the upright axis y, then pitch about the wing axis x, then roll about the nose axis z. */
export interface Dials { yaw: number; pitch: number; roll: number }
const [X, Y, Z]: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Gimbal rings: the outer ring turns by the heading and carries the middle one, which carries the inner one. */
export const fromDials = ({ yaw, pitch, roll }: Dials): Quat => times(times(turn(Y, yaw), turn(X, pitch)), turn(Z, roll));
export function toDials(q: Quat): Dials {
  const f = carry(q, Z);
  const pitch = Math.asin(Math.max(-1, Math.min(1, -f[1])));
  if (Math.abs(f[1]) > 1 - 1e-9) {
    // Locked: heading and roll turn about the same axis, so all of it is called heading.
    const r = carry(q, X);
    return { yaw: Math.atan2(-r[2], r[0]), pitch, roll: 0 };
  }
  const yaw = Math.atan2(f[0], f[2]);
  const rest = times(conj(times(turn(Y, yaw), turn(X, pitch))), q);
  return { yaw, pitch, roll: wrap(2 * Math.atan2(rest[3], rest[0])) };
}
export const wrap = (a: number): number => {
  const t = (a + Math.PI) % (2 * Math.PI);
  return (t < 0 ? t + 2 * Math.PI : t) - Math.PI;
};
/** The three axes that the rings turn about, as they stand now, and the volume they span: 0 when two of them agree. */
export function ringAxes({ yaw, pitch }: Dials): { axes: [Vec3, Vec3, Vec3]; volume: number } {
  const axes: [Vec3, Vec3, Vec3] = [Y, carry(turn(Y, yaw), X), carry(times(turn(Y, yaw), turn(X, pitch)), Z)];
  const [a, b, c] = axes;
  const volume = Math.abs(a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]));
  return { axes, volume };
}

/**
 * The belt. Link s (0 at the wall, 1 at the buckle) has been turned by belt(s, h). At h = 0 the belt holds two
 * full turns about z; as h runs to 1 the loop in the unit quaternions slides off, with both ends held at 1.
 *
 * For the loop q(s) = cos 2πs + k sin 2πs, tilt the great circle until it shrinks to a point: the circle is cut
 * out of the sphere by a plane through 1, and the plane is swung until it only touches.
 */
export function beltLoop(s: number, h: number): Quat {
  const a = 2 * Math.PI * s;
  const c = (Math.PI / 2) * Math.max(0, Math.min(1, h));
  // Plane circle through 1 with centre sin²(c)·1 + sin c cos c·j and radius cos c.
  const [sc, cc] = [Math.sin(c), Math.cos(c)];
  const m: Quat = [sc * sc, 0, sc * cc, 0];
  const u: Quat = [cc, 0, -sc, 0];
  return [
    m[0] + cc * (Math.cos(a) * u[0]),
    0,
    m[2] + cc * (Math.cos(a) * u[2]),
    cc * Math.sin(a),
  ];
}
/** The path of a belt with a twist of `turns` full turns, straight about z. */
export const beltTwist = (s: number, turns: number): Quat => turn(Z, 2 * Math.PI * turns * s);
/** A unit quaternion seen in ordinary space: the ball whose centre is 1 and whose skin holds the half turns and, beyond, −1 at infinity. */
export function shadow(q: Quat): Vec3 {
  const d = 1 + q[0];
  return d < 1e-6 ? [q[1] * 1e6, q[2] * 1e6, q[3] * 1e6] : [q[1] / d, q[2] / d, q[3] / d];
}
