import { describe, expect, it, vi } from 'vitest';
import { DEG, apply, polygonArea, vec } from '@/lib/geometry/core';
import {
  TONE_GAIN,
  beatFrequency,
  beatSample,
  doubleAngleFigure,
  halfAngle,
  productToSum,
  prosthaphaeresis,
  pythagoreanSquares,
  rectangleProof,
  rotationDeg,
  scaleToUnit,
  sixSegments,
  squareOn,
  tangentSquares,
  toneSchedule,
  twoRotations,
  workedExamples,
} from '@/lib/geometry/identities';

/** A small seeded generator, so failures can be reproduced. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

vi.setConfig({ testTimeout: 30_000 });

const TOL = 1e-12;

describe('squares on segments', () => {
  it('has the side squared as its area, on the side away from the given point', () => {
    const sq = squareOn(vec(0, 0), vec(3, 0), vec(1, 1));
    expect(Math.abs(polygonArea(sq))).toBeCloseTo(9, 12);
    expect(sq[2].y).toBeLessThan(0);
    expect(squareOn(vec(0, 0), vec(3, 0), vec(1, -1))[2].y).toBeGreaterThan(0);
  });
});

describe('sin²θ + cos²θ = 1 as squares', () => {
  it('the two leg squares add up to the unit square for every angle', () => {
    const r = rng(1);
    for (let i = 0; i < 500; i++) {
      const d = -720 + 1440 * r();
      const s = pythagoreanSquares(d);
      expect(s.cosArea + s.sinArea).toBeCloseTo(1, 12);
      expect(s.radiusArea).toBeCloseTo(1, 12);
      expect(s.cosArea).toBeCloseTo(Math.cos(d * DEG) ** 2, 12);
    }
  });

  it('keeps finite squares on the axes, where one leg vanishes', () => {
    for (const d of [0, 90, 180, 270, 360, -90]) {
      const s = pythagoreanSquares(d);
      for (const p of [...s.cosSquare, ...s.sinSquare, ...s.radiusSquare]) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
      }
      expect(s.cosArea + s.sinArea).toBeCloseTo(1, 12);
    }
  });
});

describe('1 + tan²θ = sec²θ as squares', () => {
  it('holds for random angles away from the odd multiples of 90°', () => {
    const r = rng(2);
    for (let i = 0; i < 500; i++) {
      const d = -360 + 720 * r();
      const t = tangentSquares(d);
      if (!t) throw new Error(`no tangent triangle at ${d}`);
      expect(t.oneArea + t.tanArea).toBeCloseTo(t.secArea, 9 - Math.max(0, Math.round(Math.log10(t.secArea))));
      expect(t.tanArea).toBeCloseTo(Math.tan(d * DEG) ** 2, 6);
      expect(t.oneArea).toBeCloseTo(1, 12);
      expect(t.sec * t.sec).toBeCloseTo(t.secArea, 6);
    }
  });

  it('is undefined exactly at the odd multiples of 90°, and defined at the even ones', () => {
    for (const d of [90, 270, -90, 450, 90 + 360 * 3]) expect(tangentSquares(d)).toBeNull();
    for (const d of [0, 180, 360, -180]) {
      const t = tangentSquares(d);
      expect(t).not.toBeNull();
      expect(t!.tanArea).toBeCloseTo(0, 12);
      expect(t!.secArea).toBeCloseTo(1, 12);
    }
    expect(tangentSquares(89.999)).not.toBeNull();
  });
});

describe('the six trigonometric functions as segments', () => {
  it('measures |tan|, |cot|, |sec|, |csc| off the tangent at P', () => {
    const r = rng(3);
    for (let i = 0; i < 300; i++) {
      const d = 360 * r();
      const s = sixSegments(d);
      const t = d * DEG;
      expect(s.sin).toBeCloseTo(Math.abs(Math.sin(t)), 12);
      expect(s.cos).toBeCloseTo(Math.abs(Math.cos(t)), 12);
      expect(s.tan!).toBeCloseTo(Math.abs(Math.tan(t)), 6);
      expect(s.cot!).toBeCloseTo(Math.abs(1 / Math.tan(t)), 6);
      expect(s.sec!).toBeCloseTo(Math.abs(1 / Math.cos(t)), 6);
      expect(s.csc!).toBeCloseTo(Math.abs(1 / Math.sin(t)), 6);
      // 1 + cot² = csc², read off the figure (relative tolerance, the lengths can be large).
      expect((1 + s.cot! ** 2) / s.csc! ** 2).toBeCloseTo(1, 8);
    }
  });

  it('has no E on the vertical axis and no F on the horizontal one', () => {
    expect(sixSegments(90).E).toBeNull();
    expect(sixSegments(90).tan).toBeNull();
    expect(sixSegments(270).sec).toBeNull();
    expect(sixSegments(0).F).toBeNull();
    expect(sixSegments(180).cot).toBeNull();
    expect(sixSegments(0).sec).toBeCloseTo(1, 12);
    expect(sixSegments(90).csc).toBeCloseTo(1, 12);
  });
});

describe('the rectangle proof of the addition formulas', () => {
  it('has equal opposite sides, which give sin(α + β) and cos(α + β)', () => {
    const r = rng(4);
    for (let i = 0; i < 1000; i++) {
      const a = 90 * r();
      const b = (90 - a) * r();
      const f = rectangleProof(a, b);
      if (!f) throw new Error(`no rectangle at ${a}, ${b}`);
      const A = a * DEG;
      const B = b * DEG;
      // Opposite sides equal.
      expect(f.left).toBeCloseTo(f.rightLower + f.rightUpper, 12);
      expect(f.topLeft + f.topRight).toBeCloseTo(f.bottom, 12);
      // The pieces are the products.
      expect(f.rightLower).toBeCloseTo(Math.sin(A) * Math.cos(B), 12);
      expect(f.rightUpper).toBeCloseTo(Math.cos(A) * Math.sin(B), 12);
      expect(f.topRight).toBeCloseTo(Math.sin(A) * Math.sin(B), 12);
      // And the sides are the sum-angle values, computed independently.
      expect(f.left).toBeCloseTo(Math.sin(A + B), 12);
      expect(f.topLeft).toBeCloseTo(Math.cos(A + B), 12);
      expect(f.OP).toBeCloseTo(1, 12);
      expect(f.OQ).toBeCloseTo(Math.cos(B), 12);
      expect(f.QP).toBeCloseTo(Math.sin(B), 12);
      expect(f.angleAtQ).toBeCloseTo(a, 6);
    }
  });

  it('handles the ends and refuses angles outside the picture', () => {
    expect(rectangleProof(0, 0)!.left).toBe(0);
    expect(rectangleProof(0, 0)!.bottom).toBe(1);
    expect(rectangleProof(30, 60)!.topLeft).toBeCloseTo(0, 12);
    expect(rectangleProof(60, 0)!.rightUpper).toBe(0);
    expect(rectangleProof(60, 31)).toBeNull();
    expect(rectangleProof(-1, 10)).toBeNull();
    expect(rectangleProof(Number.NaN, 10)).toBeNull();
  });
});

describe('rotations compose to the sum angle', () => {
  it('for all angles, including negative and more than a turn', () => {
    const r = rng(5);
    for (let i = 0; i < 1000; i++) {
      const a = -720 + 1440 * r();
      const b = -720 + 1440 * r();
      const { second, direct, composed } = twoRotations(a, b);
      expect(second.x).toBeCloseTo(direct.x, 12);
      expect(second.y).toBeCloseTo(direct.y, 12);
      const sum = rotationDeg(a + b);
      for (const k of ['a', 'b', 'c', 'd'] as const) expect(composed[k]).toBeCloseTo(sum[k], 12);
      const p = vec(r() * 4 - 2, r() * 4 - 2);
      const q1 = apply(composed, p);
      const q2 = apply(sum, p);
      expect(q1.x).toBeCloseTo(q2.x, 12);
      expect(q1.y).toBeCloseTo(q2.y, 12);
    }
  });

  it('is exact at the special angles', () => {
    const { second } = twoRotations(30, 60);
    expect(second.x).toBeCloseTo(0, 15);
    expect(second.y).toBeCloseTo(1, 15);
  });
});

describe('double and half angles', () => {
  it('the isosceles triangle gives sin 2α = 2 sin α cos α and cos 2α = 1 − 2 sin²α', () => {
    const r = rng(6);
    for (let i = 0; i < 500; i++) {
      const a = 90 * r();
      const f = doubleAngleFigure(a)!;
      const A = a * DEG;
      expect(f.AM).toBeCloseTo(Math.sin(A), 12);
      expect(f.OM).toBeCloseTo(Math.cos(A), 12);
      expect(f.BF).toBeCloseTo(2 * f.AM * f.OM, 12);
      expect(f.OF).toBeCloseTo(1 - 2 * f.AM ** 2, 12);
      expect(f.OF).toBeCloseTo(f.OM ** 2 - f.AM ** 2, 12);
      expect(f.area).toBeCloseTo(0.5 * f.BF, 12);
      expect(f.AB).toBeCloseTo(2 * Math.sin(A), 12);
      expect(f.BF).toBeCloseTo(Math.sin(2 * A), 12);
    }
    expect(doubleAngleFigure(0)!.area).toBe(0);
    expect(doubleAngleFigure(90)!.OF).toBeCloseTo(-1, 12);
    expect(doubleAngleFigure(91)).toBeNull();
  });

  it('identities hold to 1e-12 over random angles', () => {
    const r = rng(7);
    for (let i = 0; i < 1000; i++) {
      const t = (r() * 4 - 2) * Math.PI;
      expect(Math.sin(2 * t)).toBeCloseTo(2 * Math.sin(t) * Math.cos(t), 12);
      expect(Math.cos(2 * t)).toBeCloseTo(Math.cos(t) ** 2 - Math.sin(t) ** 2, 12);
      expect(Math.cos(2 * t)).toBeCloseTo(2 * Math.cos(t) ** 2 - 1, 12);
      const d = -720 + 1440 * r();
      const h = halfAngle(d);
      expect(h.sin).toBeCloseTo(Math.sin((d / 2) * DEG), 7);
      expect(h.cos).toBeCloseTo(Math.cos((d / 2) * DEG), 7);
      expect(Math.abs(h.sin ** 2 + h.cos ** 2 - 1)).toBeLessThan(TOL);
    }
  });

  it('the worked examples give the right exact values by every route', () => {
    const list = workedExamples();
    for (const w of list) expect(w.value).toBeCloseTo(Math.sin(w.target * DEG), 14);
    const sub = list.find((w) => w.id === 'sub')!;
    expect(sub.value).toBeCloseTo((Math.sqrt(6) - Math.sqrt(2)) / 4, 15);
    const half = list.find((w) => w.id === 'half')!;
    expect(half.value).toBeCloseTo(Math.sqrt(2 - Math.sqrt(3)) / 2, 15);
    const add = list.find((w) => w.id === 'add')!;
    expect(add.value).toBeCloseTo((Math.sqrt(6) + Math.sqrt(2)) / 4, 15);
  });
});

describe('product to sum', () => {
  it('each formula holds to 1e-12 over random angles', () => {
    const r = rng(8);
    for (let i = 0; i < 1000; i++) {
      const a = (r() * 8 - 4) * Math.PI;
      const b = (r() * 8 - 4) * Math.PI;
      const p = productToSum(a, b);
      for (const [lhs, rhs] of [p.cosCos, p.sinSin, p.sinCos, p.sinPlusSin]) expect(Math.abs(lhs - rhs)).toBeLessThan(TOL);
    }
  });
});

describe('beats', () => {
  it('the envelope bounds the sum at every sampled time, and the sum is carrier × envelope', () => {
    const cases: [number, number][] = [
      [440, 444],
      [440, 440],
      [400, 480],
      [441.5, 440],
    ];
    for (const [f1, f2] of cases) {
      for (let i = 0; i <= 20000; i++) {
        const t = i * 1e-4;
        const s = beatSample(f1, f2, t);
        expect(Math.abs(s.sum)).toBeLessThanOrEqual(Math.abs(s.envelope) + 1e-9);
        expect(s.sum).toBeCloseTo(Math.sin(Math.PI * (f1 + f2) * t) * s.envelope, 9);
      }
    }
  });

  it('beats at |f₁ − f₂|: the envelope returns to its full size once every beat period', () => {
    expect(beatFrequency(440, 444)).toBe(4);
    expect(beatFrequency(444, 440)).toBe(4);
    expect(Math.abs(beatSample(440, 444, 0.25).envelope)).toBeCloseTo(2, 12);
    expect(beatSample(440, 444, 0.125).envelope).toBeCloseTo(0, 12);
    expect(beatSample(440, 440, 3.3).envelope).toBe(2);
  });

  it('describes a short, quiet, ordered sound', () => {
    const s = toneSchedule(440, 444);
    expect(s.total).toBeLessThanOrEqual(5);
    let last = 0;
    for (const seg of s.segments) {
      expect(seg.start).toBeGreaterThanOrEqual(last);
      expect(seg.end).toBeGreaterThan(seg.start + 2 * s.fade);
      last = seg.end;
    }
    expect(s.segments[s.segments.length - 1].end).toBeLessThanOrEqual(s.total);
    const both = s.segments[s.segments.length - 1];
    expect(both.frequencies).toEqual([440, 444]);
    expect(both.end - both.start).toBe(2);
    expect(TONE_GAIN * 2).toBeLessThanOrEqual(0.2);
  });
});

describe('prosthaphaeresis', () => {
  it('scales numbers into (0.1, 1]', () => {
    expect(scaleToUnit(1000)).toEqual({ mantissa: 1, exponent: 3 });
    expect(scaleToUnit(1)).toEqual({ mantissa: 1, exponent: 0 });
    const s = scaleToUnit(3721)!;
    expect(s.exponent).toBe(4);
    expect(s.mantissa).toBeCloseTo(0.3721, 15);
    expect(scaleToUnit(0)).toBeNull();
    expect(scaleToUnit(-5)).toBeNull();
    expect(scaleToUnit(Number.NaN)).toBeNull();
    const r = rng(9);
    for (let i = 0; i < 1000; i++) {
      const x = Math.pow(10, r() * 12 - 4);
      const m = scaleToUnit(x)!;
      expect(m.mantissa).toBeGreaterThan(0.1);
      expect(m.mantissa).toBeLessThanOrEqual(1);
      expect(m.mantissa * Math.pow(10, m.exponent)).toBeCloseTo(x, 15 - Math.ceil(Math.log10(x) + 1));
    }
  });

  it('is exact with an exact table', () => {
    const r = rng(10);
    for (let i = 0; i < 1000; i++) {
      const x = 1 + r() * 99998;
      const y = 1 + r() * 99998;
      const p = prosthaphaeresis(x, y, null)!;
      expect(Math.abs(p.error) / p.trueProduct).toBeLessThan(1e-12);
      expect(p.bound).toBe(0);
    }
  });

  it('with a table rounded to k places, the error is within 3 · ½ · 10^−k · 10^(p + q)', () => {
    const r = rng(11);
    for (const k of [1, 2, 3, 4, 5, 6, 8]) {
      let worst = 0;
      for (let i = 0; i < 2000; i++) {
        const x = 1 + r() * 99998;
        const y = 1 + r() * 99998;
        const p = prosthaphaeresis(x, y, k)!;
        expect(p.bound).toBeCloseTo(1.5 * Math.pow(10, -k) * Math.pow(10, p.p + p.q), 6);
        // A little room for floating point on top of the bound.
        expect(Math.abs(p.error)).toBeLessThanOrEqual(p.bound * (1 + 1e-9) + 1e-12 * p.trueProduct);
        worst = Math.max(worst, Math.abs(p.error) / p.bound);
      }
      // The bound is not wildly loose: some products come within a factor of 2 of it.
      expect(worst).toBeGreaterThan(0.5);
    }
  });

  it('follows the steps of the method', () => {
    const p = prosthaphaeresis(3721, 4892, 5)!;
    expect(p.aTable).toBe(0.3721);
    expect(p.bTable).toBe(0.4892);
    expect(Math.cos(p.A * DEG)).toBeCloseTo(0.3721, 12);
    expect(p.A + p.B).toBeGreaterThan(p.A - p.B);
    expect(p.mantissaProduct).toBeCloseTo(0.3721 * 0.4892, 5);
    expect(prosthaphaeresis(0, 5, 4)).toBeNull();
    expect(prosthaphaeresis(5, -1, 4)).toBeNull();
  });
});
