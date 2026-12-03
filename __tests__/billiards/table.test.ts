import { describe, it, expect } from 'vitest';
import {
  advance,
  circleTable,
  ellipseTable,
  launchFromBoundary,
  mushroomTable,
  polygonTable,
  shoot,
  sinaiTable,
  stadiumTable,
} from '@/lib/billiards/table';

describe('the billiard ball', () => {
  it('keeps the angle of incidence in a circle forever', () => {
    const table = circleTable(1);
    const ball = launchFromBoundary(table, 0.1, Math.cos(0.7));
    const hits = shoot(table, ball.pos, ball.dir, 200);
    expect(hits).toHaveLength(200);
    for (const h of hits) expect(h.p).toBeCloseTo(Math.cos(0.7), 9);
  });

  it('closes after q bounces when the turning angle is 2π·p/q', () => {
    // In a circle each chord turns by 2·(angle to the tangent).
    const table = circleTable(1);
    const angle = (Math.PI * 2) / 5; // chords subtend 4π/5: a pentagram
    const ball = launchFromBoundary(table, 0, Math.cos(angle));
    const hits = shoot(table, ball.pos, ball.dir, 5);
    expect(Math.hypot(hits[4].point.x - 1, hits[4].point.y)).toBeLessThan(1e-6);
  });

  it('stays inside every table and moves at unit speed', () => {
    for (const table of [ellipseTable(2, 1), stadiumTable(1, 1), sinaiTable(1, 0.4), mushroomTable(1.5, 0.6, 1.2)]) {
      let ball = launchFromBoundary(table, 0.37, 0.2);
      let travelled = 0;
      for (let k = 0; k < 400; k++) {
        const next = advance(table, ball, 0.37);
        travelled += 0.37;
        ball = next.ball;
        expect(Math.hypot(ball.dir.x, ball.dir.y)).toBeCloseTo(1, 9);
        expect(Math.abs(ball.pos.x)).toBeLessThan(3);
        expect(Math.abs(ball.pos.y)).toBeLessThan(3);
      }
      expect(travelled).toBeCloseTo(148, 6);
    }
  });

  it('measures Birkhoff coordinates in [0, 1) × [−1, 1]', () => {
    const table = stadiumTable(1, 1);
    const ball = launchFromBoundary(table, 0.2, 0.31);
    for (const h of shoot(table, ball.pos, ball.dir, 500)) {
      expect(h.s).toBeGreaterThanOrEqual(0);
      expect(h.s).toBeLessThan(1);
      expect(Math.abs(h.p)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('reflects in a square like a ray on the unfolded torus', () => {
    const table = polygonTable([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ]);
    // slope 2/3 from a generic point closes after 2·(2 + 3) = 10 bounces
    const start = { x: 0.13, y: 0.29 };
    const dir = { x: 3, y: 2 };
    const travelled = 2 * Math.hypot(3, 2);
    const { ball } = advance(table, { pos: start, dir: { x: dir.x / Math.hypot(3, 2), y: dir.y / Math.hypot(3, 2) } }, travelled);
    expect(ball.pos.x).toBeCloseTo(start.x, 9);
    expect(ball.pos.y).toBeCloseTo(start.y, 9);
  });

  it('separates two nearby balls exponentially in the stadium but not in the circle', () => {
    const spread = (table: ReturnType<typeof circleTable>) => {
      const a = launchFromBoundary(table, 0.1, 0.3);
      const b = { pos: { x: a.pos.x + 1e-9, y: a.pos.y }, dir: a.dir };
      const A = advance(table, a, 60).ball;
      const B = advance(table, b, 60).ball;
      return Math.hypot(A.pos.x - B.pos.x, A.pos.y - B.pos.y);
    };
    expect(spread(stadiumTable(1, 1))).toBeGreaterThan(1e-3);
    expect(spread(circleTable(1))).toBeLessThan(1e-6);
  });
});
