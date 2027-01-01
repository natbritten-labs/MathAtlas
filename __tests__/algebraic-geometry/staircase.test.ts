import { describe, expect, it } from 'vitest';
import { directions, resolve, summary, transform } from '@/lib/algebraic-geometry/blowup';
import { compile, diff, equal, poly } from '@/lib/algebraic-geometry/poly';
import { CURVES, directionOf, farFrom, onStairs, rise, stepAngle, stepOver, STEPS, stripTerms, TALL, valueAt, type Curve, type CurveId } from '@/lib/algebraic-geometry/staircase';

const IDS = Object.keys(CURVES) as CurveId[];
const ALL: [string, Curve][] = IDS.flatMap((id) => CURVES[id].map((c, i): [string, Curve] => [`${id} ${i}`, c]));
const walk = (c: Curve, n = 200) => Array.from({ length: n + 1 }, (_, i) => c.from + ((c.to - c.from) * i) / n);
const slopes = (c: Curve) => directions(c.poly).real.map((d) => d.value);

describe('the staircase over the floor', () => {
  it.each(ALL)('%s: every lifted point lies straight above a point of the old curve', (_, c) => {
    for (const t of walk(c)) {
      const { r, a } = onStairs(c, t);
      const [x, y] = [r * Math.cos(a), r * Math.sin(a)];
      expect(valueAt(c, x, y)).toBeCloseTo(0, 9);
      expect(Math.hypot(x, y)).toBeLessThan(1 + 1e-6);
      // and the run gives the same place
      const p = c.at(t);
      expect(x * c.reach).toBeCloseTo(p.x, 9);
      expect(y * c.reach).toBeCloseTo(p.x * p.slope, 9);
    }
  });

  it.each(ALL)('%s: the run finds every branch of the curve', (_, c) => {
    // Count the curve's crossings of upright lines, and compare with how often the run crosses them
    const f = compile(c.poly);
    for (const x0 of [-0.61, -0.37, 0.43, 0.77]) {
      const inside = Math.sqrt(1 - x0 * x0) * c.reach;
      let crossings = 0;
      for (let k = 0; k < 4000; k++) {
        const [p, q] = [k, k + 1].map((v) => f(x0 * c.reach, ((v - 2000) / 2000) * inside));
        if (p < 0 !== q < 0) crossings++;
      }
      const xs = walk(c, 4000).map((t) => c.at(t).x - x0 * c.reach);
      expect(xs.filter((v, i) => i && v < 0 !== xs[i - 1] < 0)).toHaveLength(crossings);
    }
  });

  it('gives both halves of a line one height, which the direction alone decides', () => {
    for (let k = 0; k < 97; k++) {
      const a = (k / 97) * Math.PI - Math.PI / 2 + 0.01;
      const places = [0.2, 0.9, -0.3, -1].map((r) => directionOf(r * Math.cos(a), r * Math.sin(a)));
      for (const b of places) expect(b).toBeCloseTo(a, 12);
    }
    // A step is a straight line of the floor: its middle line stays under it from end to end
    for (let s = 1; s < STEPS; s++) for (const r of [-1, -0.4, 0.3, 0.8]) {
      expect(stepOver(r * Math.cos(stepAngle(s)), r * Math.sin(stepAngle(s)))).toBe(s);
    }
  });

  it('climbs all the way, and the top step lies over the same line as the lowest', () => {
    expect(rise(0, 1)).toBe(0);
    expect(rise(1, 1)).toBeCloseTo(TALL, 12);
    expect(Math.abs(Math.sin(stepAngle(STEPS) - stepAngle(0)))).toBeLessThan(1e-12);
    for (const lift of [0.2, 0.5, 0.8, 1]) for (let k = 1; k <= 60; k++) expect(rise(k / 60, lift)).toBeGreaterThanOrEqual(rise((k - 1) / 60, lift));
    for (let k = 0; k <= 10; k++) { expect(rise(k / 10, 0)).toBe(0); expect(rise(k / 10, 1)).toBeCloseTo((k / 10) * TALL, 12); }
  });
});

