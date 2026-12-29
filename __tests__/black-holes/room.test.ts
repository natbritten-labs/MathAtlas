import { describe, expect, it } from 'vitest';
import { cameraFrame, pixelDirection, type Vec3 } from '@/lib/black-holes/raytrace';
import { DISK_IN, DISK_OUT, firstOnDisk } from '@/lib/black-holes/room';

const eye = cameraFrame({ r: 36, inclination: 1.43, azimuth: 0.5, yaw: 0, pitch: 0, fov: 0.72 });

/** The same ray in steps a hundred times smaller: how far out it first meets the disk, or null */
function slowly(pos: Vec3, dir: Vec3): number | null {
  const r0 = Math.hypot(...pos);
  const e1 = pos.map((v) => v / r0);
  const c = dir.reduce((sum, v, i) => sum + v * e1[i], 0);
  const across = dir.map((v, i) => v - c * e1[i]);
  const s = Math.hypot(...across);
  const h = 0.001;
  let u = 1 / r0;
  let du = (-u * Math.sqrt(1 - 2 / r0) * c) / s;
  let y = pos[1];
  for (let i = 1; i < 14000; i++) {
    const half = du + 0.5 * h * (3 * u * u - u);
    u += h * half;
    du = half + 0.5 * h * (3 * u * u - u);
    if (u <= 0 || u >= 0.5) return null;
    const next = Math.cos(i * h) * e1[1] + (Math.sin(i * h) * across[1]) / s;
    if (y * next < 0 && 1 / u >= DISK_IN && 1 / u <= DISK_OUT) return 1 / u;
    y = next;
  }
  return null;
}

describe('the black hole room', () => {
  it('meets the disk where a much finer calculation does', () => {
    let hits = 0;
    for (let x = 0; x < 48; x++) {
      for (let y = 0; y < 30; y++) {
        const dir = pixelDirection(eye, x, y, 48, 30);
        const known = slowly(eye.pos, dir);
        const found = firstOnDisk(eye, dir);
        // Right at an edge of the disk, a hair's breadth decides
        if (known === null || known < DISK_IN + 0.3 || known > DISK_OUT - 0.3) continue;
        hits++;
        expect(found).not.toBeNull();
        expect(found![1]).toBeCloseTo(0, 9);
        expect(Math.abs(Math.hypot(...found!) - known)).toBeLessThan(0.05);
      }
    }
    expect(hits).toBeGreaterThan(200);
  });

  it('follows straight lines when there is no mass', () => {
    const dir = pixelDirection(eye, 20, 20, 48, 30);
    const t = -eye.pos[1] / dir[1];
    const straight = eye.pos.map((v, i) => v + t * dir[i]);
    const found = firstOnDisk(eye, dir, 0)!;
    straight.forEach((v, i) => expect(found[i]).toBeCloseTo(v, 3));
  });
});
