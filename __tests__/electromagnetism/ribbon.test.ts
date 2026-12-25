import { describe, expect, it } from 'vitest';
import { along, contains, fillLoop, nearest, partAt, runLoop, stream, type Loop } from '@/lib/electromagnetism/ribbon';

const loop: Loop = {
  corners: [[1, 1], [9, 1], [9, 5], [1, 5]],
  wall: 0.02,
  parts: [
    { at: 22 / 24, long: 1.5, volts: 12 },
    { at: 10 / 24, long: 1.2, ohms: 4 },
    { at: 4 / 24, long: 1.2, ohms: 2 },
  ],
};
describe('a circuit as tall as you like', () => {
  const run = runLoop(loop);
  it('obeys Kirchhoff all the way round', () => {
    expect(run.amps).toBeCloseTo(12 / (6 + 0.48), 9);
    expect(run.heat[1] + run.heat[2] + run.wall).toBeCloseTo(12 * run.amps, 9);
    // Potential either side of the first lamp.
    expect(run.volts(9.4 / 24) - run.volts(10.6 / 24)).toBeCloseTo(run.amps * (4 + 0.02 * 1.2), 6);
    // No jump anywhere, the cut included.
    for (let i = 0; i < 4800; i++) expect(Math.abs(run.volts((i + 1) / 4800) - run.volts(i / 4800))).toBeLessThan(0.1);
  });
  it('sends each lamp its share of the lines of flow', () => {
    const { sheet } = fillLoop(loop, run, 120, 72, 10, 6);
    const n = 40;
    const got = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const b = loop.parts[0];
      const { p, dir } = along(loop.corners, b.at + ((f - 0.5) * b.long) / 24);
      const u = b.at + ((f - 0.5) * b.long) / 24;
      const inward: [number, number] = [-dir[1], dir[0]];
      const pts = stream(sheet, loop, 10, 6, [p[0] + 0.1 * inward[0], p[1] + 0.1 * inward[1]], inward, run.volts(u), 0.05);
      const end = pts[pts.length - 1];
      expect(contains(loop.corners, ...pts[Math.floor(pts.length / 2)])).toBe(true);
      got[partAt(loop, nearest(loop.corners, ...end).u) + 1]++;
    }
    expect(Math.abs(got[2] / n - run.heat[1] / (12 * run.amps))).toBeLessThan(0.08);
    expect(Math.abs(got[3] / n - run.heat[2] / (12 * run.amps))).toBeLessThan(0.08);
    expect(got[1]).toBeLessThanOrEqual(1);
  });
});
