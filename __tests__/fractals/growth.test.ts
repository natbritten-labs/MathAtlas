import { describe, expect, it } from 'vitest';
import { cx } from '@/lib/complex/arithmetic';
import { Cluster, SITE_THRESHOLD, brownianPath, heightDifferences, landscape, meanSquareMoves, percolate, percolationField, randomDiscs, refineBrownian, thresholdOf } from '@/lib/fractals/random';
import { fitLine } from '@/lib/fractals/dimension';
import { discShares, fromRoots, newtonFate, newtonOrbit, polynomialRoots } from '@/lib/fractals/newton';
import { attractingCycle, bulbAngles, bulbRoot, externalRay, rotationNumber } from '@/lib/fractals/bulbs';
import { colourTable, FRACTAL_PALETTES, shade } from '@/lib/fractals/coloring';

const slope = (x: number[], y: number[]) => fitLine(x.map(Math.log), y.map(Math.log))!.slope;

describe('Brownian motion', () => {
  it('covers a mean squared distance in proportion to the time', () => {
    const p = brownianPath(40000, 5);
    const lags = [1, 4, 16, 64, 256];
    expect(slope(lags, meanSquareMoves(p, lags))).toBeCloseTo(1, 1);
  });
  it('keeps old points when refined, and the same statistics', () => {
    const p = brownianPath(512, 5);
    const q = refineBrownian(p, 6);
    for (let k = 0; k <= 512; k++) expect(q[4 * k]).toBe(p[2 * k]);
    expect(meanSquareMoves(q, [1])[0] * 2).toBeCloseTo(meanSquareMoves(p, [1])[0], 3);
  });
});

describe('landscapes', () => {
  it.each([0.2, 0.5, 0.85])('has height differences growing as distance to the power %s', (H) => {
    const lags = [2, 4, 8, 16, 32];
    // Mean squares are averaged over many landscapes before the fit, or a few smooth ones would tip it.
    const squares = lags.map(() => 0);
    for (let seed = 1; seed <= 60; seed++) {
      const { side, heights } = landscape(7, H, seed);
      heightDifferences(heights, side, lags).forEach((d, i) => (squares[i] += d * d));
    }
    expect(Math.abs(slope(lags, squares) / 2 - H)).toBeLessThan(0.06);
  });
  it('is finite at every setting', () => {
    for (const H of [0, 0.5, 1]) expect(landscape(5, H, 9).heights.every(Number.isFinite)).toBe(true);
  });
});

describe('diffusion-limited aggregation', () => {
  it('grows a connected cluster of dimension near 1.7', () => {
    const c = new Cluster(401, 11);
    while (c.xs.length < 6000 && c.add());
    expect(c.xs.length).toBe(6000);
    for (let k = 1; k < 200; k++) {
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const other = c.grid[(c.ys[k] + dy) * c.side + c.xs[k] + dx];
        return other > 0 && other <= k;
      });
      expect(near).toBe(true);
    }
    const radii = [8, 12, 18, 27, 40, 60];
    const D = slope(radii, c.massWithin(radii));
    expect(D).toBeGreaterThan(1.5);
    expect(D).toBeLessThan(1.85);
  });
  it('stops at the edge of a small lattice', () => {
    const c = new Cluster(61, 2);
    for (let k = 0; k < 3000 && c.add(); k++);
    expect(c.full).toBe(true);
    expect(c.add()).toBe(false);
  });
});

describe('percolation', () => {
  it('labels clusters correctly on a small sheet', () => {
    const f = Float32Array.from([0, 1, 0, 0, 1, 0, 0, 0, 0]);
    const r = percolate(f, 3, 0.5);
    expect(r.sizes).toEqual([0, 7]);
    expect(r.spanning.size).toBe(1);
    expect(percolate(f, 3, 0).largest).toBe(0);
    expect(percolate(f, 3, 1.01).sizes).toEqual([0, 9]);
  });
  it('spans near the published threshold', () => {
    const t = Array.from({ length: 12 }, (_, s) => thresholdOf(percolationField(96, s + 1), 96));
    expect(Math.abs(t.reduce((a, b) => a + b) / 12 - SITE_THRESHOLD)).toBeLessThan(0.015);
  });
  it('drops discs with the cover asked for', () => {
    const d = randomDiscs(100, 0.1, 3);
    expect(d.reduce((s, { r }) => s + Math.PI * r * r, 0)).toBeCloseTo(0.1, 9);
  });
});

