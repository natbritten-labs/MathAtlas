/**
 * Ribbons tied to a globe that turns for ever (the belt trick, or Dirac's plate trick).
 *
 * Space is cut into thin spherical shells. At every moment each shell is turned rigidly, by a rotation that changes
 * smoothly from shell to shell. The outermost shell never moves and the innermost turns with the globe, so a ribbon
 * runs from one to the other without tearing. Two ribbons that start apart stay apart, because a rigid turn cannot
 * bring two points of one shell together, and points of different shells are never at the same distance from the centre.
 */

export type Vec3 = readonly [number, number, number];
/** A unit quaternion w + xi + yj + zk, as in the module's lesson on SU(2) */
export type Quat = readonly [number, number, number, number];

/** Shells up to `inner` turn with the globe, and shells from `still` outwards never move. Ribbons run from the globe's rim to the posts. */
export const SHELLS = { globe: 0.62, rim: 0.625, inner: 0.8, still: 3.5, post: 4.3 };
/** How high the ribbons are tied to the posts, above the middle of the globe */
export const TIE = 0.95;

export const multiply = (a: Quat, b: Quat): Quat => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];

/** The turn by `angle` about a unit axis. Adding a full turn to the angle changes the sign, though the rotation is the same. */
export const turnAbout = (axis: Vec3, angle: number): Quat => {
  const s = Math.sin(angle / 2);
  return [Math.cos(angle / 2), axis[0] * s, axis[1] * s, axis[2] * s];
};

export function rotate(q: Quat, v: Vec3): Vec3 {
  const [w, x, y, z] = q;
  const [a, b, c] = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
}

/** How much of the globe's turn reaches a shell: all of it at the globe and none at the posts. Even steps in r would crowd the turning near the globe. */
function share(r: number): number {
  const x = Math.min(1, Math.max(0, Math.log(r / SHELLS.inner) / Math.log(SHELLS.still / SHELLS.inner)));
  return 1 - x * x * (3 - 2 * x);
}

export interface Motion {
  /** How far the globe has turned about `axis`, in radians */
  angle: number;
  axis: Vec3;
  /** A unit vector at right angles to the axis, towards which the ribbons are passed */
  aside: Vec3;
  /**
   * `free`: the belt trick, back where it began at every second turn.
   * A number: wound the ordinary way, and then passed round the globe by that much, from 0 to 1. At 1, two turns have come undone.
   */
  way: 'free' | number;
}

/**
 * The turn of the shell at radius r: half the angle about the axis, after half the angle about a second axis.
 * Where the two axes agree they make the full turn, and where they are opposite they make none. In between lies
 * the shrinking of the double turn to nothing.
 */
export function shellTurn(r: number, { angle, axis, aside, way }: Motion): Quat {
  const s = share(r);
  const [half, lean] = way === 'free' ? [angle / 2, Math.PI * (1 - s)] : [(angle * s) / 2, Math.PI * way];
  const [c, d] = [Math.cos(lean), Math.sin(lean)];
  const second: Vec3 = [c * axis[0] + d * aside[0], c * axis[1] + d * aside[1], c * axis[2] + d * aside[2]];
  return multiply(turnAbout(axis, half), turnAbout(second, half));
}

/** Half the width of a ribbon, measured along its shell. It narrows to its ties. */
export function halfWidth(r: number, width: number): number {
  const rise = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (r - a) / (b - a))); return t * t * (3 - 2 * t); };
  return (width / 2) * (0.5 + 0.5 * rise(SHELLS.rim, 1.5)) * (1 - 0.8 * rise(3.3, SHELLS.post));
}

/** Where a hanging ribbon is at rest. `across` runs from −1 to 1 over its width. The result is at distance r from the centre. */
export function restPoint(bearing: number, r: number, across: number, width: number): Vec3 {
  const t = Math.max(0, (r - SHELLS.rim) / (SHELLS.post - SHELLS.rim));
  const rise = Math.asin((TIE * t * Math.sqrt(t)) / r);
  const a = (across * halfWidth(r, width)) / r;
  // Along the ribbon, and level across it
  const out = Math.cos(a);
  const flat = Math.cos(rise) * out;
  return [
    r * (flat * Math.cos(bearing) - Math.sin(a) * Math.sin(bearing)),
    r * Math.sin(rise) * out,
    r * (flat * Math.sin(bearing) + Math.sin(a) * Math.cos(bearing)),
  ];
}

export const ribbonPoint = (bearing: number, r: number, across: number, width: number, motion: Motion): Vec3 =>
  rotate(shellTurn(r, motion), restPoint(bearing, r, across, width));
