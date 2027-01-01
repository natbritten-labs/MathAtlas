import { describe, it, expect } from 'vitest';
import {
  GERVER_AREA, HAMMERSLEY_AREA, HAMMERSLEY_RADIUS, hammersleyArea, hammersleyPath, improvePath, refinePath, sofaArea,
  toHallway, type Point, type SofaPath,
} from '@/lib/frontier-geometry/sofa';
import {
  bendPath, carve, COLUMNS, GERVER, gerverJoints, gerverPath, halfDiscPath, HANDLES, poseAt, squareCut, toSofa, touches,
  type Cut,
} from '@/lib/frontier-geometry/hallway';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';

const Q = Math.PI / 2;
/** The outline, with points between the columns, where the picture draws straight lines */
const outline = (cut: Cut): Point[] => {
  const points: Point[] = [];
  for (let i = 0; i < COLUMNS; i++) for (const side of [cut.lo, cut.hi]) {
    points.push({ x: cut.x[i], y: side[i] });
    if (i) points.push({ x: (cut.x[i] + cut.x[i - 1]) / 2, y: (side[i] + side[i - 1]) / 2 });
  }
  return points;
};
/** How far the worst point is inside a wall, over the whole journey, at angles that the carving did not use */
const worst = (cut: Cut, path: SofaPath | null, steps = 1777): number => {
  let out = -Infinity;
  const points = outline(cut);
  for (let k = 0; k <= steps; k++) {
    const pose = poseAt(path, -0.5 + (2 * k) / steps);
    for (const p of points) {
      const h = toHallway(p, pose.corner, pose.angle);
      out = Math.max(out, h.x - 1, h.y - 1, -Math.max(h.x, h.y));
    }
  }
  return out;
};

describe('Gerver’s exact sofa', () => {
  it('has constants that solve Gerver’s four equations', () => {
    const { A, B, phi, theta } = GERVER;
    const { sin, cos } = Math;
    const w = theta - phi;
    expect(A * (cos(theta) - cos(phi)) - 2 * B * sin(phi) + (w - 1) * cos(theta) - sin(theta) + cos(phi) + sin(phi)).toBeCloseTo(0, 12);
    expect(A * (3 * sin(theta) + sin(phi)) - 2 * B * cos(phi) + 3 * (w - 1) * sin(theta) + 3 * cos(theta) - sin(phi) + cos(phi)).toBeCloseTo(0, 12);
    expect(A * cos(phi) - (sin(phi) + 0.5 - cos(phi) / 2 + B * sin(phi))).toBeCloseTo(0, 12);
    expect(A + Q - phi - theta - (B - (w * (1 + A)) / 2 - (w * w) / 4)).toBeCloseTo(0, 12);
  });
  it('carves the published area, by columns and by the lesson’s own row solver', () => {
    expect(Math.abs(carve(gerverPath(1440))!.area - GERVER_AREA)).toBeLessThan(6e-5);
    expect(sofaArea(gerverPath(720), 3000)).toBeCloseTo(GERVER_AREA, 4);
  });
  it('reaches the published area to seven places with a fine integral', () => {
    // The outer edge from its radii, and the bite from the highest corridor position over each place
    const N = 6000, path = gerverPath(N);
    const reach = -path[N].x; // the bite is as wide as the distance between first and last corner, plus the two wall traces
    const half = reach + 1;
    let area = 0;
    const M = 6000;
    const bite = (x: number) => {
      let y = 0;
      for (let i = 1; i < N; i++) {
        const t = (i * Q) / N, dx = x - path[i].x;
        y = Math.max(y, path[i].y + (dx > 0 ? -dx / Math.tan(t) : dx * Math.tan(t)));
        const d = path[i + 1].x - path[i].x, f = dx / d;
        if (f >= 0 && f <= 1) y = Math.max(y, path[i].y + f * (path[i + 1].y - path[i].y));
      }
      return y;
    };
    const top = (x: number) => {
      let y = 1;
      for (let i = 1; i < N; i++) {
        const t = (i * Q) / N;
        y = Math.min(y, (1 + Math.cos(t) * path[i].x + Math.sin(t) * path[i].y - x * Math.cos(t)) / Math.sin(t));
      }
      return y;
    };
    // By symmetry the right half will do. With x = half·sin s the steep end is no trouble.
    for (let j = 0; j < M; j++) {
      const s = ((j + 0.5) * Q) / M, x = half * Math.sin(s);
      area += 2 * (top(x) - (x < 0.85 ? bite(x) : 0)) * half * Math.cos(s) * (Q / M);
    }
    expect(Math.abs(area - GERVER_AREA)).toBeLessThan(1e-6);
  }, 30000);
  it('has an outline of eighteen pieces whose ends lie on the carved outline', () => {
    const joints = gerverJoints();
    expect(joints).toHaveLength(18);
    expect(new Set(joints.map((p) => `${p.x.toFixed(5)} ${p.y.toFixed(5)}`)).size).toBe(18);
    const points = outline(carve(gerverPath(720))!);
    for (const j of joints) {
      let near = Infinity;
      for (let i = 2; i < points.length; i++) for (const k of [1, 2, 3, 4]) if (i >= k) {
        const a = points[i - k], b = points[i], l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
        if (l2 > 0.01) continue;
        const f = l2 ? Math.min(1, Math.max(0, ((j.x - a.x) * (b.x - a.x) + (j.y - a.y) * (b.y - a.y)) / l2)) : 0;
        near = Math.min(near, Math.hypot(a.x + f * (b.x - a.x) - j.x, a.y + f * (b.y - a.y) - j.y));
      }
      // The columns do not land exactly on the corner in the front
      expect(near).toBeLessThan(3e-3);
    }
  });
});