describe('Newton’s method', () => {
  const roots = [0, 1, 2].map((k) => cx(Math.cos((2 * Math.PI * k) / 3), Math.sin((2 * Math.PI * k) / 3)));
  const cube = fromRoots(roots);
  it('builds z³ − 1 and finds its roots again', () => {
    expect(cube[0].re).toBeCloseTo(-1, 12);
    expect(cube[1].re).toBeCloseTo(0, 12);
    for (const r of polynomialRoots(cube)) expect(Math.min(...roots.map((q) => Math.hypot(q.re - r.re, q.im - r.im)))).toBeLessThan(1e-12);
    const deg7 = [cx(-3), cx(1), cx(0), cx(0), cx(0), cx(0), cx(0), cx(2)];
    for (const r of polynomialRoots(deg7)) expect(newtonOrbit(deg7, r, 1, 1)[1]).toBeTruthy();
  });
  it('sends each start to a root, with the threefold symmetry of the problem', () => {
    expect(newtonFate(cube, roots, 2, 0.1).root).toBe(0);
    const [c, s] = [Math.cos((2 * Math.PI) / 3), Math.sin((2 * Math.PI) / 3)];
    for (const [x, y] of [[0.3, 0.8], [-1.2, 0.1], [0.05, 0.4]]) {
      const a = newtonFate(cube, roots, x, y).root;
      expect(newtonFate(cube, roots, c * x - s * y, s * x + c * y).root).toBe((a + 1) % 3);
    }
    expect(newtonFate(cube, roots, 0, 0).root).toBe(-1);
  });
  it('finds all three colours in small discs about boundary points', () => {
    // 0 is on the boundary, and so are its preimages: 2z³ + 1 = 0.
    const b = cx(-Math.cbrt(0.5), 0);
    for (const r of [0.1, 1e-3, 1e-6]) expect(discShares(cube, roots, b, r).slice(0, 3).every((v) => v > 0)).toBe(true);
    expect(discShares(cube, roots, cx(1, 0), 0.1)[0]).toBe(1);
  });
  it('has starts that never settle for z³ − 2z + 2', () => {
    const p = [cx(2), cx(-2), cx(0), cx(1)];
    const r = polynomialRoots(p);
    expect(newtonFate(p, r, 0, 0, 1, 500).root).toBe(-1);
    expect(newtonFate(p, r, 0.02, 0.01, 1, 500).root).toBe(-1);
    expect(newtonOrbit(p, cx(0), 1, 4).map((z) => z.re)).toEqual([0, 1, 0, 1, 0]);
    expect(discShares(p, r, cx(0), 0.05)[3]).toBe(1);
  });
});

describe('inside the Mandelbrot set', () => {
  it('finds periods and fractions', () => {
    const at = (re: number, im: number) => attractingCycle(cx(re, im));
    expect(at(0, 0)!.period).toBe(1);
    expect(at(-1, 0)!.period).toBe(2);
    expect(at(-0.1226, 0.7449)!.period).toBe(3);
    expect(at(-1.7549, 0)!.period).toBe(3);
    expect(at(0.5, 0.5)).toBeNull();
    expect(at(-2, 0)).toBeNull();
    for (const [p, q] of [[1, 2], [1, 3], [2, 3], [1, 4], [1, 5], [2, 5], [3, 5], [3, 7], [3, 8]]) {
      // Just outside the cardioid at the bulb's root.
      const r = bulbRoot(p, q);
      const t = (2 * Math.PI * p) / q;
      // outward normal is the direction of c′(θ) turned by −90°
      const [dx, dy] = [-Math.sin(t) / 2 + Math.sin(2 * t) / 2, Math.cos(t) / 2 - Math.cos(2 * t) / 2];
      const l = Math.hypot(dx, dy);
      const d = (0.5 * Math.sin((Math.PI * p) / q)) / q ** 2;
      const c = cx(r.re + (d * dy) / l, r.im - (d * dx) / l);
      const cycle = attractingCycle(c)!;
      expect(cycle.period, `${p}/${q}`).toBe(q);
      expect(rotationNumber(c, cycle)).toEqual({ p, q });
    }
    expect(rotationNumber(cx(-1.7549, 0), at(-1.7549, 0)!)).toBeNull();
  });
  it('knows the angles of bulbs', () => {
    expect(bulbAngles(1, 2)).toEqual({ low: 1, high: 2, over: 3 });
    expect(bulbAngles(1, 3)).toEqual({ low: 1, high: 2, over: 7 });
    expect(bulbAngles(2, 3)).toEqual({ low: 5, high: 6, over: 7 });
    expect(bulbAngles(2, 5)).toEqual({ low: 9, high: 10, over: 31 });
    expect(bulbAngles(1, 4)).toEqual({ low: 1, high: 2, over: 15 });
  });
  it('lands rays where they should: 1/2 at −2, 1/6 at i, 1/4 near −0.228 + 1.115i', () => {
    const end = (p: number, q: number) => externalRay(p, q, null).points.at(-1)!;
    expect(end(1, 2).re).toBeCloseTo(-2, 9);
    expect(end(1, 6).im).toBeCloseTo(1, 9);
    expect(end(1, 6).re).toBeCloseTo(0, 9);
    expect(end(1, 4).re).toBeCloseTo(-0.2282, 3);
    expect(end(1, 4).im).toBeCloseTo(1.1151, 3);
  });
  it('lands both rays of a bulb near its root, slowly', () => {
    for (const [p, q] of [[1, 2], [1, 3], [2, 5]]) {
      const { low, high, over } = bulbAngles(p, q);
      const root = bulbRoot(p, q);
      for (const a of [low, high]) {
        const e = externalRay(a, over, null).points.at(-1)!;
        expect(Math.hypot(e.re - root.re, e.im - root.im), `${a}/${over}`).toBeLessThan(0.05);
      }
    }
  });
  it('lands rays of Julia sets: angle 0 at the fixed point β', () => {
    const e = externalRay(0, 1, cx(-1, 0)).points.at(-1)!;
    expect(e.re).toBeCloseTo((1 + Math.sqrt(5)) / 2, 9);
  });
});

it('shades every value with a real colour', () => {
  const out = new Uint8ClampedArray(4);
  for (const p of FRACTAL_PALETTES) {
    expect(colourTable(p)).toHaveLength(2048);
    for (const s of ['smooth', 'bands', 'distance'] as const) for (const mu of [-1, 0, 3.7, 1e5]) {
      shade(mu, 0.5, 2, colourTable(p), s, out, 0);
      expect(out[3]).toBe(255);
    }
  }
});
