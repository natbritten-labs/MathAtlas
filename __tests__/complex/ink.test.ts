import { describe, expect, it } from 'vitest';
import { abs, add, arg, angleStep, cx, div, polar, scale, sub, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { AWAY, countInside, evenGain, glide, isAway, logAt, slopeAt, SLOTS, valueAt, type Ink } from '@/lib/complex/ink';
import { circle, turnsAlong } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';

const ink = (zeros: Complex[], poles: Complex[] = [], more: Partial<Ink> = {}): Ink => ({ zeros, poles, gain: ZERO, pull: 0, eye: ZERO, ...more });
const MIXED = ink([cx(-1.1, 0.3), cx(0.4, -0.7), cx(0.4, -0.7)], [cx(0.9, 0.5)], { gain: cx(0.2, 0.7), pull: 0.5, eye: cx(-0.2, 0.9) });
const PLACES = [cx(0.1, 0.2), cx(-1.4, -0.6), cx(1.7, 0.9), cx(0.3, 1.3), cx(-0.6, 0.1)];
const near = (a: Complex, b: Complex, digits = 9) => { expect(a.re).toBeCloseTo(b.re, digits); expect(a.im).toBeCloseTo(b.im, digits); };

describe('the function that carries the ink', () => {
  it('is z, then z², with every other point far away', () => {
    const rest = Array<Complex>(SLOTS - 2).fill(AWAY);
    for (const z of PLACES) {
      near(valueAt(ink([ZERO, AWAY, ...rest]), z), z, 2);
      near(valueAt(ink([ZERO, ZERO, ...rest]), z), formula('z^2').at(z.re, z.im), 2);
    }
  });

  it('agrees with the module’s formula parser', () => {
    const f = formula('exp(0.2+0.7i)*(z+1.1-0.3i)*(z-0.4+0.7i)^2/(z-0.9-0.5i)*exp(0.5/(z+0.2-0.9i))');
    const size = (a: Complex) => Math.sqrt(1 + abs(a) ** 2);
    const k = size(MIXED.poles[0]) / MIXED.zeros.reduce((s, a) => s * size(a), 1);
    for (const z of PLACES) near(valueAt(MIXED, z), scale(f.at(z.re, z.im), k), 8);
  });

  it('has the slope f′/f, the same from every direction', () => {
    for (const z of PLACES) for (let k = 0; k < 8; k++) {
      const step = polar(1e-5, (TAU * k) / 8);
      const [a, b] = [logAt(MIXED, sub(z, step)), logAt(MIXED, add(z, step))];
      near(div(cx(b.re - a.re, angleStep(a.im, b.im)), scale(step, 2)), slopeAt(MIXED, z), 5);
    }
  });

  it('keeps angles, and small circles round, away from critical points', () => {
    for (const z of PLACES) {
      const rays = Array.from({ length: 12 }, (_, k) => sub(valueAt(MIXED, add(z, polar(1e-4, (TAU * k) / 12))), valueAt(MIXED, z)));
      rays.forEach((ray, k) => {
        expect(Math.abs(angleStep((TAU * k) / 12, angleStep(arg(rays[0]), arg(ray))))).toBeLessThan(0.01);
        expect(abs(ray) / abs(rays[0])).toBeCloseTo(1, 2);
      });
    }
    // At 0 the derivative of z² is 0, and the angle there is doubled
    const square = ink([ZERO, ZERO]);
    expect(arg(valueAt(square, polar(0.01, 0.4))) - arg(valueAt(square, cx(0.01)))).toBeCloseTo(0.8, 9);
  });

  it('counts zeros less poles as the turns of f, measured by walking round', () => {
    const f = (re: number, im: number) => valueAt(MIXED, cx(re, im));
    for (const [c, r] of [[ZERO, 2.5], [cx(0.4, -0.7), 0.3], [cx(0.9, 0.5), 0.2], [cx(-1.1, 0.3), 0.3], [cx(1.6, -0.6), 0.2], [cx(0.6, -0.1), 0.8]] as const) {
      const n = countInside(MIXED, c, r);
      expect(turnsAlong(f, circle(c, r, 96))).toBe(n.zeros - n.poles);
    }
  });

  it('has an average ln|f| of 0 on the circle of size 1', () => {
    const points = { zeros: [cx(-1.6, 0.2), cx(0.3, -0.5)], poles: [cx(0.1, 0.6), cx(2, 1)] };
    const f = ink(points.zeros, points.poles, { gain: cx(evenGain(points)) });
    const mean = circle(ZERO, 1, 4000).reduce((s, z) => s + logAt(f, z).re, 0) / 4000;
    expect(mean).toBeCloseTo(0, 6);
    expect(evenGain(ink([ZERO, ZERO]))).toBe(0);
  });

  it('has size 1 all round that circle when each zero has its mirrored pole', () => {
    const zeros = [cx(-0.45, 0.2), cx(0.5, 0.3), cx(0.02, -0.5)];
    const poles = zeros.map((a) => polar(1 / abs(a), arg(a)));
    const f = ink(zeros, poles, { gain: cx(evenGain({ zeros, poles })) });
    for (const z of circle(ZERO, 1, 40)) expect(abs(valueAt(f, z))).toBeCloseTo(1, 9);
  });
});

describe('moving from one function to the next', () => {
  it('stays complex differentiable at every moment, off its poles', () => {
    const [a, b] = [ink([ZERO, AWAY], [AWAY]), ink([cx(-1, 0.2), cx(1.2, 0.4)], [cx(0.3, -0.8)])];
    for (let t = 0; t <= 1; t += 0.1) {
      const f = ink(a.zeros.map((z, i) => glide(z, b.zeros[i], t)), a.poles.map((z, i) => glide(z, b.poles[i], t)));
      for (const z of PLACES) {
        const slope = (step: Complex) => div(sub(valueAt(f, add(z, step)), valueAt(f, sub(z, step))), scale(step, 2));
        const [east, north] = [slope(cx(1e-5)), slope(cx(0, 1e-5))];
        expect(abs(sub(east, north))).toBeLessThan(1e-4 * (1 + abs(east)));
      }
    }
  });

  it('starts and ends in the right places, and comes in from far away', () => {
    const to = cx(0.4, -0.3);
    expect(glide(AWAY, to, 0)).toEqual(AWAY);
    expect(glide(AWAY, to, 1)).toEqual(to);
    expect(isAway(glide(AWAY, to, 0.001))).toBe(true);
    let before = Infinity;
    for (let t = 0.05; t < 1; t += 0.05) { const d = abs(sub(glide(AWAY, to, t), to)); expect(d).toBeLessThan(before); before = d; }
  });

  it('is unchanged by a zero and a pole born together', () => {
    const at = cx(0.7, 0.7);
    for (const z of PLACES) near(valueAt({ ...MIXED, zeros: [...MIXED.zeros, at], poles: [...MIXED.poles, at] }, z), valueAt(MIXED, z));
  });
});
