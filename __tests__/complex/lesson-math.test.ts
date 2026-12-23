import { describe, expect, it } from 'vitest';
import { abs, add, cx, formatComplex, mul, ONE, polar, scale, sub, TAU, type Complex } from '@/lib/complex/arithmetic';
import { balance, hasCuts, runningLog, singularitiesOf } from '@/lib/complex/bookkeeping';
import { integratePath, overTwoPiI } from '@/lib/complex/contour';
import { cardano } from '@/lib/complex/cubic';
import { fringeField, fringeInverse, fringePoint } from '@/lib/complex/flow';
import { circle } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';
import { applyMobius, crossRatio, throughThree, withCrossRatio } from '@/lib/complex/mobius';
import { arcIntegral, betaIntegral, innerPole, keyhole, lineIntegral, trigIntegral } from '@/lib/complex/realIntegrals';
import { middleSize, squash } from '@/components/ComplexAnalysis/shared/squash';

const near = (a: Complex, b: Complex, digits = 8) => expect(abs(sub(a, b)), `${formatComplex(a, 6)} against ${formatComplex(b, 6)}`).toBeLessThan(10 ** -digits);

describe('Cardano’s rule', () => {
  it('finds 4 for Bombelli’s cubic by way of 2 + i and 2 − i', () => {
    const { radicand, pairs } = cardano(15, 4);
    expect(radicand).toBe(-121);
    const four = pairs.find((p) => abs(sub(p.x, cx(4))) < 1e-9)!;
    expect(four).toBeDefined();
    expect(Math.abs(Math.abs(four.u.im) - 1)).toBeLessThan(1e-9);
    near(add(four.u, four.v), cx(4));
  });

  it('begins with real cube roots whenever the square root is real', () => {
    for (let p = -12; p <= 20; p++)
      for (let q = -30; q <= 30; q++) {
        const { radicand, pairs } = cardano(p, q);
        if (radicand >= 0) expect(Math.abs(pairs[0].u.im) + Math.abs(pairs[0].v.im) + Math.abs(pairs[0].x.im), `${p},${q}`).toBeLessThan(1e-12);
      }
  });

  it('solves x³ = px + q for a spread of p and q', () => {
    for (let p = -12; p <= 20; p += 2) for (let q = -30; q <= 30; q += 3) for (const { x } of cardano(p, q).pairs) expect(abs(sub(mul(x, mul(x, x)), add(scale(x, p), cx(q))))).toBeLessThan(1e-7);
  });
});

describe('balancing a loop', () => {
  it('the residues inside, with turns, equal the integral', () => {
    const f = formula('(z+2)/(z*(z^2+1))');
    const list = singularitiesOf(f, 3);
    expect(list).toHaveLength(3);
    const loop = Array.from({ length: 400 }, (_, k) => add(cx(0.2, 0.5), polar(1, (2 * TAU * k) / 400)));
    near(balance(list, loop).total, integratePath(f.at, loop, { closed: true }).value, 6);
    expect(balance(list, circle(cx(0), 1, 100)).touches).toBe(true);
  });

  it('knows which formulas have cuts', () => {
    expect(hasCuts(formula('sqrt(z)'))).toBe(true);
    expect(hasCuts(formula('z^(1/3)'))).toBe(true);
    expect(hasCuts(formula('sqrt(2)*z'))).toBe(false);
    expect(hasCuts(formula('exp(z)/z^2'))).toBe(false);
  });

  it('the running logarithm ends at 2πi for each turn', () => {
    const run = runningLog(circle(cx(0.3), 1, 200), cx(0));
    near(overTwoPiI(run[run.length - 1]), ONE);
  });
});

