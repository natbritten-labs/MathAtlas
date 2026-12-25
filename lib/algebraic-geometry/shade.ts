import type { Vec3 } from './surface';

/** Colours of the two sides of a surface, in linear light. */
export interface Look {
  outside: Vec3;
  inside: Vec3;
}
export const VIOLET_LOOK: Look = { outside: [0.42, 0.3, 0.86], inside: [0.95, 0.55, 0.16] };
/** Directions of the main light and the fill, in the viewer's frame: right, up, towards the eye. */
export const LIGHTS: [Vec3, Vec3] = [[-0.45, 0.65, 0.62], [0.75, -0.1, 0.55]];

/** One lit colour, 0 to 255, for the processor renderer. It follows the shader. */
export function lit(base: Vec3, n: Vec3, eye: Vec3): Vec3 {
  const [k, f] = LIGHTS;
  const d = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const key = Math.max(0, d(n, k));
  const fill = Math.max(0, d(n, f));
  const h: Vec3 = [k[0] + eye[0], k[1] + eye[1], k[2] + eye[2]];
  const l = Math.hypot(...h) || 1;
  const spec = Math.max(0, d(n, h) / l) ** 48;
  const rim = (1 - Math.max(0, d(n, eye))) ** 3;
  return base.map((c) => 255 * Math.min(1, Math.max(0, c * (0.16 + 0.95 * key + 0.28 * fill) + 0.45 * spec + 0.16 * rim)) ** (1 / 2.2)) as Vec3;
}
