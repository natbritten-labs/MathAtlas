import { describe, expect, it } from 'vitest';
import { KNOTS, milnor, onKnot } from '@/lib/knots/pages';

describe('Milnor’s surfaces', () => {
  it.each(KNOTS.map((k) => [`${k.p}, ${k.q}`, k] as const))('the wire of the (%s) knot is where f vanishes', (_, knot) => {
    for (let i = 0; i < 50; i++) {
      const [x, y] = milnor(knot, onKnot(knot, (i / 50) * 2 * Math.PI));
      expect(Math.hypot(x, y)).toBeLessThan(1e-9);
    }
  });

  it.each(KNOTS.map((k) => [`${k.p}, ${k.q}`, k] as const))('every surface of the (%s) knot has the whole wire as its edge, once', (_, knot) => {
    // Go once round the wire on a small circle: f points in every direction exactly once
    for (let i = 0; i < 12; i++) {
      const s = (i / 12) * 2 * Math.PI;
      const a = onKnot(knot, s);
      const b = onKnot(knot, s + 1e-4);
      const t = a.map((v, k) => b[k] - v);
      const size = Math.hypot(...t);
      const [tx, ty, tz] = t.map((v) => v / size);
      const n = Math.abs(tz) < 0.9 ? [-ty, tx, 0] : [0, -tz, ty];
      const ns = Math.hypot(...n);
      const [nx, ny, nz] = n.map((v) => v / ns);
      const m = [ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx];
      let turned = 0;
      let last = 0;
      for (let k = 0; k <= 60; k++) {
        const w = (k / 60) * 2 * Math.PI;
        const p = [nx, ny, nz].map((v, j) => a[j] + 0.01 * (v * Math.cos(w) + m[j] * Math.sin(w))) as [number, number, number];
        const f = milnor(knot, p);
        const angle = Math.atan2(f[1], f[0]);
        if (k) turned += angle - last - 2 * Math.PI * Math.round((angle - last) / (2 * Math.PI));
        last = angle;
      }
      expect(Math.abs(turned) / (2 * Math.PI)).toBeCloseTo(1, 6);
    }
  });

  it('numbers the wire from 0 to 2π once', () => {
    for (const { p, q, u, v } of KNOTS) expect(u * q + v * p).toBe(1);
  });
});
