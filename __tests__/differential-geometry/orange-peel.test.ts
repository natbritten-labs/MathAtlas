import { describe, expect, it } from 'vitest';
import { computeFirstFundamentalForm } from '@/lib/differential-geometry/curvature';
import {
  cutOrange, onBall, onTable, pressFlat, reach, rollSheet, shortfall, spine, stripLength, threadTriangle,
} from '@/lib/differential-geometry/orange-peel';
import { vec3, type Vec3 } from '@/lib/differential-geometry/types';

const gap = (a: Vec3, b: Vec3) => vec3.length(vec3.sub(a, b));
const angleBetween = (a: Vec3, b: Vec3) => Math.acos(Math.min(1, vec3.dot(a, b)));
/** Fresnel integrals C and S of (pi/2) x², by Simpson's rule */
function fresnel(x: number): [number, number] {
  const n = 2000, h = x / n;
  let [c, s] = [0, 0];
  for (let i = 0; i <= n; i++) {
    const k = i === 0 || i === n ? 1 : i % 2 ? 4 : 2, a = (Math.PI / 2) * (i * h) ** 2;
    c += k * Math.cos(a); s += k * Math.sin(a);
  }
  return [(c * h) / 3, (s * h) / 3];
}
/** Lines of the flat strip that lie in its full-width part, with the length of the middle line from its midpoint */
function middleLine(width: number, count: number) {
  const cut = cutOrange(width), flat = pressFlat(cut, count);
  const points = Array.from({ length: count }, (_, i) => {
    const phi = (i * cut.end) / (count - 1), t = spine(cut, phi);
    return { t, at: onTable(cut, flat, i, t), s: Math.cos(t) / Math.tan(cut.rho) };
  }).filter(({ t }) => t > width / 2 && t < Math.PI - width / 2);
  return { cut, points };
}

describe('the cut', () => {
  it.each([0.25, 0.625, 1.25])('comes back exactly one width (%f) further on, measured across the strip', (width) => {
    const cut = cutOrange(width);
    for (const phi of [cut.end * 0.3, cut.end * 0.45, cut.end * 0.6]) {
      const [low, high] = reach(cut, phi);
      // The upper edge now and the lower edge one turn ago or later are the same place on the ball
      expect(gap(onBall(cut, phi, low).point, onBall(cut, phi + 2 * Math.PI, reach(cut, phi + 2 * Math.PI)[1]).point)).toBeLessThan(1e-12);
      expect(angleBetween(onBall(cut, phi, low).point, onBall(cut, phi, high).point)).toBeCloseTo(width, 10);
      // The edge crosses that shortest path at a right angle
      const h = 1e-5, edge = vec3.sub(onBall(cut, phi + h, low - h * Math.sin(cut.rho)).point, onBall(cut, phi - h, low + h * Math.sin(cut.rho)).point);
      expect(Math.abs(vec3.dot(vec3.normalize(edge), onBall(cut, phi, low).across))).toBeLessThan(1e-8);
    }
  });

  it.each([0.25, 0.625, 1.25])('takes off the whole peel of 4 pi together with the two caps, at width %f', (width) => {
    const cut = cutOrange(width);
    const surface = { name: '', position: (phi: number, t: number) => onBall(cut, phi, t).point };
    let area = 0;
    const [m, n] = [4000, 40];
    for (let i = 0; i < m; i++) {
      const phi = ((i + 0.5) * cut.end) / m;
      const [low, high] = reach(cut, phi);
      for (let j = 0; j < n; j++) {
        const { E, F, G } = computeFirstFundamentalForm(surface as never, phi, low + ((j + 0.5) * (high - low)) / n);
        area += Math.sqrt(Math.max(0, E * G - F * F)) * ((high - low) / n) * (cut.end / m);
      }
    }
    expect(area + 4 * Math.PI * (1 - Math.cos(cut.rho))).toBeCloseTo(4 * Math.PI, 2);
  });
});

