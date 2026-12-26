import { describe, expect, it } from 'vitest';
import { inner, mix, N, sample, shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { distances, drawnEnergy, harmonicMean, layered, plainMean, probe, relaxWeierstrass, walk, weierstrassCurve, weierstrassEnergy, weierstrassExact, zigzag, zigzagEnergy } from '@/lib/functional-analysis/spaces';
import { dodge, fejer, fractions, growingBlocks, harmonicOfPower, HUMP_TOP, humpAt, humpSum, lebesgueConstant, look, dirichlet, placeHumps, runningMeans, sharedDigits, windowRange } from '@/lib/functional-analysis/theorems';
import { almostEigen, boxLevels, endlessSpectrum, farey, farFromRange, harperBands, harperRow, harperTrace, plateaus, pluck, stringTones } from '@/lib/functional-analysis/spectra';
import { askDelta, askPieces, askSlope, bump, bumpSlope, commutator, momentumParts, oscillatorPair, packetIn, portion, slide, slopeAndJumps, tent, throughRule, upTo } from '@/lib/functional-analysis/calculus';
import { coupledStep, directions, MACHINES6, outOfRound, sliceEdge, smallestRoom, splitAction, splitError } from '@/lib/functional-analysis/strange';

describe('completeness', () => {
  it('closes in under one measure and not another', () => {
    const last = (id: Parameters<typeof distances>[0], how: Parameters<typeof distances>[1]) => distances(id, how)[6][7];
    expect(last('ramps', 'two')).toBeLessThan(0.06);
    expect(last('ramps', 'sup')).toBeGreaterThan(0.45);
    expect(last('corners', 'sup')).toBeLessThan(0.01);
    expect(last('spikes', 'two')).toBeLessThan(0.12);
    expect(last('spikes', 'sup')).toBeGreaterThan(0.5);
    expect(last('ripples', 'two')).toBeCloseTo(1, 2);
  });
  it('bounds the rest of a walk by the lengths still to come', () => {
    const signs = [1, -1, 1, 1, -1, 1, 1, 1, -1, 1, 1, 1];
    const end = walk('teeth', 0.6, signs).at;
    for (let k = 1; k < 12; k++) {
      const { at, left } = walk('teeth', 0.6, signs.slice(0, k));
      expect(size(at.map((v, i) => v - end[i]), 'sup')).toBeLessThanOrEqual(left);
    }
    expect(walk('hills', 1, signs).left).toBe(Infinity);
  });
  it('lets Weierstrass’s energy fall towards 0 but never reach it', () => {
    expect(weierstrassExact(0.1)).toBeLessThan(weierstrassExact(0.5));
    expect(weierstrassExact(1e-6)).toBeLessThan(1e-5);
    expect(weierstrassEnergy(weierstrassCurve(0.3))).toBeCloseTo(weierstrassExact(0.3), 2);
    const start = sample((x) => 2 * x - 1);
    const relaxed = relaxWeierstrass(start, 50);
    expect(weierstrassEnergy(relaxed)).toBeLessThan(weierstrassEnergy(start));
    expect(weierstrassEnergy(relaxed)).toBeGreaterThan(0);
  });
});
describe('weak limits', () => {
  it('forgets ripples, spikes and travellers', () => {
    const g = shape('mixed');
    expect(Math.abs(probe('ripple', 40, g))).toBeLessThan(0.05);
    expect(Math.abs(probe('narrow', 9, g))).toBeLessThan(0.05);
    const flat = sample(() => 1) as Curve;
    expect(probe('slide', 5, flat)).toBeCloseTo((2 * Math.SQRT2) / Math.PI, 3);
    expect(probe('slide', 5, sample((x) => (x < 0.25 ? 1 : 0)))).toBe(0);
  });
  it('turns layers into their harmonic mean', () => {
    const { top } = layered(1, 10, 0.5, 80);
    expect(top).toBeCloseTo(1 / (8 * harmonicMean(1, 10, 0.5)), 2);
    expect(plainMean(1, 10, 0.5)).toBe(5.5);
    expect(layered(3, 3, 0.5, 2).top).toBeCloseTo(1 / 24, 5);
  });
  it('makes zigzags cheaper and cheaper until corners cost something', () => {
    expect(zigzagEnergy(8, 0)).toBeCloseTo(1 / (48 * 64), 12);
    const { slope, height } = drawnEnergy(zigzag(4, 4096));
    expect(slope).toBeLessThan(0.01);
    expect(height).toBeCloseTo(zigzagEnergy(4, 0), 5);
  });
});
describe('the great theorems', () => {
  it('squeezes window averages together for a repeating pattern', () => {
    const p = [1, 0, 0, 1, 0];
    expect(windowRange(p, 1)).toEqual({ from: 0, to: 1, low: 1, high: 0 });
    expect(windowRange(p, 5)).toMatchObject({ from: 0.4, to: 0.4 });
    const three = windowRange(p, 3);
    const mean = (start: number) => [0, 1, 2].reduce((s, i) => s + p[(start + i) % 5], 0) / 3;
    expect([mean(three.low), mean(three.high)]).toEqual([three.from, three.to]);
    const far = windowRange(p, 503);
    expect(far.to - far.from).toBeLessThan(0.01);
    expect(growingBlocks(2, 7)).toEqual([0, 1, 1, 0, 0, 0, 0]);
    expect(runningMeans([1, 0, 1])).toEqual([1, 0.5, 2 / 3]);
  });
  it('has bounded humps whose half sums are not', () => {
    let top = 0;
    for (let i = 0; i <= 4000; i++) top = Math.max(top, Math.abs(humpAt((Math.PI * i) / 4000, 30, 200)));
    expect(top).toBeLessThanOrEqual(HUMP_TOP);
    expect(humpSum(200, 30, 200)).toBeCloseTo(harmonicOfPower(Math.log2(30)), 10);
    expect(humpSum(300, 30, 200)).toBeCloseTo(0, 12);
    expect(harmonicOfPower(12)).toBeCloseTo(12 * Math.LN2 + 0.5772156649, 3);
    const sizes = [2, 8, 32];
    const at = placeHumps(sizes);
    for (let i = 1; i < 3; i++) expect(at[i] - sizes[i]).toBeGreaterThan(at[i - 1] + sizes[i - 1]);
  });
  it('has Lebesgue constants that grow like (4⁄π²) log n while Fejér’s stay 1', () => {
    expect(lebesgueConstant(1)).toBeCloseTo(1 / 3 + (2 * Math.sqrt(3)) / Math.PI, 4);
    expect(lebesgueConstant(80) - lebesgueConstant(40)).toBeCloseTo((4 / Math.PI ** 2) * Math.LN2, 2);
    const one = new Float64Array(N).fill(1);
    expect(look(one, (x) => dirichlet(9, x))).toBeCloseTo(1, 6);
    expect(look(one, (x) => fejer(9, x))).toBeCloseTo(1, 6);
  });
  it('dodges every fraction on the list', () => {
    expect(fractions(5)).toEqual([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]);
    let [a, b] = [0, 1];
    const list = fractions(20);
    for (const [p, q] of list) {
      const [c, d] = dodge(a, b, (a + b) / 2, p / q);
      expect(c).toBeGreaterThanOrEqual(a - 1e-15);
      expect(d).toBeLessThanOrEqual(b + 1e-15);
      expect(p / q < c || p / q > d).toBe(true);
      [a, b] = [c, d];
    }
    expect(sharedDigits(0.123456, 0.123461)).toBe('0.1234');
  });
});
describe('spectra', () => {
  it('sounds an even string at whole multiples', () => {
    const even = new Float64Array(400).fill(1);
    const tones = stringTones(even, 5);
    tones.forEach((t, k) => expect(Math.sqrt(t.value) / Math.PI).toBeCloseTo(k + 1, 2));
    const heavy = stringTones(new Float64Array(200).fill(4), 2);
    expect(Math.sqrt(heavy[0].value) / Math.PI).toBeCloseTo(0.5, 2);
    // A tent plucked at p has parts 2 sin(kπp) ⁄ (k²π² p(1−p)), in the scale √2 sin(kπx).
    const loud = pluck(tones, even, 0.3);
    loud.forEach((v, i) => expect(v).toBeCloseTo((Math.SQRT2 * Math.sin((i + 1) * Math.PI * 0.3)) / (((i + 1) * Math.PI) ** 2 * 0.21), 2));
    const uneven = Float64Array.from({ length: 200 }, (_, i) => 1 + i / 100);
    const u = stringTones(uneven, 3);
    expect(inner(u[0].shape, u[1].shape, uneven)).toBeCloseTo(0, 6);
    expect(inner(u[1].shape, u[1].shape, uneven)).toBeCloseTo(1, 6);
  });
  it('fills in the half-line as an empty box grows', () => {
    boxLevels('empty', 10, 3).forEach((e, k) => expect(e).toBeCloseTo(((k + 1) * Math.PI / 10) ** 2, 2));
    expect(boxLevels('empty', 40, 3).length).toBe(Math.floor((Math.sqrt(3) * 40) / Math.PI));
    boxLevels('bowl', 30, 6).forEach((e, k) => expect(e).toBeCloseTo((2 * k + 1) * Math.sqrt(0.35), 1));
    const well = [10, 20, 40].map((L) => boxLevels('well', L, 0));
    expect(new Set(well.map((w) => w.length)).size).toBe(1);
    expect(well[1][0]).toBeCloseTo(well[2][0], 1);
  });
  it('keeps the levels of the well still while the walls move away', () => {
    const { points } = endlessSpectrum('well', 8)!;
    expect(points.length).toBe(2);
    for (let L = 12; L <= 40; L += 0.5) {
      const levels = boxLevels('well', L, 0);
      expect(levels.length).toBe(2);
      levels.forEach((e, k) => expect(Math.abs(e - points[k])).toBeLessThan(0.03));
    }
  });
  it('puts the levels of long boxes in the spectrum without walls, but for the waves at the walls', () => {
    endlessSpectrum('bowl', 8)!.points.forEach((e, k) => expect(boxLevels('bowl', 30, 8)[k]).toBeCloseTo(e, 1));
    const { bands } = endlessSpectrum('crystal', 8)!;
    bands.slice(1).forEach(([lo], k) => expect(lo).toBeGreaterThan(bands[k][1]));
    const levels = boxLevels('crystal', 40, 8);
    const outside = levels.filter((e) => !bands.some(([lo, hi]) => e > lo - 0.03 && e < hi + 0.03));
    // At most one wave at each wall in each gap.
    expect(outside.length).toBeLessThanOrEqual(2 * bands.length);
    expect(levels.length).toBeGreaterThan(20);
    for (const [lo, hi] of bands) expect(levels.some((e) => e > lo && e < hi)).toBe(true);
    expect(endlessSpectrum('mess', 8)).toBeNull();
  });
  it('never misses by less than the distance to the spectrum, even at a jump', () => {
    const stairs = sample((x) => -0.75 + 0.5 * Math.floor(4 * x));
    for (const width of [0.32, 0.08, 0.01]) expect(almostEigen(stairs, 0, width).miss).toBeGreaterThanOrEqual(0.25 - 1e-9);
  });
  it('finds level stretches and near eigenfunctions of a multiplier', () => {
    const m = sample((x) => (x < 0.25 ? 0.2 : x));
    expect(plateaus(m)[0]).toMatchObject({ height: 0.2, from: 0, to: 0.25 });
    expect(farFromRange(m, 0.5)).toBe(0);
    expect(farFromRange(m, 1.5)).toBeGreaterThan(0.5);
    const wide = almostEigen(m, 0.6, 0.1);
    const thin = almostEigen(m, 0.6, 0.01);
    expect(wide.miss).toBeCloseTo(0.1 / Math.sqrt(12), 3);
    expect(thin.miss).toBeCloseTo(0.01 / Math.sqrt(12), 3);
    expect(almostEigen(m, 0.2, 0.1).miss).toBeCloseTo(0, 10);
  });
  it('draws the butterfly the same way two ways', () => {
    expect(harperBands(0, 1, 1)[0]).toEqual([expect.closeTo(-4, 9), expect.closeTo(4, 9)]);
    const half = harperBands(1, 2, 1);
    expect(half[0][0]).toBeCloseTo(-Math.sqrt(8), 9);
    expect(half[0][1]).toBeCloseTo(0, 6);
    for (const [p, q, s] of [[1, 3, 1], [2, 5, 1], [3, 7, 0.6], [2, 5, 1.5], [1, 4, 1]]) {
      const bands = harperBands(p, q, s);
      for (const [a, b] of bands) for (const e of [a, b]) expect(Math.abs(harperTrace(p, q, s, e))).toBeCloseTo(2 + 2 * s ** q, 5);
      const top = 2 + 2 * s;
      const cells = 4000;
      const total = (harperRow(p, q, s, top, cells).reduce((t, v) => t + v, 0) * 2 * top) / cells;
      const length = bands.reduce((t, [a, b]) => t + b - a, 0);
      expect(Math.abs(total - length)).toBeLessThan((2 * q * 2 * top) / cells + 1e-6);
      // Symmetric about 0.
      expect(bands[0][0]).toBeCloseTo(-bands[q - 1][1], 8);
    }
  });
  it('has bands whose total length nears 4|1 − s| for long fractions', () => {
    const total = (s: number) => harperBands(21, 34, s).reduce((t, [a, b]) => t + b - a, 0);
    expect(total(0.5)).toBeCloseTo(2, 3);
    expect(total(1)).toBeLessThan(0.35);
    expect(farey(5)).toHaveLength(11);
  });
});
describe('the spectral theorem and distributions', () => {
  it('applies a rule to an operator', () => {
    const f = shape('hill');
    expect(size(mix(1, throughRule(f, () => 1).out, -1, f), 'sup')).toBeLessThan(1e-9);
    const twice = throughRule(throughRule(f, (k) => 1 / k).out, (k) => 1 / k).out;
    expect(size(mix(1, twice, -1, throughRule(f, (k) => 1 / k ** 2).out), 'sup')).toBeLessThan(1e-9);
  });
  it('climbs from 0 to the whole length', () => {
    const f = shape('mixed');
    for (const id of ['string', 'place', 'terrace'] as const) {
      expect(portion(id, f, -0.1)).toBeCloseTo(0, 10);
      expect(portion(id, f, id === 'string' ? N : 1)).toBeCloseTo(inner(f, f), 8);
      const once = upTo(id, f, id === 'string' ? 6 : 0.6);
      expect(size(mix(1, upTo(id, once, id === 'string' ? 6 : 0.6), -1, once), 'sup')).toBeLessThan(1e-9);
    }
    expect(portion('terrace', f, 0.5) - portion('terrace', f, 0.499)).toBeGreaterThan(0.01);
  });
  it('closes in on the value at a point, whatever the family', () => {
    const phi = sample((x) => bump(x, 0.45, 0.4));
    for (const id of ['box', 'bell'] as const) expect(askDelta(id, 0.5, 0.02, phi)).toBeCloseTo(bump(0.5, 0.45, 0.4), 2);
    expect(askDelta('wiggle', 0.5, 0.05, phi)).toBeCloseTo(bump(0.5, 0.45, 0.4), 2);
    expect(askDelta('pair', 0.5, 0.05, phi)).toBeCloseTo(-bumpSlope(0.5, 0.45, 0.4), 1);
  });
  it('gives a jump a slope', () => {
    const f = shape('step');
    expect(askSlope(f, 0.5, 0.3)).toBeCloseTo(1.4, 9);
    const { smooth, jumps } = askPieces(f, 0.3, 0.5, 0.3);
    expect(smooth + jumps).toBeCloseTo(askSlope(f, 0.5, 0.3), 9);
    expect(slopeAndJumps(f, 0.3).jumps).toEqual([{ at: 0.5, size: expect.closeTo(1.4, 9) }]);
    const g = shape('mixed');
    const p = askPieces(g, 0.3, 0.4, 0.3);
    expect(p.jumps).toBe(0);
    expect(p.smooth).toBeCloseTo(askSlope(g, 0.4, 0.3), 9);
  });
  it('holds up a tent on a needle except in two and three dimensions', () => {
    for (const d of [1, 2, 3] as const) {
      const t = tent(d, 0.2);
      expect(t.height(1)).toBeCloseTo(0, 12);
      expect(t.height(0.2)).toBeCloseTo(1, 12);
      const around = [2, 2 * Math.PI, 4 * Math.PI][d - 1];
      let s = 0;
      const n = 20000;
      for (let i = 0; i < n; i++) {
        const x = 0.2 + (0.8 * (i + 0.5)) / n;
        const slope = (t.height(x + 1e-5) - t.height(x - 1e-5)) / 2e-5;
        s += (0.5 * slope * slope * around * x ** (d - 1) * 0.8) / n;
      }
      expect(s).toBeCloseTo(t.energy, 2);
    }
    expect(tent(1, 1e-9).energy).toBeCloseTo(1, 6);
    expect(tent(3, 1e-9).energy).toBeLessThan(1e-7);
  });
});
describe('quantum mechanics', () => {
  it('slides without losing anything when the ends are joined', () => {
    const psi = packetIn(0.3, 0.06, 0);
    const sizeOf = (p: typeof psi) => inner(p.re, p.re) + inner(p.im, p.im);
    expect(sizeOf(psi)).toBeCloseTo(1, 10);
    expect(sizeOf(slide(psi, 0.9, 1.3))).toBeCloseTo(1, 10);
    expect(sizeOf(slide(psi, 0.9, null))).toBeLessThan(0.05);
    // Once round multiplies by e^{−iθ}.
    const lap = slide(psi, 1, 1.3);
    expect(lap.re[40]).toBeCloseTo(psi.re[40] * Math.cos(1.3), 10);
    expect(lap.im[40]).toBeCloseTo(-psi.re[40] * Math.sin(1.3), 10);
  });
  it('spreads a packet over the joined momenta', () => {
    const psi = packetIn(0.5, 0.08, 2 * Math.PI * 3 + 1);
    const parts = momentumParts(psi.re, psi.im, 1, 20);
    expect(parts.reduce((s, p) => s + p.weight, 0)).toBeCloseTo(1, 6);
    expect(parts.reduce((s, p) => s + p.weight * p.p, 0)).toBeCloseTo(2 * Math.PI * 3 + 1, 4);
  });
  it('has a commutator with trace 0, however large', () => {
    const { X, D } = oscillatorPair(6);
    const c = commutator(D, X);
    c.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(i !== j ? 0 : i < 5 ? 1 : -5, 10)));
  });
});
describe('strange spaces', () => {
  it('finds the smallest room', () => {
    const rooms = (id: keyof typeof MACHINES6, v: number[]) => smallestRoom(MACHINES6[id].at, v).length;
    expect(rooms('dials', [1, 0, 0, 0, 1, 0])).toBe(2);
    expect(rooms('chain', [0, 0, 1, 0, 0, 0])).toBe(4);
    expect(rooms('chain', [1, 0, 0, 0, 0, 0])).toBe(6);
    expect(rooms('ring', [1, 1, 1, 1, 1, 1])).toBe(1);
    expect(rooms('ring', [1, 0, 1, 0, 1, 0])).toBe(2);
    expect(rooms('ring', [1, 0, 0, 0, 0, 0])).toBe(6);
    expect(rooms('pairs', [1, 0, 1, 0, 0, 0])).toBe(4);
  });
  it('rounds off slices as the dimension grows', () => {
    const average = (kind: 'cube' | 'diamond', n: number) => [1, 2, 3, 4, 5].reduce((s, seed) => s + outOfRound(sliceEdge(kind, directions(n, seed), 0)), 0) / 5;
    expect(average('diamond', 1000)).toBeLessThan(1.05);
    expect(average('diamond', 1000)).toBeLessThan(average('diamond', 10));
    expect(average('cube', 2000)).toBeGreaterThan(average('diamond', 2000));
    expect(outOfRound(sliceEdge('cube', [Float64Array.of(1, 0, 0), Float64Array.of(0, 1, 0), Float64Array.of(0, 0, 1), new Float64Array(3)], 0))).toBeCloseTo(Math.SQRT2, 3);
  });
  it('couples blocks so that one polynomial acts differently at the two ends', () => {
    for (const tau of [0.5, 0.2, 0.1]) {
      const s = coupledStep(tau);
      // Π(1 − u z) = 1 + O(z³): the sums of the multipliers and of their squares vanish.
      const sum = s.u.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
      const squares = s.u.reduce(([a, b], [x, y]) => [a + x * x - y * y, b + 2 * x * y], [0, 0]);
      expect(Math.hypot(...(sum as [number, number]))).toBeLessThan(1e-9);
      expect(Math.hypot(...(squares as [number, number]))).toBeLessThan(1e-9);
      const small = s.u.slice(1, -1).map((u) => Math.hypot(...u));
      expect(Math.max(...small)).toBeLessThanOrEqual(tau + 1e-12);
      const act = splitAction(s, 1, 0, 40);
      expect(act[0].act[0]).toBeCloseTo(1, 12);
      expect(act.at(-1)!.act[0]).toBeCloseTo(0, 12);
      for (const a of act.slice(1, -1)) expect(Math.hypot(...a.act)).toBeLessThanOrEqual(tau);
    }
    const errors = [0.5, 0.2, 0.1].map((t) => splitError(coupledStep(t), 1, 0, 40));
    expect(errors[1]).toBeLessThan(errors[0]);
    expect(errors[2]).toBeLessThan(errors[1]);
    expect(errors[2]).toBeLessThan(0.1);
  });
});
