import { describe, expect, it } from 'vitest';
import { gyroid, nearestJunction, straightTunnel, type Point } from '@/lib/minimal-surfaces/gyroid';
import { BREAKING_HALF_GAP, filmColour, waist } from '@/lib/minimal-surfaces/soap-film';
import { ALL_TPMS } from '@/lib/minimal-surfaces/tpms';

/** Points scattered over the gyroid */
function onGyroid(count: number): Point[] {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const found: Point[] = [];
  while (found.length < count) {
    const p = [0, 0, 0].map(() => random() * 2 * Math.PI) as Point;
    for (let i = 0; i < 12; i++) {
      const { value, slope } = gyroid(p);
      const size = slope[0] ** 2 + slope[1] ** 2 + slope[2] ** 2 + 1e-9;
      for (let j = 0; j < 3; j++) p[j] -= (value * slope[j]) / size;
    }
    if (Math.abs(gyroid(p).value) < 1e-9) found.push(p);
  }
  return found;
}

/** Mean curvature: half the divergence of the unit normal, by differences */
function meanCurvature(f: (p: Point) => Point, p: Point): number {
  const h = 1e-4;
  let sum = 0;
  for (let j = 0; j < 3; j++) {
    const unit = (by: number) => { const q = [...p] as Point; q[j] += by; const g = f(q); return g[j] / Math.hypot(...g); };
    sum += (unit(h) - unit(-h)) / (2 * h);
  }
  return sum / 2;
}

type Complex = [number, number];
const times = (p: Complex, q: Complex): Complex => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
const over = (p: Complex, q: Complex): Complex => {
  const d = q[0] ** 2 + q[1] ** 2;
  return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d];
};
const root = ([a, b]: Complex): Complex => {
  const r = Math.sqrt(Math.hypot(a, b));
  const t = Math.atan2(b, a) / 2;
  return [r * Math.cos(t), r * Math.sin(t)];
};

/**
 * Schwarz's formula: x = Re e^(iθ) ∫ (1 − w², i(1 + w²), 2w) (1 − 14w⁴ + w⁸)^(−1/2) dw, from the flat
 * point w₀. It gives Schwarz D at θ = 0, Schwarz P at 90° and the gyroid at Schoen's 38.0148°.
 */
function weierstrass(end: Complex, degrees: number): { at: Point; step: (dw: Complex) => Point } {
  const w0 = (Math.sqrt(3) - 1) / Math.SQRT2;
  const e: Complex = [end[0] - w0, end[1]];
  const turn: Complex = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  let before: Complex | null = null;
  const forms = (w: Complex, dw: Complex): Point => {
    const w2 = times(w, w);
    const d = times(dw, turn);
    return [
      times([1 - w2[0], -w2[1]], d)[0],
      times(times([0, 1], [1 + w2[0], w2[1]]), d)[0],
      2 * times(w, d)[0],
    ];
  };
  // Along w = w₀ + s²e the square root loses its zero
  const under = (s: number): Complex => {
    const w: Complex = [w0 + e[0] * s * s, e[1] * s * s];
    const w4 = times(times(w, w), times(w, w));
    const w8 = times(w4, w4);
    const p: Complex = [1 - 14 * w4[0] + w8[0], -14 * w4[1] + w8[1]];
    let r = root(s < 1e-4 ? times(e, [-56 * w0 ** 3 + 8 * w0 ** 7, 0]) : [p[0] / (s * s), p[1] / (s * s)]);
    if (before && r[0] * before[0] + r[1] * before[1] < 0) r = [-r[0], -r[1]];
    return (before = r);
  };
  const rate = (s: number) => forms([w0 + e[0] * s * s, e[1] * s * s], over([2 * e[0], 2 * e[1]], under(s)));
  const at: Point = [0, 0, 0];
  const n = 400;
  let a = rate(0);
  for (let i = 0; i < n; i++) {
    const m = rate((i + 0.5) / n);
    const b = rate((i + 1) / n);
    for (let j = 0; j < 3; j++) at[j] += (a[j] + 4 * m[j] + b[j]) / (6 * n);
    a = b;
  }
  const r = under(1);
  return { at, step: (dw) => forms(end, over(dw, r)) };
}