describe('the strip pressed flat', () => {
  it('has a middle line as long on the table as on the ball', () => {
    const { cut, points } = middleLine(0.375, 6001);
    let table = 0, ball = 0;
    const step = cut.end / 6000;
    for (let i = 1; i < points.length; i++) table += Math.hypot(points[i].at[0] - points[i - 1].at[0], points[i].at[1] - points[i - 1].at[1]);
    for (let i = 0; i <= 6000; i++) {
      const a = spine(cut, i * step), b = spine(cut, (i + 1) * step);
      if (a < Math.PI - 0.1875 && b > 0.1875) ball += gap(onBall(cut, i * step, a).point, onBall(cut, (i + 1) * step, b).point);
    }
    expect(table).toBeCloseTo(ball, 1);
    expect(table).toBeCloseTo(stripLength(cut), 1);
  });

  it('is what an orange prints when it rolls without slipping', () => {
    const cut = cutOrange(0.625), count = 40001, flat = pressFlat(cut, count);
    // Where a point of the ball is, when the ball stands on line i of the strip
    const placed = (i: number, p: Vec3): Vec3 => {
      const phi = (i * cut.end) / (count - 1), t = spine(cut, phi), b = onBall(cut, phi, t), [x, z] = onTable(cut, flat, i, t);
      const n = { x: Math.cos(flat.turn[i]), y: 0, z: Math.sin(flat.turn[i]) }, down = { x: 0, y: -1, z: 0 }, e = vec3.cross(n, down);
      const sum = [[b.across, n], [b.along, e], [b.point, down]] as const;
      return sum.reduce((v, [from, to]) => vec3.add(v, vec3.scale(to, vec3.dot(from, p))), { x, y: 1, z });
    };
    for (const i of [9000, 17000, 20000, 31000]) {
      const step = cut.end / (count - 1), touching = onBall(cut, i * step, spine(cut, i * step)).point;
      // The point that touches the table stands still, while the top of the ball moves
      expect(gap(placed(i + 1, touching), placed(i - 1, touching)) / (2 * step)).toBeLessThan(1e-3);
      expect(gap(placed(i + 1, vec3.scale(touching, -1)), placed(i - 1, vec3.scale(touching, -1))) / (2 * step)).toBeGreaterThan(0.3);
    }
  });

  it('comes closer and closer to the Euler spiral of the Fresnel integrals as it gets thinner', () => {
    const miss = [0.2, 0.05, 0.0125].map((width) => {
      const { cut, points } = middleLine(width, 40001);
      const mid = points.reduce((a, b) => (Math.abs(a.s) < Math.abs(b.s) ? a : b));
      const next = points[points.indexOf(mid) + 1];
      const way = Math.atan2(next.at[1] - mid.at[1], next.at[0] - mid.at[0]);
      const unit = Math.sqrt(Math.PI / Math.tan(cut.rho));
      let worst = 0;
      // The first turn and a half to either side
      for (const p of points.filter((_, i) => i % 20 === 0)) {
        const x = (p.s - mid.s) / unit;
        if (Math.abs(x) > 2.4) continue;
        const [dx, dz] = [p.at[0] - mid.at[0], p.at[1] - mid.at[1]];
        const [a, b] = [(dx * Math.cos(way) + dz * Math.sin(way)) / unit, (dz * Math.cos(way) - dx * Math.sin(way)) / unit];
        const [c, s] = fresnel(x);
        worst = Math.max(worst, Math.min(Math.hypot(a - c, b - s), Math.hypot(a - c, b + s)));
      }
      return worst;
    });
    expect(miss[1]).toBeLessThan(miss[0] / 2);
    expect(miss[2]).toBeLessThan(miss[1] / 2);
    expect(miss[2]).toBeLessThan(0.02);
  });

  it('is too short at its edges by an eighth of the width squared', () => {
    // Measured on both sides, from the points themselves
    const measured = (width: number) => {
      const cut = cutOrange(width), count = 60001, flat = pressFlat(cut, count), i = 30000, step = cut.end / (count - 1);
      const edge = spine(cut, i * step) - width / 2, s = Math.sin(cut.rho) * step;
      const ball = gap(onBall(cut, (i + 1) * step, edge - s).point, onBall(cut, (i - 1) * step, edge + s).point);
      const [a, b] = [onTable(cut, flat, i + 1, edge - s), onTable(cut, flat, i - 1, edge + s)];
      const table = Math.hypot(a[0] - b[0], a[1] - b[1]);
      expect(1 - ball / table).toBeCloseTo(shortfall(edge + width / 2, -width / 2), 6);
      return 1 - ball / table;
    };
    expect(measured(0.25) / (0.25 ** 2 / 8)).toBeCloseTo(1, 1);
    expect(measured(0.8) / measured(0.4)).toBeGreaterThan(3.8);
    expect(measured(0.8) / measured(0.4)).toBeLessThan(4.1);
  });

  it('never overlaps: no part of the peel is too long for its place', () => {
    for (const middle of [0.2, 0.7, 1.5, 2.6]) for (const off of [-0.2, -0.1, 0.1, 0.2]) expect(shortfall(middle, off)).toBeGreaterThanOrEqual(0);
  });
});

describe('the triangle of threads', () => {
  it('has an excess equal to its area', () => {
    expect(threadTriangle([{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]).excess).toBeCloseTo(Math.PI / 2, 12);
    const corners = [[0.9, 0.2, 0.4], [-0.1, 0.95, 0.3], [0.1, -0.2, 1]].map(([x, y, z]) => vec3.normalize({ x, y, z })) as [Vec3, Vec3, Vec3];
    const { angles, excess } = threadTriangle(corners);
    expect(angles.reduce((a, b) => a + b)).toBeGreaterThan(Math.PI);
    // Area counted: the part of evenly spread points that lie inside
    const n = 400000, inside = (p: Vec3) => corners.every((c, i) => vec3.dot(vec3.cross(c, corners[(i + 1) % 3]), p) * vec3.dot(vec3.cross(corners[0], corners[1]), corners[2]) > 0);
    let hits = 0;
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
      if (inside({ x: r * Math.cos(a), y, z: r * Math.sin(a) })) hits++;
    }
    expect((hits / n) * 4 * Math.PI).toBeCloseTo(excess, 2);
  });
});

describe('the sheet of paper', () => {
  it('rolls up without any strain', () => {
    for (const curl of [0, 0.4, 2]) {
      const surface = { name: '', position: (x: number, z: number) => { const [a, b] = rollSheet(x, curl); return { x: a, y: b, z }; } };
      for (const x of [-1.2, 0.1, 0.9]) {
        const { E, F, G } = computeFirstFundamentalForm(surface as never, x, 0.3);
        expect(E).toBeCloseTo(1, 6); expect(F).toBeCloseTo(0, 6); expect(G).toBeCloseTo(1, 6);
      }
    }
  });
});
