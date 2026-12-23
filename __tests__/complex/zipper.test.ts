// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { abs, add, conj, cx, div, mul, ONE, polar, scale, sub, TAU, type Complex } from '@/lib/complex/arithmetic';
import { gamma } from '@/lib/complex/special';
import { circle } from '@/lib/complex/find';
import { resample } from '@/lib/complex/contour';
import { crossesItself, innerPoint, riemannMap } from '@/lib/complex/zipper';

const inDisc = Array.from({ length: 60 }, (_, k) => polar(0.95 * Math.sqrt((k + 0.5) / 60), k * 2.399963));
const gap = (f: (w: Complex) => Complex, g: (w: Complex) => Complex) => Math.max(...inDisc.map((w) => abs(sub(f(w), g(w)))));
const square = resample([cx(-1, -1), cx(1, -1), cx(1, 1), cx(-1, 1)], 200, true);

describe('the numerical Riemann map', () => {
  it('a disc seen from an off-centre point is a Möbius map', () => {
    const a = cx(0.4, 0.3);
    const map = riemannMap(circle(cx(0), 1, 120), a)!;
    const exact = (w: Complex) => div(add(w, a), add(ONE, mul(conj(a), w)));
    expect(gap(map.fromDisc, exact)).toBeLessThan(2e-3);
    expect(map.conformalRadius).toBeCloseTo(1 - 0.25, 3);
  });

  it('agrees with a known polynomial map, and better with more points', () => {
    // w + 0.15w² + 0.1w³ is one-to-one on the disc, since 2·0.15 + 3·0.1 < 1
    const exact = (w: Complex) => add(w, add(scale(mul(w, w), 0.15), scale(mul(w, mul(w, w)), 0.1)));
    const error = (n: number) => gap(riemannMap(circle(cx(0), 1, n).map(exact), cx(0))!.fromDisc, exact);
    const [e1, e2] = [error(60), error(240)];
    expect(e1).toBeLessThan(5e-3);
    expect(e2).toBeLessThan(e1 / 5);
  });

  it('finds the conformal radius of a square', () => {
    // From the centre of a square of side a it is 4√π·a/Γ(1/4)² (Schwarz–Christoffel)
    const exact = (8 * Math.sqrt(Math.PI)) / gamma(cx(0.25)).re ** 2;
    expect(exact).toBeCloseTo(1.0787, 4);
    expect(Math.abs(riemannMap(square, cx(0))!.conformalRadius - exact)).toBeLessThan(4e-3);
  });

  it('has an inverse, and sends the edge to the edge', () => {
    const map = riemannMap(square, cx(0.3, -0.2))!;
    for (const w of inDisc) expect(abs(sub(map.toDisc(map.fromDisc(w)), w))).toBeLessThan(1e-6);
    square.forEach((z, k) => {
      if (k % 7) return;
      const w = polar(1 - 1e-7, map.boundaryAngles[k]);
      expect(abs(sub(map.fromDisc(w), z))).toBeLessThan(0.02);
    });
  });

  it('is conformal: small circles stay round', () => {
    const map = riemannMap(square, cx(0))!;
    for (const w of inDisc.slice(0, 40)) {
      const h = 1e-4;
      const across = sub(map.fromDisc(add(w, cx(h))), map.fromDisc(sub(w, cx(h))));
      const up = sub(map.fromDisc(add(w, cx(0, h))), map.fromDisc(sub(w, cx(0, h))));
      expect(abs(sub(up, mul(cx(0, 1), across))) / abs(across)).toBeLessThan(1e-4);
    }
  });

  it('copes with awkward shapes and either direction', () => {
    const blob = Array.from({ length: 160 }, (_, k) => polar(1 + 0.45 * Math.sin((5 * TAU * k) / 160) + 0.2 * Math.cos((2 * TAU * k) / 160), (TAU * k) / 160));
    for (const shape of [blob, blob.slice().reverse()]) {
      const map = riemannMap(shape, innerPoint(shape))!;
      expect(map).not.toBeNull();
      for (const w of inDisc) expect(abs(map.fromDisc(w))).toBeLessThan(1.8);
      expect(abs(sub(map.toDisc(innerPoint(shape)), cx(0)))).toBeLessThan(1e-9);
      const w = polar(1 - 1e-6, map.boundaryAngles[20]);
      expect(abs(sub(map.fromDisc(w), shape[20]))).toBeLessThan(0.05);
    }
    const strip = resample([cx(-0.6, -0.1), cx(0.6, -0.1), cx(0.6, 0.1), cx(-0.6, 0.1)], 200, true);
    const map = riemannMap(strip, cx(0))!;
    // a long strip of width 0.2 has conformal radius 2·0.2/π from the middle
    expect(map.conformalRadius).toBeCloseTo(0.4 / Math.PI, 3);
  });

  it('spots a curve that crosses itself', () => {
    expect(crossesItself([cx(0), cx(1, 1), cx(1), cx(0, 1)])).toBe(true);
    expect(crossesItself(square)).toBe(false);
  });
});