describe('gyroid', () => {
  it('bends equally both ways, unlike the simple formula', () => {
    const points = onGyroid(300);
    expect(Math.max(...points.map((p) => Math.abs(meanCurvature((q) => gyroid(q).slope, p))))).toBeLessThan(1e-4);
    const simple = ([x, y, z]: Point): Point => [
      Math.cos(x) * Math.cos(y) - Math.sin(z) * Math.sin(x),
      Math.cos(y) * Math.cos(z) - Math.sin(x) * Math.sin(y),
      Math.cos(z) * Math.cos(x) - Math.sin(y) * Math.sin(z),
    ];
    expect(Math.max(...points.map((p) => Math.abs(meanCurvature(simple, p))))).toBeGreaterThan(0.02);
  });

  it('agrees with the Weierstrass formula at 38.0148 degrees and at no other angle', () => {
    // How far the formula's points are from our surface, at the best size
    const error = (degrees: number, size: number) => {
      let worst = 0;
      for (let i = 0; i < 30; i++) {
        const [r, t] = [0.45 * Math.sqrt((i + 0.5) / 30), i * 2.399];
        const { at } = weierstrass([r * Math.cos(t), r * Math.sin(t)], degrees);
        const [u, v] = [(at[0] - at[1]) / Math.SQRT2, (at[0] + at[1]) / Math.SQRT2];
        const { value, slope } = gyroid([-at[2] * size, v * size, u * size]);
        worst = Math.max(worst, Math.abs(value) / Math.hypot(...slope));
      }
      return worst;
    };
    const best = (degrees: number) => {
      let least = Infinity;
      for (let size = 2.3; size < 2.42; size += 0.0005) least = Math.min(least, error(degrees, size));
      return least;
    };
    expect(best(38.0148)).toBeLessThan(0.0005);
    expect(best(36)).toBeGreaterThan(0.01);
    expect(best(40)).toBeGreaterThan(0.01);
  });

  it('is close to the formula used in the lessons', () => {
    const lesson = ALL_TPMS.find((s) => s.name === 'Gyroid')!.implicit;
    // The lessons' gyroid is the mirror image of this one: two axes are swapped
    for (const [x, y, z] of onGyroid(50)) expect(Math.abs(lesson(y, x, z))).toBeLessThan(0.02);
  });

  it('gives the slope of its own value', () => {
    for (const p of [[0.3, 1.1, 2.2], [4, 0.2, 5.1]] as Point[]) {
      for (let j = 0; j < 3; j++) {
        const [q, r] = [[...p] as Point, [...p] as Point];
        q[j] += 1e-5; r[j] -= 1e-5;
        expect(gyroid(p).slope[j]).toBeCloseTo((gyroid(q).value - gyroid(r).value) / 2e-5, 6);
      }
    }
  });

  it('has two labyrinths that are mirror images', () => {
    for (const p of [[0.3, 1.1, 2.2], [4, 0.2, 5.1]] as Point[]) {
      expect(gyroid([-p[0], -p[1], -p[2]]).value).toBeCloseTo(-gyroid(p).value, 12);
    }
  });

  it('has a straight, open tunnel near every junction, along each diagonal, on both sides', () => {
    for (const side of [1, -1] as const) {
      for (const direction of [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]] as Point[]) {
        for (const from of [[0.4, 2, 9], [3, 5, 1], [6, 0.5, 2]] as Point[]) {
          const start = straightTunnel(nearestJunction(from, side), direction, side);
          for (let t = 0; t < 60; t += 0.05) {
            const at = start.map((v, i) => v + (t * direction[i]) / Math.sqrt(3)) as Point;
            expect(side * gyroid(at).value).toBeGreaterThan(1.29);
          }
        }
      }
    }
  });
});

describe('soap film', () => {
  it('breaks when the gap is 1.3255 ring radii', () => {
    expect(2 * BREAKING_HALF_GAP).toBeCloseTo(1.32549, 5);
    // The widest gap that any catenoid c·cosh(x/c) can bridge, found by trying them all
    let widest = 0;
    for (let c = 0.01; c < 1; c += 0.0001) widest = Math.max(widest, c * Math.acosh(1 / c));
    expect(widest).toBeCloseTo(BREAKING_HALF_GAP, 6);
  });

  it('meets both rings, and has less area than its neighbours', () => {
    const area = (r: (x: number) => number, half: number) => {
      let sum = 0;
      const h = half / 500;
      for (let i = -500; i < 500; i++) {
        const [a, b] = [r(i * h), r((i + 1) * h)];
        sum += Math.PI * (a + b) * Math.hypot(h, b - a);
      }
      return sum;
    };
    for (const half of [0.3, 0.45, 0.6, 0.65]) {
      const c = waist(half);
      expect(c * Math.cosh(half / c)).toBeCloseTo(1, 8);
      const film = (x: number) => c * Math.cosh(x / c);
      for (const push of [-0.02, 0.02]) {
        expect(area((x) => film(x) + push * (1 - (x / half) ** 2), half)).toBeGreaterThan(area(film, half));
      }
    }
    expect(waist(BREAKING_HALF_GAP)).toBeCloseTo(0.5524, 3);
  });

  it('is black when very thin, then white, then yellow, then magenta and blue', () => {
    expect(Math.max(...filmColour(0))).toBeLessThan(1e-9);
    const [r1, , b1] = filmColour(250);
    expect(Math.abs(r1 - b1)).toBeLessThan(0.45); // nearly white
    const [r2, g2, b2] = filmColour(430);
    expect(r2).toBeGreaterThan(b2); // yellow to brown
    expect(g2).toBeGreaterThan(b2);
    const [r3, g3, b3] = filmColour(560);
    expect(b3).toBeGreaterThan(g3);
    expect(r3).toBeGreaterThan(g3); // magenta
    const [r4, , b4] = filmColour(640);
    expect(b4).toBeGreaterThan(r4); // blue
  });
});
