import { describe, it, expect } from 'vitest';
import {
  GERVER_AREA,
  HAMMERSLEY_AREA,
  carveSofa,
  hammersleyArea,
  hammersleyPath,
  improvePath,
  sofaArea,
  toHallway,
  pathAngle,
} from '@/lib/frontier-geometry/sofa';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';

describe('carving a sofa out of hallways', () => {
  it('recovers the unit half-disc when the corner never moves', () => {
    expect(sofaArea(hammersleyPath(0, 60), 600)).toBeCloseTo(Math.PI / 2, 3);
  });

  it('recovers Hammersley’s area formula across the family', () => {
    for (const r of [0.2, 0.4, 2 / Math.PI, 0.8]) {
      expect(sofaArea(hammersleyPath(r, 60), 600)).toBeCloseTo(hammersleyArea(r), 3);
    }
  });

  it('peaks at r = 2/π with area 2/π + π/2', () => {
    expect(HAMMERSLEY_AREA).toBeCloseTo(2.2074, 4);
    expect(hammersleyArea(2 / Math.PI)).toBeGreaterThan(hammersleyArea(0.6));
    expect(hammersleyArea(2 / Math.PI)).toBeGreaterThan(hammersleyArea(0.68));
  });

  it('keeps every carved point inside the hallway at every sampled angle', () => {
    const path = hammersleyPath(2 / Math.PI, 30);
    const shape = carveSofa(path, 80);
    for (const row of shape.rows)
      for (const [a, b] of row.intervals)
        for (const x of [a + 1e-6, (a + b) / 2, b - 1e-6])
          for (let i = 0; i < path.length; i++) {
            const h = toHallway({ x, y: row.y }, path[i], pathAngle(i, path));
            expect(h.x).toBeLessThanOrEqual(1 + 1e-9);
            expect(h.y).toBeLessThanOrEqual(1 + 1e-9);
            expect(Math.max(h.x, h.y)).toBeGreaterThanOrEqual(-1e-9);
          }
  });
});

describe('searching for a better path', () => {
  it('climbs past Hammersley but not past Gerver', () => {
    let path = hammersleyPath(2 / Math.PI, 45);
    let area = sofaArea(path, 240);
    const rand = mulberry32(2);
    for (let i = 0; i < 1500; i++) {
      const step = improvePath(path, area, rand, 0.03 * Math.max(0.05, 1 - i / 1500), 240);
      path = step.path;
      area = step.area;
    }
    const measured = sofaArea(path, 800);
    expect(measured).toBeGreaterThan(HAMMERSLEY_AREA + 0.005);
    expect(measured).toBeLessThan(GERVER_AREA + 5e-4);
  }, 30000);
});
