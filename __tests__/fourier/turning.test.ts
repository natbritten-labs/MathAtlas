import { describe, expect, it } from 'vitest';
import { epicycles, errorByCount, penAt, presetCurve, resampleClosed, traceCurve, type Pt } from '@/lib/fourier/epicycles';
import { PICTURES } from '@/lib/fourier/pictures';
import { CIRCLES, curveOf, FINE, machineFor, missBy, roundAndRound, SAMPLES, thereAndBack } from '@/lib/fourier/turning';

const stroke: Pt[] = [[-1, 0.2], [-0.4, 0.6], [0.1, -0.3], [0.7, 0.1], [0.9, 0.8]];

describe('the circles that draw a line', () => {
  it('start from the same places as the resampling in epicycles.ts', () => {
    const star = presetCurve('star');
    const ours = roundAndRound(star, SAMPLES);
    resampleClosed(star, 512).forEach(([x, y], j) => expect(Math.hypot(ours[2 * j][0] - x, ours[2 * j][1] - y)).toBeLessThan(1e-9));
  });

  it('agree with the slow transform in epicycles.ts', () => {
    const star = presetCurve('star');
    const slow = epicycles(roundAndRound(star, SAMPLES));
    const { centre, circles } = machineFor(star, true);
    expect(circles.length).toBe(CIRCLES);
    expect(centre[0]).toBeCloseTo(slow[0].coef.re, 10);
    expect(centre[1]).toBeCloseTo(slow[0].coef.im, 10);
    const byFreq = new Map(slow.map((c) => [c.freq, c.coef]));
    for (const c of circles) {
      expect(c.re).toBeCloseTo(byFreq.get(c.freq)!.re, 10);
      expect(c.im).toBeCloseTo(byFreq.get(c.freq)!.im, 10);
    }
    const errors = errorByCount(slow);
    for (const n of [0, 1, 3, 10, 50]) expect(missBy({ centre, circles }, n)).toBeCloseTo(errors[n + 1], 9);
  });

  it('draw the curve you get by adding them one at a time', () => {
    const heart = presetCurve('heart');
    const slow = epicycles(roundAndRound(heart, SAMPLES));
    for (const n of [1, 2, 7, 40]) {
      const { x, y } = curveOf(machineFor(heart, true), n);
      const trace = traceCurve(slow, n + 1, FINE);
      for (let j = 0; j < FINE; j += 37) expect(Math.hypot(x[j] - trace[j][0], y[j] - trace[j][1])).toBeLessThan(1e-9);
    }
  });

  it('let a circle grow smoothly from nothing', () => {
    const machine = machineFor(presetCurve('heart'), true);
    const at = (n: number) => curveOf(machine, n).x[100];
    const [three, half, four] = [at(3), at(3.5), at(4)];
    expect(half).toBeCloseTo((three + four) / 2, 12);
  });

  it('pass through every sample when they are all there', () => {
    for (const { line, closed } of [...PICTURES.map((p) => ({ line: p.line, closed: true })), { line: stroke, closed: false }]) {
      const samples = closed ? roundAndRound(line, SAMPLES) : thereAndBack(line, SAMPLES);
      const { x, y } = curveOf(machineFor(line, closed), CIRCLES);
      samples.forEach(([a, b], j) => expect(Math.hypot(x[2 * j] - a, y[2 * j] - b)).toBeLessThan(1e-8));
    }
  });
});

describe('a line whose ends do not meet', () => {
  it('is drawn from one end to the other and back, without a jump', () => {
    const p = thereAndBack(stroke, 512);
    expect(p[0]).toEqual(stroke[0]);
    expect(p[256][0]).toBeCloseTo(0.9, 9);
    expect(p[256][1]).toBeCloseTo(0.8, 9);
    for (let j = 1; j < 512; j++) expect(p[j]).toEqual(p[512 - j]);
    const steps = p.map((q, j) => Math.hypot(q[0] - p[(j + 1) % 512][0], q[1] - p[(j + 1) % 512][1]));
    const long = stroke.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - stroke[i - 1][0], q[1] - stroke[i - 1][1]) : 0), 0);
    // The pendulum's top speed is π/2 times its average
    expect(Math.max(...steps)).toBeLessThanOrEqual(((long * 2) / 512) * (Math.PI / 2) + 1e-9);
  });

  it('gives pairs of equal circles that turn opposite ways', () => {
    const { circles } = machineFor(stroke, false);
    for (let i = 0; i < 100; i += 2) {
      expect(circles[i].freq).toBe(-circles[i + 1].freq);
      expect(circles[i].radius).toBeCloseTo(circles[i + 1].radius, 9);
    }
  });

  it('straight ones need only the two largest', () => {
    const machine = machineFor([[0, 0], [2, 1]], false);
    expect(missBy(machine, 2)).toBeLessThan(1e-6);
  });

  it('copes with a line that has no length', () => {
    const { circles, centre } = machineFor([[0.3, 0.1], [0.3, 0.1]], false);
    expect(centre[0]).toBeCloseTo(0.3, 12);
    expect(circles.every((c) => c.radius < 1e-12)).toBe(true);
  });
});

describe('the hummingbird’s first circles', () => {
  it('are what the opening says: the second is smaller and turns twice as fast the other way', () => {
    const { circles } = machineFor(PICTURES[0].line, true);
    expect([circles[0].freq, circles[1].freq]).toEqual([1, -2]);
    expect(circles[1].radius).toBeLessThan(circles[0].radius / 2);
    const slow = epicycles(roundAndRound(PICTURES[0].line, SAMPLES));
    expect(penAt(slow, 2, 0)[0]).toBeCloseTo(curveOf(machineFor(PICTURES[0].line, true), 1).x[0], 9);
  });
});
