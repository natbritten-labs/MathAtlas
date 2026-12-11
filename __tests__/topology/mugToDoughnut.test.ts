import { describe, expect, it } from 'vitest';
import { CORE_RADIUS, mugCore, mugShape, mugSurface, radius, shear, shearSlope } from '@/lib/topology/mugToDoughnut';

const TIMES = [0, 0.1, 0.2, 0.35, 0.5, 0.7, 0.9, 1];

describe('the mug-to-doughnut family', () => {
  it('keeps every cross-section star-shaped and clear of the axis, so every surface is an embedded torus', () => {
    for (const t of TIMES) {
      const shape = mugShape(t);
      for (let i = 0; i < 120; i++)
        for (let j = 0; j < 60; j++) {
          const u = (2 * Math.PI * i) / 120;
          const v = (2 * Math.PI * j) / 60;
          const rho = radius(u, v, shape);
          expect(rho).toBeGreaterThan(0);
          expect(CORE_RADIUS + rho * Math.cos(v)).toBeGreaterThan(0);
        }
    }
  });

  it('presses the cavity in with a shear that is increasing on every vertical line', () => {
    for (const t of TIMES) {
      const shape = mugShape(t);
      expect(shearSlope(shape)).toBeLessThan(1);
      // Check monotonicity directly on a few vertical lines through the cup.
      for (const x of [-1, -0.8, -0.6]) {
        let prev = -Infinity;
        for (let k = 0; k <= 400; k++) {
          const z = -1.5 + (3 * k) / 400;
          const out = shear([x, 0, z], shape)[2];
          expect(out).toBeGreaterThan(prev);
          prev = out;
        }
      }
    }
  });

  it('starts as a mug with a deep cavity and ends as a round torus', () => {
    const mug = mugShape(0);
    expect(mug.cavity).toBeGreaterThan(mug.bodyHalfHeight);
    // The core leaves the body exactly at the rim's corner.
    expect(mug.bodyHalfHeight ** 2 + (CORE_RADIUS - mug.bodyRadius) ** 2).toBeCloseTo(CORE_RADIUS ** 2, 12);
    const f = mugSurface(1);
    for (let k = 0; k < 50; k++) {
      const [x, y, z] = f(k / 50, (k * 7) / 50);
      // Distance from the core circle (in the plane of x and the up axis y) is the tube radius.
      const d = Math.hypot(Math.hypot(x, y) - CORE_RADIUS, z);
      expect(d).toBeCloseTo(mugShape(1).tube, 6);
    }
  });

  it('gives finite points everywhere and carries the core loop through the handle', () => {
    for (const t of TIMES) {
      const f = mugSurface(t);
      for (let k = 0; k <= 40; k++) for (const p of f(k / 40, (k % 9) / 9)) expect(Number.isFinite(p)).toBe(true);
      expect(mugCore(t).length).toBe(129);
    }
  });
});