describe('the equation of the lifted curve', () => {
  it.each(ALL)('%s: agrees with the substitution y = xs, and with x = ys', (_, c) => {
    const [X, Y] = (['x', 'y'] as const).map((chart) => compile(transform(c.poly, chart)));
    const strip = stripTerms(c);
    const m = strip[0].i + strip[0].j - strip[0].d;
    for (const a of [-1.2, -0.5, 0.3, 1.1]) for (const r of [-0.9, -0.2, 0.4, 1.3]) {
      const [C, S] = [Math.cos(a), Math.sin(a)];
      const g = strip.reduce((v, t) => v + t.c * C ** t.i * S ** t.j * r ** t.d, 0);
      expect(g).toBeCloseTo(C ** m * X(r * C, S / C), 10);
      expect(g).toBeCloseTo(S ** m * Y(C / S, r * S), 10);
      // Away from the new line it is the old equation divided by a power of r
      expect(g * r ** m).toBeCloseTo(compile(c.poly)(r * C, r * S), 10);
    }
  });

  it('is the lesson’s s² = 1 + x for the loop', () => {
    expect(equal(transform(CURVES.loop[0].poly, 'x'), poly('y^2 - 1 - x', 'xy'))).toBe(true);
    expect(equal(transform(CURVES.cusp[0].poly, 'x'), poly('y^2 - x', 'xy'))).toBe(true);
  });

  it.each(ALL)('%s: branches meet the shaft in their own directions', (_, c) => {
    const met = c.through.map((t) => { expect(onStairs(c, t).r).toBeCloseTo(0, 12); return c.at(t).slope; });
    expect([...new Set(met)].map((v) => v + 0).sort((a, b) => a - b)).toEqual(slopes(c));
  });

  it('sends the two branches of the loop to slopes 1 and −1, half the tower apart', () => {
    expect(slopes(CURVES.loop[0])).toEqual([-1, 1]);
    const [low, high] = CURVES.loop[0].through.map((t) => rise((onStairs(CURVES.loop[0], t).a + Math.PI / 2) / Math.PI, 1));
    expect(high - low).toBeCloseTo(TALL / 2, 12);
    expect(slopes(CURVES.three[0])).toEqual([-1, 0, 1]);
  });
});

describe('what has become smooth', () => {
  /** The size of the gradient of the lifted equation, where it meets the new line x = 0 at slope s */
  const gradient = (c: Curve, s: number) => {
    const g = transform(c.poly, 'x');
    expect(compile(g)(0, s)).toBe(0);
    return Math.hypot(compile(diff(g, 0))(0, s), compile(diff(g, 1))(0, s));
  };
  it('the crossing, the cusp and the three branches, after one lift', () => {
    for (const id of ['loop', 'cusp', 'three'] as const) {
      for (const s of slopes(CURVES[id][0])) expect(gradient(CURVES[id][0], s)).toBeGreaterThan(0.5);
      expect(summary(resolve(CURVES[id][0].poly))).toMatchObject({ exact: true, blowups: 1 });
      expect(CURVES[id]).toHaveLength(1);
    }
  });

  it('the touching branches only after two', () => {
    const [first, second] = CURVES.touch;
    expect(slopes(first)).toEqual([0]);
    expect(gradient(first, 0)).toBe(0);
    expect(equal(transform(first.poly, 'x'), second.poly)).toBe(true);
    for (const s of slopes(second)) expect(gradient(second, s)).toBeGreaterThan(0.5);
    expect(summary(resolve(first.poly))).toMatchObject({ exact: true, blowups: 2 });
  });
});

describe('the distance used to draw the path', () => {
  it.each(ALL)('%s: is nothing on the path, and right beside it', (_, c) => {
    const pitch = TALL / Math.PI;
    for (const t of walk(c, 60)) {
      const { r, a } = onStairs(c, t);
      const next = onStairs(c, t + 1e-4);
      expect(farFrom(c, r, a, pitch)).toBeLessThan(1e-6);
      // Step off at a right angle to the path, on the stairs
      const k = Math.hypot(r, pitch);
      const [u, v] = [next.r - r, (next.a - a) * k];
      const long = Math.hypot(u, v);
      const off = 0.004;
      // Where touching branches still meet there is no one direction to step off from
      if (Math.abs(r) < 0.08 && c === CURVES.touch[0]) continue;
      expect(farFrom(c, r - (v / long) * off, a + ((u / long) * off) / k, pitch) / off).toBeCloseTo(1, 0);
    }
  });

  it('keeps its width where the two branches cross on the flat floor', () => {
    // There the curve is as good as the two lines y = x and y = −x
    for (const r of [0.005, 0.01, 0.02]) for (let a = -1.5; a < 1.55; a += 0.1) {
      const true2 = r * Math.min(Math.abs(Math.sin(a - Math.PI / 4)), Math.abs(Math.sin(a + Math.PI / 4)));
      expect(Math.abs(farFrom(CURVES.loop[0], r, a, 0) - true2)).toBeLessThan(0.16 * r);
    }
  });
});