describe('real integrals', () => {
  it('line plus arc is the residue, and the line tends to the integral', () => {
    const f = formula('1/(1+z^2)').at;
    near(add(lineIntegral(f, 5).value, arcIntegral(f, 5, 1).value), cx(Math.PI));
    expect(lineIntegral(f, 5).value.re).toBeCloseTo(2 * Math.atan(5), 9);
  });

  it('e^(iz)/(1 + z²): the arc dies above and keeps a constant share below', () => {
    const f = formula('exp(i*z)/(1+z^2)').at;
    expect(abs(arcIntegral(f, 40, 1).value)).toBeLessThan(2e-3);
    expect(abs(arcIntegral(f, 12, -1).value)).toBeGreaterThan(1);
    expect(lineIntegral(f, 60).value.re).toBeCloseTo(Math.PI / Math.E, 3);
  });

  it('the keyhole gives π/sin πa', () => {
    for (const a of [0.2, 0.5, 0.75]) {
      expect(betaIntegral(a)).toBeCloseTo(Math.PI / Math.sin(Math.PI * a), 8);
      const k = keyhole(a, 0.05, 20);
      const total = [k.above, k.below, k.outer, k.inner].reduce(add);
      // 2πi times the residue of z^(a−1)/(1 + z) at −1
      near(total, mul(cx(0, TAU), polar(1, Math.PI * (a - 1))), 7);
    }
  });

  it('the trigonometric integral matches the pole inside the circle', () => {
    for (const [n, a, b] of [[0, 2, 1], [3, 2, 1.5], [1, 3, -2]] as const) {
      expect(trigIntegral(n, a, b)).toBeCloseTo((TAU / Math.sqrt(a * a - b * b)) * innerPole(a, b) ** n, 9);
    }
  });
});

describe('points placed by their cross-ratio', () => {
  it('come back with that cross-ratio, before and after a map', () => {
    const from = [cx(-1, -0.6), cx(0.2, 1.1), cx(1.3, -0.4)] as const;
    const to = [cx(-1.4, 0.3), cx(0.4, -1), cx(1.2, 0.9)] as const;
    const m = throughThree(from, to)!;
    for (const x of [cx(0.577), cx(-3, 0.5), cx(2, -1)]) {
      const z = withCrossRatio(x, ...from) as Complex;
      near(crossRatio(z, ...from) as Complex, x);
      near(crossRatio(applyMobius(m, z) as Complex, ...to) as Complex, x);
    }
  });
});

describe('the edge of a capacitor', () => {
  it('the inverse undoes the map all over the picture', () => {
    for (let x = -1.2; x <= 1.5; x += 0.17) for (let y = -1.35; y <= 1.35; y += 0.19) {
      const w = fringeInverse(cx(x, y));
      near(fringePoint(w), cx(x, y), 7);
      expect(Math.abs(w.im)).toBeLessThanOrEqual(Math.PI + 1e-9);
    }
  });

  it('the field is 1 deep inside, 78% midway at the edge, and never above 1 on the 50% curve', () => {
    expect(fringeField(cx(-20, 1))).toBeCloseTo(1, 8);
    expect(fringeField(fringeInverse(cx(0)))).toBeCloseTo(0.7822, 3);
    for (let u = -8; u <= 4; u += 0.1) expect(fringeField(cx(u, Math.PI / 2))).toBeLessThanOrEqual(1);
    const bent = Math.max(...Array.from({ length: 2000 }, (_, k) => fringeField(cx(-5 + k / 200, 0.8 * Math.PI))));
    expect(bent).toBeCloseTo(1 / Math.sin(0.8 * Math.PI), 4);
  });

  it('the field strength is the slope of the voltage', () => {
    const w = cx(-0.7, 1.3);
    const h = 1e-5;
    const dz = scale(sub(fringePoint(cx(w.re + h, w.im)), fringePoint(cx(w.re - h, w.im))), 1 / (2 * h));
    expect(1 / (TAU * abs(dz))).toBeCloseTo(fringeField(w), 6);
  });
});

describe('squashing a curve into view', () => {
  it('keeps every direction and stays inside radius 2', () => {
    for (const w of [cx(1e-6, 2e-6), cx(-3, 4), cx(1e9, -1e9)]) {
      const s = squash(w, 5);
      expect(Math.atan2(s.im, s.re)).toBeCloseTo(Math.atan2(w.im, w.re), 12);
      expect(abs(s)).toBeLessThan(2);
    }
    expect(middleSize([cx(1), cx(0, 2), cx(-9)])).toBe(2);
  });
});
