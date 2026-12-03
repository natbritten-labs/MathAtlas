import { describe, it, expect } from 'vitest';
import {
  causticKind,
  causticOrbit,
  causticParameter,
  periodicCaustic,
  rotationNumber,
} from '@/lib/billiards/ellipse';
import { ellipseTable, launchFromBoundary, shoot } from '@/lib/billiards/table';

describe('billiards in an ellipse', () => {
  it('conserves the caustic parameter along a trajectory', () => {
    const table = ellipseTable(2, 1.2);
    for (const p0 of [0.1, 0.5, 0.85]) {
      const ball = launchFromBoundary(table, 0.13, p0);
      const lambda = causticParameter(2, 1.2, ball.pos, ball.dir);
      for (const h of shoot(table, ball.pos, ball.dir, 300))
        expect(causticParameter(2, 1.2, h.point, h.dir)).toBeCloseTo(lambda, 7);
    }
  });

  it('tells circling orbits from orbits that cross between the foci', () => {
    expect(causticKind(2, 1.2, 0.5)).toBe('ellipse');
    expect(causticKind(2, 1.2, 2)).toBe('hyperbola');
    expect(causticKind(2, 1.2, 1.44)).toBe('focal');
  });

  it('finds caustics with the requested rotation number', () => {
    for (const [p, q] of [
      [1, 3],
      [1, 5],
      [2, 5],
      [3, 7],
    ]) {
      const lambda = periodicCaustic(2, 1.2, p, q);
      expect(lambda).toBeGreaterThan(0);
      expect(lambda).toBeLessThan(1.44);
      expect(rotationNumber(2, 1.2, lambda, q * 60)).toBeCloseTo(p / q, 6);
    }
  });

  it('closes from every starting point once it closes from one (Poncelet’s porism)', () => {
    const lambda = periodicCaustic(2, 1.2, 2, 7);
    for (const phi of [0, 0.4, 1.3, 2.9, 4.4]) {
      const pts = causticOrbit(2, 1.2, lambda, phi, 7);
      expect(Math.hypot(pts[7].x - pts[0].x, pts[7].y - pts[0].y)).toBeLessThan(1e-8);
    }
  });
});