describe('carving an outline', () => {
  it('agrees with the formula for every Hammersley sofa, and with π/2 for the half-disc', () => {
    for (const r of [0.3, HAMMERSLEY_RADIUS, 0.8]) expect(carve(hammersleyPath(r, 720))!.area).toBeCloseTo(hammersleyArea(r), 3);
    expect(Math.abs(carve(hammersleyPath(HAMMERSLEY_RADIUS, 720))!.area - HAMMERSLEY_AREA)).toBeLessThan(2e-4);
    expect(Math.abs(carve(halfDiscPath(720))!.area - Q)).toBeLessThan(3e-4);
  });
  it('fits the corridor all the way round, without crossing a wall', () => {
    expect(worst(squareCut(), null)).toBeLessThan(1e-12);
    for (const path of [halfDiscPath(), hammersleyPath(HAMMERSLEY_RADIUS, 180), gerverPath(180)]) {
      expect(worst(carve(path)!, path)).toBeLessThan(2e-4);
    }
  }, 20000);
  it('begins in the first arm and ends in the second', () => {
    for (const path of [halfDiscPath(), hammersleyPath(HAMMERSLEY_RADIUS, 180), gerverPath(180)]) {
      const points = outline(carve(path)!);
      for (const [way, axis] of [[0, 'y'], [-0.4, 'y'], [1, 'x'], [1.4, 'x']] as const) {
        const { corner, angle } = poseAt(path, way);
        for (const p of points) {
          const across = toHallway(p, corner, angle)[axis];
          expect(across).toBeGreaterThan(-1e-6);
          expect(across).toBeLessThan(1 + 1e-6);
        }
      }
    }
  });
  it('only ever takes cloth away as the corridor turns', () => {
    const path = hammersleyPath(HAMMERSLEY_RADIUS, 180);
    let before = Infinity;
    for (let k = 0; k <= 12; k++) {
      const { area } = carve(path, { share: k / 12, left: -1.9 })!;
      expect(area).toBeLessThanOrEqual(before + 1e-4);
      before = area;
    }
    expect(before).toBeCloseTo(HAMMERSLEY_AREA, 3);
  });
});

