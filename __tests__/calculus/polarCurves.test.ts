import { describe, expect, it } from 'vitest';
import {
  archArea,
  archAreaExact,
  archLengthExact,
  archSpan,
  closedArea,
  closedAreaExact,
  polarArea,
  polarSlope,
  roulette,
  rouletteLength,
  sectorSum,
  type Roulette,
} from '@/lib/calculus/polarCurves';

const cyc: Roulette = { mode: 'line', R: 0, r: 1, d: 1 };

describe('roulettes', () => {
  it('the cycloid arch has length 8r and area 3πr²', () => {
    const c = { ...cyc, r: 1.5, d: 1.5 };
    expect(rouletteLength(c, 0, archSpan(c))).toBeCloseTo(12, 8);
    expect(archLengthExact(c)).toBe(12);
    expect(archArea(c)).toBeCloseTo(3 * Math.PI * 2.25, 8);
    expect(archAreaExact(c)).toBeCloseTo(3 * Math.PI * 2.25, 12);
  });

  it('the pen stops dead at a cusp and the velocity matches the position', () => {
    const v = roulette(cyc, 2 * Math.PI).velocity;
    expect(Math.hypot(...v)).toBeLessThan(1e-12);
    for (const c of [
      { mode: 'epi', R: 2, r: 1, d: 0.7 },
      { mode: 'hypo', R: 3, r: 0.75, d: 1.2 },
      { mode: 'line', R: 0, r: 1, d: 1.6 },
    ] as Roulette[]) {
      const t = 0.83;
      const h = 1e-5;
      const p = roulette(c, t + h).pen;
      const q = roulette(c, t - h).pen;
      const v = roulette(c, t).velocity;
      expect((p[0] - q[0]) / (2 * h)).toBeCloseTo(v[0], 6);
      expect((p[1] - q[1]) / (2 * h)).toBeCloseTo(v[1], 6);
    }
  });

  it('trochoid areas follow π(2r² + d²)', () => {
    for (const d of [0, 0.4, 1.7]) {
      const c = { ...cyc, d };
      expect(archArea(c)).toBeCloseTo(archAreaExact(c), 8);
    }
  });

  it('cardioid, nephroid, deltoid and astroid have their classical lengths and areas', () => {
    const cardioid: Roulette = { mode: 'epi', R: 1, r: 1, d: 1 };
    expect(rouletteLength(cardioid, 0, 2 * Math.PI)).toBeCloseTo(16, 7);
    expect(closedArea(cardioid)).toBeCloseTo(6 * Math.PI, 8);
    const nephroid: Roulette = { mode: 'epi', R: 2, r: 1, d: 1 };
    expect(rouletteLength(nephroid, 0, 2 * Math.PI)).toBeCloseTo(24, 7);
    expect(closedArea(nephroid)).toBeCloseTo(12 * Math.PI, 8);
    const deltoid: Roulette = { mode: 'hypo', R: 3, r: 1, d: 1 };
    expect(rouletteLength(deltoid, 0, 2 * Math.PI)).toBeCloseTo(16, 7);
    expect(closedArea(deltoid)).toBeCloseTo(2 * Math.PI, 8);
    const astroid: Roulette = { mode: 'hypo', R: 4, r: 1, d: 1 };
    expect(rouletteLength(astroid, 0, 2 * Math.PI)).toBeCloseTo(24, 7); // 6a with a = R = 4
    expect(closedArea(astroid)).toBeCloseTo((3 * Math.PI * 16) / 8, 8);
    for (const c of [cardioid, nephroid, deltoid, astroid]) {
      expect(rouletteLength(c, 0, archSpan(c))).toBeCloseTo(archLengthExact(c)!, 7);
      expect(closedAreaExact(c)).toBeCloseTo(closedArea(c), 8);
    }
  });

  it('closed-area formula also holds for trochoids', () => {
    for (const c of [
      { mode: 'epi', R: 3, r: 1, d: 0.5 },
      { mode: 'hypo', R: 5, r: 1, d: 1.8 },
      { mode: 'hypo', R: 2, r: 1, d: 0.6 },
    ] as Roulette[]) {
      expect(closedArea(c)).toBeCloseTo(closedAreaExact(c), 8);
    }
  });
});

describe('polar curves', () => {
  it('area ½∫r² dθ: a rose petal, the cardioid and the limaçon’s inner loop', () => {
    expect(polarArea((t) => Math.cos(3 * t), -Math.PI / 6, Math.PI / 6)).toBeCloseTo(Math.PI / 12, 10);
    expect(polarArea((t) => 1 + Math.cos(t), 0, 2 * Math.PI)).toBeCloseTo((3 * Math.PI) / 2, 10);
    expect(polarArea((t) => 0.5 + Math.cos(t), (2 * Math.PI) / 3, (4 * Math.PI) / 3)).toBeCloseTo(
      Math.PI / 4 - (3 * Math.sqrt(3)) / 8,
      10
    );
  });

  it('midpoint sector sums converge at second order', () => {
    const f = (t: number) => 1 + Math.cos(t);
    // ½∫₀¹ (1 + cos θ)² dθ = ½(3/2 + 2 sin 1 + sin 2/4)
    const exact = 0.5 * (1.5 + 2 * Math.sin(1) + Math.sin(2) / 4);
    expect(polarArea(f, 0, 1)).toBeCloseTo(exact, 12);
    const e1 = Math.abs(sectorSum(f, 0, 1, 10) - exact);
    const e2 = Math.abs(sectorSum(f, 0, 1, 20) - exact);
    expect(e1 / e2).toBeGreaterThan(3.5);
    expect(e1 / e2).toBeLessThan(4.5);
  });

  it('the slope formula gives the circle’s tangent', () => {
    // r = 2cos θ is the circle (x − 1)² + y² = 1
    const t = 0.4;
    const r = 2 * Math.cos(t);
    const dr = -2 * Math.sin(t);
    const x = r * Math.cos(t);
    const y = r * Math.sin(t);
    expect(polarSlope(r, dr, t)).toBeCloseTo(-(x - 1) / y, 12);
    // the cardioid has a horizontal tangent at θ = π/3
    expect(polarSlope(1 + Math.cos(Math.PI / 3), -Math.sin(Math.PI / 3), Math.PI / 3)).toBeCloseTo(0, 12);
  });
});
