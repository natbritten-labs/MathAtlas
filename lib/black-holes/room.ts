import type { CameraFrame, Vec3 } from './raytrace';

/**
 * Light rays for the black hole room, traced backwards from the eye. The shader in
 * components/BlackHoles/Room/shader.ts follows the same steps for every pixel.
 *
 * As in ./raytrace.ts, u = 1/r obeys u″ = −u + 3mu² along a ray. A ray stays in one plane, and that plane
 * cuts the disk along a line, so the angles where a ray can meet the disk are known beforehand: they come
 * every half turn. That lets us take longer steps and still land on the disk accurately.
 */
export const ROOM_STEP = 0.1;
export const ROOM_STEPS = 140;
export const DISK_IN = 6;
export const DISK_OUT = 21;

/** Where the ray first meets the disk, or null. `mass` runs from 0 (flat space) to 1. */
export function firstOnDisk({ pos }: Pick<CameraFrame, 'pos'>, dir: Vec3, mass = 1): Vec3 | null {
  const r0 = Math.hypot(...pos);
  const e1 = pos.map((v) => v / r0) as Vec3;
  const c = dir[0] * e1[0] + dir[1] * e1[1] + dir[2] * e1[2];
  const across = dir.map((v, i) => v - c * e1[i]) as Vec3;
  const s = Math.hypot(...across);
  if (s < 1e-7) return null;
  const e2 = across.map((v) => v / s) as Vec3;
  let u = 1 / r0;
  let du = (-u * Math.sqrt(1 - (2 * mass) / r0) * c) / s;
  let next = Math.atan2(-e1[1], e2[1]);
  while (next <= 0) next += Math.PI;
  const pull = (v: number) => -v + 3 * mass * v * v;
  const h = ROOM_STEP;
  for (let i = 0; i < ROOM_STEPS; i++) {
    const a1 = pull(u);
    const a2 = pull(u + 0.5 * h * du);
    const a3 = pull(u + 0.5 * h * du + 0.25 * h * h * a1);
    const a4 = pull(u + h * du + 0.5 * h * h * a2);
    const nu = u + h * du + ((h * h) / 6) * (a1 + a2 + a3);
    const ndu = du + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    if ((i + 1) * h >= next) {
      const t = next / h - i;
      const at = u + t * (h * du + t * (3 * (nu - u) - h * (2 * du + ndu) + t * (2 * (u - nu) + h * (du + ndu))));
      if (at <= 0) return null;
      const r = 1 / at;
      if (r >= DISK_IN && r <= DISK_OUT) return e1.map((v, k) => (Math.cos(next) * v + Math.sin(next) * e2[k]) * r) as Vec3;
      next += Math.PI;
    }
    if (nu <= 0 || nu * mass >= 0.5) return null;
    u = nu;
    du = ndu;
  }
  return null;
}