describe('touching the walls', () => {
  it('has Hammersley’s sofa against both outer walls and the corner all the way through the turn', () => {
    const path = hammersleyPath(HAMMERSLEY_RADIUS, 360), cut = carve(path)!;
    for (const way of [0.2, 0.5, 0.8]) {
      const spots = touches(cut, poseAt(path, way));
      expect(spots.some((p) => p.x === 1)).toBe(true);
      expect(spots.some((p) => p.y === 1)).toBe(true);
      expect(spots.some((p) => p.x === 0 && p.y === 0)).toBe(true);
      // Thales: the inner walls pass through the two ends of the bite
      for (const side of [-1, 1]) {
        const pose = poseAt(path, way), end = toHallway({ x: side * HAMMERSLEY_RADIUS, y: 0 }, pose.corner, pose.angle);
        expect(Math.min(Math.abs(end.x), Math.abs(end.y))).toBeLessThan(1e-4);
      }
    }
  });
  it('leaves the walls alone when the sofa is smaller than the corridor allows', () => {
    const box = squareCut();
    const less = { ...box, x: box.x.map((x) => x * 0.8), hi: box.hi.map((y) => y * 0.8) };
    expect(touches(less, { corner: { x: -0.5, y: -0.1 }, angle: 0 })).toHaveLength(0);
    expect(touches(less, { corner: { x: -0.4, y: -0.2 }, angle: 0 }).length).toBeGreaterThan(0);
  });
  it('turns places back and forth between the two frames', () => {
    const pose = poseAt(gerverPath(180), 0.37);
    const p = toSofa(toHallway({ x: 0.31, y: 0.77 }, pose.corner, pose.angle), pose);
    expect(p.x).toBeCloseTo(0.31, 12);
    expect(p.y).toBeCloseTo(0.77, 12);
  });
});

describe('a path of your own', () => {
  it('moves one handle and leaves the others', () => {
    const path = hammersleyPath(HAMMERSLEY_RADIUS, 48), bent = bendPath(path, 1, 0.1, -0.05);
    HANDLES.forEach((share, h) => {
      const i = Math.round(share * 48);
      expect(bent[i].x - path[i].x).toBeCloseTo(h === 1 ? 0.1 : 0, 12);
      expect(bent[i].y - path[i].y).toBeCloseTo(h === 1 ? -0.05 : 0, 12);
    });
  });
  it('never gives a sofa that does not fit, or one larger than Gerver’s', () => {
    const rand = mulberry32(7);
    let some = 0;
    for (let n = 0; n < 40; n++) {
      let path = hammersleyPath(HAMMERSLEY_RADIUS, 48);
      for (let k = 0; k < 4; k++) path = bendPath(path, Math.floor(rand() * 5), rand() - 0.5, rand() - 0.5);
      const fine = refinePath(path, 4), cut = carve(fine);
      if (!cut) continue;
      some++;
      expect(worst(cut, fine, 701)).toBeLessThan(1e-3);
      expect(cut.area).toBeLessThan(GERVER_AREA + 2e-5);
    }
    expect(some).toBeGreaterThan(25);
  }, 30000);
  it('stays under Gerver’s area while the search improves it', () => {
    let path = hammersleyPath(HAMMERSLEY_RADIUS, 48), area = sofaArea(path, 200);
    const rand = mulberry32(5);
    for (let i = 0; i < 1200; i++) ({ path, area } = improvePath(path, area, rand, 0.03 * Math.max(0.05, 1 - i / 1200), 200));
    const found = carve(refinePath(path, 4))!.area;
    expect(found).toBeGreaterThan(HAMMERSLEY_AREA + 0.003);
    expect(found).toBeLessThan(GERVER_AREA + 2e-5);
  }, 30000);
});
