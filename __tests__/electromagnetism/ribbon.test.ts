import { describe, expect, it } from 'vitest';
import { along, contains, fillLoop, landing, perimeter, runLoop, stream, type Loop } from '@/lib/electromagnetism/ribbon';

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
  const neck: Loop = {
    corners: [[0.7, 0.54], [3.5, 0.65], [5, 2.34], [6.5, 0.65], [9.3, 0.54], [9.3, 4.9], [6.5, 4.8], [5, 3.1], [3.5, 4.8], [0.7, 4.9]],
    wall: 0,
    parts: [{ at: 0.93, long: 1.3, volts: 12 }, { at: 0.39, long: 1, ohms: 4 }, { at: 0.47, long: 1, ohms: 2 }],
  };
  it.each([['plain', loop, 0.01], ['narrow neck', neck, 0], ['battery turned round', { ...neck, parts: [{ ...neck.parts[0], volts: -12 }, ...neck.parts.slice(1)] }, 0]] as [string, Loop, number][])('sends each lamp its share of the streams: %s', (_, l, lost) => {
    const r = runLoop(l);
    for (const nx of [60, 145]) {
      const { sheet } = fillLoop(l, r, nx, Math.round(0.545 * nx), 10, 5.45);
      const all = perimeter(l.corners);
      const n = 36;
      const got = [0, 0, 0, 0];
      let strays = 0;
      for (let i = 0; i < n; i++) {
        const u = l.parts[0].at + (((i + 0.5) / n - 0.5) * l.parts[0].long) / all;
        const { p, dir } = along(l.corners, u);
        const inward: [number, number] = [-dir[1], dir[0]];
        const cell = 10 / nx;
        const end = landing(l, r, r.volts(u));
        const pts = stream(sheet, l, 10, 5.45, [p[0] + 1.1 * cell * inward[0], p[1] + 1.1 * cell * inward[1]], inward, r.volts(u), end.p, 0.7 * cell, 700);
        got[end.to + 1]++;
        expect(contains(l.corners, ...pts[Math.floor(pts.length / 2)])).toBe(true);
        // The path traced through the space gets to the place the potential says it must.
        if (pts[pts.length - 1] !== end.p) strays++;
      }
      expect(strays).toBeLessThanOrEqual(1);
      const power = 12 * Math.abs(r.amps);
      expect(Math.abs(got[2] / n - r.heat[1] / power)).toBeLessThan(0.03 + lost);
      expect(Math.abs(got[3] / n - r.heat[2] / power)).toBeLessThan(0.03 + lost);
    }
  });
});
