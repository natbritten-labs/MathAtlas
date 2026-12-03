import { describe, it, expect } from 'vitest';
import {
  contourLevels,
  electricField,
  fieldLineSegments,
  sampleRealPotential,
  type Charge,
  type Grid,
} from '@/lib/complex/electrostatics';

const grid = (half: number, n: number): Grid => ({ x0: -half, y0: -half, h: (2 * half) / (n - 1), nx: n, ny: n });

function segments(flat: number[]) {
  const out: [number, number, number, number][] = [];
  for (let k = 0; k < flat.length; k += 4) out.push([flat[k], flat[k + 1], flat[k + 2], flat[k + 3]]);
  return out;
}

describe('contourLevels (marching squares)', () => {
  it('traces circles for x² + y²', () => {
    const g = grid(2, 161);
    const values = new Float64Array(g.nx * g.ny);
    for (let j = 0; j < g.ny; j++)
      for (let i = 0; i < g.nx; i++) values[j * g.nx + i] = (g.x0 + i * g.h) ** 2 + (g.y0 + j * g.h) ** 2;
    const segs = segments(contourLevels(values, g, 1));
    expect(segs.length).toBeGreaterThan(100);
    for (const [x1, y1] of segs) {
      const r2 = x1 * x1 + y1 * y1;
      expect(Math.abs(r2 - Math.round(r2))).toBeLessThan(0.01);
    }
  });
});

describe('electric field', () => {
  it('points away from a positive charge and toward a negative one', () => {
    const e = electricField([{ re: 0, im: 0, q: 1 }], { re: 2, im: 0 });
    expect(e.re).toBeCloseTo(0.5, 12);
    expect(e.im).toBeCloseTo(0, 12);
    const f = electricField([{ re: 0, im: 0, q: -2 }], { re: 0, im: 1 });
    expect(f.im).toBeCloseTo(-2, 12);
  });

  it('is minus the gradient of V = −φ', () => {
    const charges: Charge[] = [
      { re: -0.5, im: 0.2, q: 1 },
      { re: 0.7, im: -0.4, q: -2 },
    ];
    const g: Grid = { x0: 0.3, y0: 0.9, h: 1e-5, nx: 2, ny: 2 };
    const phi = sampleRealPotential(charges, g);
    const e = electricField(charges, { re: 0.3, im: 0.9 });
    expect((phi[1] - phi[0]) / g.h).toBeCloseTo(e.re, 3);
    expect((phi[2] - phi[0]) / g.h).toBeCloseTo(e.im, 3);
  });
});

describe('fieldLineSegments', () => {
  it('sends 16 straight lines out of a unit charge, with no extra lines on the branch cut', () => {
    const g = grid(2, 201);
    const segs = segments(fieldLineSegments([{ re: 0, im: 0, q: 1 }], g, 16));
    const angles = new Set<number>();
    let total = 0;
    for (const [x1, y1, x2, y2] of segs) {
      const k = Math.round((Math.atan2(y1, x1) / (2 * Math.PI)) * 16);
      expect(Math.abs(Math.atan2(y1, x1) - (k * 2 * Math.PI) / 16)).toBeLessThan(1e-6 + 0.02 / Math.hypot(x1, y1));
      angles.add(((k % 16) + 16) % 16);
      total += Math.hypot(x2 - x1, y2 - y1);
    }
    expect(angles.size).toBe(16);
    // Total length of 16 rays from the origin to the edge of the square [−2, 2]²
    let expected = 0;
    for (let k = 0; k < 16; k++) {
      const t = (2 * Math.PI * k) / 16;
      expected += 2 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)));
    }
    expect(total).toBeGreaterThan(expected * 0.95);
    expect(total).toBeLessThan(expected * 1.01);
  });

  it('puts every segment on a level of ψ for a dipole', () => {
    const charges: Charge[] = [
      { re: -0.6, im: 0, q: 1 },
      { re: 0.6, im: 0, q: -1 },
    ];
    const step = (2 * Math.PI) / 12;
    const segs = segments(fieldLineSegments(charges, grid(2, 181), 12));
    expect(segs.length).toBeGreaterThan(200);
    for (const [x1, y1] of segs) {
      if (charges.some((c) => Math.hypot(x1 - c.re, y1 - c.im) < 0.25)) continue;
      const psi = charges.reduce((s, c) => s + c.q * Math.atan2(y1 - c.im, x1 - c.re), 0);
      const off = Math.abs(psi / step - Math.round(psi / step)) * step;
      expect(off).toBeLessThan(0.01);
    }
  });

  it('gives a charge of 2 twice as many lines as a charge of 1', () => {
    const count = (q: number) => {
      const segs = segments(fieldLineSegments([{ re: 0, im: 0, q }], grid(1, 101), 8));
      // Count crossings of the circle r = 0.705 (between grid nodes)
      return segs.filter(([x1, y1, x2, y2]) => (Math.hypot(x1, y1) - 0.705) * (Math.hypot(x2, y2) - 0.705) < 0).length;
    };
    expect(count(1)).toBe(8);
    expect(count(2)).toBe(16);
  });
});
