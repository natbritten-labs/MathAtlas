import { describe, expect, it } from 'vitest';
import { countBends, createFlow, crossing, curvatures, flowLine, lengthOf, LIFETIME, roundness, settle, signedArea, spread, type Flow, type Line } from '@/lib/geometric-flows/agate';
import { SHAPES, wildLine } from '@/lib/geometric-flows/wild-lines';

const ring = (n: number, at: (a: number) => [number, number]): Line => Float64Array.from({ length: 2 * n }, (_, i) => at((2 * Math.PI * (i >> 1)) / n)[i % 2]);
const run = (p: Line, time: number, steps: number) => { const go = createFlow(p.length / 2); for (let i = 0; i < steps; i++) go(p, time / steps); return p; };
const lineOf = (f: Flow, k: number) => f.lines.subarray(2 * k * f.count, 2 * (k + 1) * f.count);
/** Winding number, which does not use anything from the solver */
function inside(p: ArrayLike<number>, x: number, y: number): boolean {
  let hit = false;
  const n = p.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit;
  }
  return hit;
}
const flows = Object.fromEntries(SHAPES.map((s) => [s, flowLine(wildLine(s))]));

describe('the solver against exact solutions', () => {
  it('shrinks a circle as √(r² − 2t)', () => {
    const p = run(ring(400, (a) => [Math.cos(a), Math.sin(a)]), 0.48, 2000);
    const r = Math.sqrt(1 - 2 * 0.48);
    for (let i = 0; i < p.length; i += 40) expect(Math.hypot(p[i], p[i + 1])).toBeCloseTo(r, 3);
  });

  it('follows the paperclip cos x = e^t cosh y, which is an exact solution', () => {
    // cos x = e^t cosh y, for t from −1 up to 0, where it vanishes
    const oval = (t: number) => {
      const half = Math.acos(Math.exp(t));
      const top = Array.from({ length: 4001 }, (_, i): [number, number] => {
        const x = half * Math.cos((Math.PI * i) / 4000);
        return [x, Math.acosh(Math.max(1, Math.cos(x) / Math.exp(t)))];
      });
      return spread([...top, ...top.slice(1, -1).reverse().map(([x, y]) => [x, -y])].flat(), 600);
    };
    const p = run(oval(-1), 0.7, 3000);
    for (let i = 0; i < p.length; i += 2) expect(Math.abs(Math.exp(-0.3) * Math.cosh(p[i + 1]) - Math.cos(p[i]))).toBeLessThan(1.5e-3);
  });

  it('becomes more exact with smaller steps, as the square of the step', () => {
    const start = () => ring(300, (a) => [1.5 * Math.cos(a), 0.7 * Math.sin(a)]);
    const ends = [20, 40, 80, 1280].map((n) => run(start(), 0.2, n));
    const off = ends.slice(0, 3).map((p) => p.reduce((m, v, i) => Math.max(m, Math.abs(v - ends[3][i])), 0));
    expect(off[0] / off[1]).toBeGreaterThan(3);
    expect(off[1] / off[2]).toBeGreaterThan(3);
  });
});

describe.each(SHAPES)('the %s', (shape) => {
  const f = flows[shape];
  const last = f.times.length - 1;

  it('starts from a line with area π that does not cross itself', () => {
    const p = wildLine(shape);
    expect(crossing(p)).toBeNull();
    expect(signedArea(p)).toBeCloseTo(Math.PI, 6);
  });

  it('loses area at the rate 2π, within a thousandth of the whole', () => {
    for (let k = 0; k <= last; k++) expect(Math.abs(f.areas[k] - (Math.PI - 2 * Math.PI * LIFETIME * f.times[k])) / Math.PI).toBeLessThan(1e-3);
    expect(f.areas[last] / Math.PI).toBeLessThan(1e-3);
  });

  it('only grows shorter, and never gains a bend', () => {
    for (let k = 1; k <= last; k++) {
      expect(f.lengths[k]).toBeLessThan(f.lengths[k - 1]);
      expect(f.bends[k]).toBeLessThanOrEqual(f.bends[k - 1]);
    }
    expect(f.bends[0]).toBeGreaterThan(0);
    expect(f.bends[last]).toBe(0);
  });

  it('never touches itself', () => {
    for (let k = 0; k <= last; k += 6) expect(crossing(lineOf(f, k))).toBeNull();
  });

  it('is nested in order once its bays are gone, and grows rounder until it is a circle', () => {
    const from = f.bends.indexOf(0);
    for (let k = from + 1; k <= last; k++) {
      const [outer, inner] = [lineOf(f, k - 1), lineOf(f, k)];
      for (let i = 0; i < inner.length; i += 50) expect(inside(outer, inner[i], inner[i + 1])).toBe(true);
      expect(roundness(f.areas[k], f.lengths[k])).toBeGreaterThan(roundness(f.areas[k - 1], f.lengths[k - 1]) - 1e-5);
    }
    const late = f.times.findIndex((t) => t > 0.99);
    expect(roundness(f.areas[late], f.lengths[late])).toBeGreaterThan(0.995);
  });

  it('keeps moments close enough together to fill in between', () => {
    for (let k = 1; k <= last; k++) {
      const [a, b] = [lineOf(f, k - 1), lineOf(f, k)];
      for (let i = 0; i < a.length; i += 2) expect(Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1])).toBeLessThan(0.03);
    }
  });
});

describe('bays', () => {
  it('fill: the line first goes outwards there, so early moments are not nested', () => {
    const [a, b] = [lineOf(flows.star, 0), lineOf(flows.star, 12)];
    let out = 0;
    for (let i = 0; i < b.length; i += 2) if (!inside(a, b[i], b[i + 1])) out++;
    expect(out).toBeGreaterThan(50);
    expect(out).toBeLessThan(b.length / 2);
  });
});

describe('tools', () => {
  it('finds a crossing where there is one', () => {
    const eight = ring(200, (a) => [Math.sin(2 * a + 0.1), Math.sin(a + 0.05)]);
    const at = crossing(eight)!;
    expect(Math.hypot(...at)).toBeLessThan(0.01);
  });

  it('measures curvature, length and bends', () => {
    const p = ring(500, (a) => [2 * Math.cos(a), 2 * Math.sin(a)]);
    for (const k of curvatures(p)) expect(k).toBeCloseTo(0.5, 6);
    expect(lengthOf(p)).toBeCloseTo(4 * Math.PI, 3);
    expect(countBends(p)).toBe(0);
    expect(countBends(ring(500, (a) => [(1 + 0.4 * Math.cos(3 * a)) * Math.cos(a), (1 + 0.4 * Math.cos(3 * a)) * Math.sin(a)]))).toBe(6);
  });

  it('settles a line that runs clockwise', () => {
    const p = settle(ring(300, (a) => [5 + Math.cos(a), 3 - 2 * Math.sin(a)]));
    expect(signedArea(p)).toBeCloseTo(Math.PI, 9);
    expect(Math.abs(p.reduce((s, v) => s + v, 0))).toBeLessThan(1e-6);
  });
});
