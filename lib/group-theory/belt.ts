/**
 * The belt trick. A box hangs in the middle of a room on ribbons. How the ribbons are twisted is a path
 * of turns, from no turn at all at the wall to the turn the box has made. Kept as unit quaternions, the
 * path remembers one bit more than the box does: whether it ends at q or at −q.
 *
 * Turns are about axes painted on the box, so doing i and then j is the quaternion product ij.
 */
export type Quat = readonly [number, number, number, number];
export const times = (a: Quat, b: Quat): Quat => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const dot = (a: Quat, b: Quat) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
const unit = (q: Quat): Quat => {
  const l = Math.hypot(...q) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
/** Turn a vector. */
export function carry(q: Quat, v: readonly [number, number, number]): [number, number, number] {
  const [w, x, y, z] = q;
  const [a, b, c] = v;
  const [tx, ty, tz] = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)];
  return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
}
/** A turn about axis 0, 1 or 2 of the box by an angle. */
export const spin = (axis: number, angle: number): Quat => [Math.cos(angle / 2), axis === 0 ? Math.sin(angle / 2) : 0, axis === 1 ? Math.sin(angle / 2) : 0, axis === 2 ? Math.sin(angle / 2) : 0];

export const LINKS = 56;
export const straight = (): Quat[] => Array.from({ length: LINKS + 1 }, () => [1, 0, 0, 0] as Quat);
/** The ribbons once the box has turned by a further angle; the turn is spread along them. */
export const twist = (path: readonly Quat[], axis: number, angle: number): Quat[] => path.map((q, i) => {
  const t = i / LINKS;
  return times(q, spin(axis, angle * t * t * (3 - 2 * t)));
});

/**
 * Let the ribbons shake themselves out: every link moves to halfway between its neighbours, with the
 * wall and the box held. A small push keeps the path from balancing on a longest route. Changes the path
 * in place, and returns how much slack is left: the length of the path beyond the shortest one with its ends.
 */
export function relax(path: Quat[], rounds: number): number {
  let strength = 0;
  for (let r = 0; r < rounds; r++) {
    if (r % 26 === 0) strength = 2e-4 * Math.min(1, slack(path));
    for (const start of [1, 2]) for (let i = start; i < LINKS; i += 2) {
      const [a, b] = [path[i - 1], path[i + 1]];
      const push = strength * Math.sin((Math.PI * i) / LINKS);
      path[i] = unit([a[0] + b[0], a[1] + b[1] + push, a[2] + b[2] + 0.7 * push, a[3] + b[3] - 0.4 * push]);
    }
  }
  return slack(path);
}
const angle = (a: Quat, b: Quat) => 2 * Math.asin(Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]) / 2));
/** In radians of turning. */
export const slack = (path: readonly Quat[]) => 2 * (path.slice(1).reduce((s, q, i) => s + angle(path[i], q), 0) - angle(path[0], path[LINKS]));

/** Which of 1, −1, i, −i, j, −j, k, −k (in that order) a path ends at, if any. */
export function endsAt(path: readonly Quat[]): number {
  const q = path[LINKS];
  for (let k = 0; k < 4; k++) if (Math.abs(q[k]) > 0.999) return 2 * k + (q[k] < 0 ? 1 : 0);
  return -1;
}
