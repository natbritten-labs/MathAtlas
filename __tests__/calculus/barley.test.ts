import { describe, expect, it } from 'vitest';
import { crossesItself, curlOfWind, edgeTally, insideTally, readTally, spreadOfWind, tidyLoop, windAt, type Tally, type Whirl } from '@/lib/calculus/barley';
import { circulation, outwardFlux, polarCurvePath, regionIntegral, samplePath } from '@/lib/calculus/greens';
import { windingNumber, type P2 } from '@/lib/calculus/lineIntegrals';
import { curlAt, divergenceAt, type Field2 } from '@/lib/calculus/vectorFields';

const WHIRLS: Whirl[] = [
  { x: -1, y: 11, core: 2.4, turn: 96, out: -25 },
  { x: 8, y: 16, core: 1.8, turn: -70, out: 12 },
  { x: 2, y: 5, core: 2.1, turn: 0, out: 60 },
];
const field = (whirls: Whirl[]): Field2 => ({ P: (x, y) => windAt(whirls, x, y)[0], Q: (x, y) => windAt(whirls, x, y)[1] });
const end = (t: Tally) => ({ turning: t.turning.at(-1)!, spreading: t.spreading.at(-1)! });

function random(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const star = (r: () => number, cx: number, cy: number): P2[] => {
  const [a, b, p, q] = [0.3 * r(), 0.25 * r(), 6 * r(), 6 * r()];
  const size = 2 + 4 * r();
  return Array.from({ length: 128 }, (_, i) => {
    const t = (i / 128) * 2 * Math.PI;
    const far = size * (1 + a * Math.cos(2 * t + p) + b * Math.cos(3 * t + q));
    return [cx + far * Math.cos(t), cy + far * Math.sin(t)];
  });
};

describe('the wind over the barley', () => {
  it('has the curl and divergence that finite differences find', () => {
    const r = random(7);
    const F = field(WHIRLS);
    for (let i = 0; i < 200; i++) {
      const [x, y] = [-10 + 24 * r(), 24 * r()];
      expect(curlOfWind(WHIRLS, x, y)).toBeCloseTo(curlAt(F, x, y), 5);
      expect(spreadOfWind(WHIRLS, x, y)).toBeCloseTo(divergenceAt(F, x, y), 5);
    }
    expect(Number.isFinite(windAt(WHIRLS, -1, 11)[0])).toBe(true);
  });

  it('goes round one whirl by the closed form Γ(1 − exp(−R²/a²))', () => {
    const one = [WHIRLS[0]];
    for (const R of [0.5, 2, 5]) {
      const round = (whirls: Whirl[]) => circulation(field(whirls), polarCurvePath([-1, 11], () => R, () => 0));
      const out = (whirls: Whirl[]) => outwardFlux(field(whirls), polarCurvePath([-1, 11], () => R, () => 0));
      expect(round(one) - round([])).toBeCloseTo(96 * (1 - Math.exp(-R * R / 2.4 ** 2)), 7);
      expect(out(one)).toBeCloseTo(-25 * (1 - Math.exp(-R * R / 2.4 ** 2)), 7);
    }
  });

  it('hardly turns a wheel far from a whirl, though the air still goes round it', () => {
    const alone = (x: number) => windAt([WHIRLS[0]], x, 11)[1] - windAt([], x, 11)[1];
    const turning = curlOfWind([WHIRLS[0]], 9, 11) - curlOfWind([], 9, 11);
    expect(alone(9)).toBeCloseTo(96 / (2 * Math.PI * 10), 5);
    expect(alone(9)).toBeGreaterThan(1.5);
    expect(Math.abs(turning)).toBeLessThan(1e-6);
  });
});

describe('Green’s theorem on drawn loops', () => {
  it('gives the same totals round the edge and over the inside', () => {
    const r = random(11);
    for (let i = 0; i < 20; i++) {
      const loop = star(r, -4 + 10 * r(), 6 + 9 * r());
      const [edge, inside] = [end(edgeTally(WHIRLS, loop)), end(insideTally(WHIRLS, loop))];
      expect(edge.turning).toBeCloseTo(inside.turning, 3);
      expect(edge.spreading).toBeCloseTo(inside.spreading, 3);
    }
  });

  it('agrees with the module’s own area integral over a plain loop', () => {
    const loop = star(random(3), 0, 11);
    const inside = end(insideTally(WHIRLS, loop));
    expect(inside.turning).toBeCloseTo(regionIntegral((x, y) => curlOfWind(WHIRLS, x, y), loop, 400), 1);
    expect(inside.spreading).toBeCloseTo(regionIntegral((x, y) => spreadOfWind(WHIRLS, x, y), loop, 400), 1);
  });

  it('counts the ground of a crossed loop as often as the loop goes round it', () => {
    const eight: P2[] = Array.from({ length: 160 }, (_, i) => {
      const t = ((i + 0.5) / 160) * 2 * Math.PI;
      return [3.5 + 6 * Math.sin(t), 13 + 5 * Math.sin(t) * Math.cos(t) + 0.8 * Math.sin(t)];
    });
    const twice: P2[] = Array.from({ length: 160 }, (_, i) => {
      const t = ((i + 0.5) / 160) * 4 * Math.PI;
      const far = 3 + 1.6 * Math.cos(t / 2);
      return [-1 + far * Math.cos(t), 11 + far * Math.sin(t)];
    });
    for (const loop of [eight, twice]) {
      expect(crossesItself(loop)).toBe(true);
      const [edge, inside] = [end(edgeTally(WHIRLS, loop)), end(insideTally(WHIRLS, loop))];
      expect(edge.turning).toBeCloseTo(inside.turning, 3);
      expect(edge.spreading).toBeCloseTo(inside.spreading, 3);
      // The plainest possible sum: little squares, each times its winding number
      const [xs, ys] = [loop.map((p) => p[0]), loop.map((p) => p[1])];
      xs.push(xs[0]);
      ys.push(ys[0]);
      let sum = 0;
      const h = 0.08;
      for (let x = -8; x < 12; x += h) for (let y = 3; y < 20; y += h) {
        const turns = Math.round(windingNumber(xs, ys, x, y));
        if (turns) sum += turns * curlOfWind(WHIRLS, x, y) * h * h;
      }
      expect(Math.abs(inside.turning - sum)).toBeLessThan(1.5);
    }
    const alone = [WHIRLS[0]];
    const calm = (loop: P2[]) => end(insideTally(alone, loop)).spreading;
    // Going round the middle twice counts it nearly twice
    expect(calm(twice) / -25).toBeGreaterThan(1.3);
  });

  it('reads part of a total, and the whole at the end', () => {
    const tally = edgeTally(WHIRLS, star(random(5), 0, 10));
    expect(readTally(tally, 'turning', 0)).toBe(0);
    expect(readTally(tally, 'turning', 1)).toBe(tally.turning.at(-1));
    expect(readTally(tally, 'spreading', tally.at[7])).toBeCloseTo(tally.spreading[7], 9);
  });
});

describe('tidying a drawn stroke', () => {
  it('closes it, spaces it evenly and walks it anticlockwise', () => {
    const circle = samplePath(polarCurvePath([0, 10], () => 3, () => 0), 40);
    for (const stroke of [circle, [...circle].reverse()]) {
      const loop = tidyLoop(stroke)!;
      expect(loop).toHaveLength(128);
      expect(windingNumber([...loop, loop[0]].map((p) => p[0]), [...loop, loop[0]].map((p) => p[1]), 0, 10)).toBeCloseTo(1, 6);
      const steps = loop.map(([x, y], i) => Math.hypot(loop[(i + 1) % 128][0] - x, loop[(i + 1) % 128][1] - y));
      expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.1);
      expect(crossesItself(loop)).toBe(false);
    }
    expect(tidyLoop([[0, 0], [3, 0.1], [6, 0]])).toBeNull();
    expect(tidyLoop([[0, 0], [0, 0], [0, 0], [0, 0]])).toBeNull();
  });
});
