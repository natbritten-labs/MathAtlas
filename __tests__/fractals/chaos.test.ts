import { describe, expect, it } from 'vitest';
import { ALPHA, DELTA, LOGISTIC, MAPS_1D, QUADRATIC, SINE, cobweb, cycleLength, cyclesOfLength, forkWidths, gapRatios, lyapunov1D, orbit1D, periodicPoints, sharkovskiiOrder, superstable, visitColumn } from '@/lib/fractals/maps1d';
import { ATTRACTORS_2D, ATTRACTORS_3D } from '@/lib/fractals/attractors';
import { fieldOf, kaplanYorke, lyapunovSpectrum, peaks, rk4, type Vec3 } from '@/lib/fractals/flows';
import { LIFE_PATTERNS, damage, elementaryHistory, emptySheet, lifeStep, lucasCount, pascalMod, place, population, randomRow, readRle, soup, type Sheet } from '@/lib/fractals/automata';

describe('maps of an interval', () => {
  it('doubles its period where theory says', () => {
    // 1 + √6 begins period 4; the period-3 window opens at 1 + √8.
    const P = (r: number) => cycleLength(LOGISTIC, r);
    expect([P(2.9), P(3.2), P(1 + Math.sqrt(6) - 0.002), P(1 + Math.sqrt(6) + 0.002), P(3.55), P(3.83), P(3.9)]).toEqual([1, 2, 2, 4, 8, 3, null]);
    expect(cycleLength(QUADRATIC, -1.7549)).toBe(3);
  });
  it('has Lyapunov exponent log 2 at r = 4 and at c = −2', () => {
    expect(lyapunov1D(LOGISTIC, 4, 100000)).toBeCloseTo(Math.LN2, 2);
    expect(lyapunov1D(QUADRATIC, -2, 100000, 500, 0.1234)).toBeCloseTo(Math.LN2, 2);
    // Fixed point 1 − 1/r has slope 2 − r.
    expect(lyapunov1D(LOGISTIC, 2.8)).toBeCloseTo(Math.log(0.8), 6);
  });
  it.each(MAPS_1D.map((m) => [m.id, m] as const))('measures Feigenbaum’s constants on the %s map', (_id, map) => {
    const r = superstable(map, 10);
    expect(r).toHaveLength(10);
    const d = gapRatios(r);
    expect(d[d.length - 1]).toBeCloseTo(DELTA, 2);
    const w = forkWidths(map, r);
    expect(-w[w.length - 2] / w[w.length - 1]).toBeCloseTo(ALPHA, 2);
  });
  it('knows two superstable values exactly', () => {
    expect(superstable(LOGISTIC, 2)[1]).toBeCloseTo(1 + Math.sqrt(5), 10);
    expect(superstable(QUADRATIC, 2)[1]).toBeCloseTo(-1, 10);
    expect(superstable(SINE, 1)[0]).toBe(0.5);
  });
  it('counts cycles', () => {
    // At r = 4 fⁿ has 2ⁿ fixed points, so the cycles of length n are counted by necklaces.
    expect([1, 2, 3, 4, 5, 6].map((n) => cyclesOfLength(LOGISTIC, 4, n))).toEqual([2, 1, 2, 3, 6, 9]);
    expect(periodicPoints(LOGISTIC, 4, 5)).toHaveLength(32);
    expect(cyclesOfLength(LOGISTIC, 3.82, 3)).toBe(0);
    expect(cyclesOfLength(LOGISTIC, 3.84, 3)).toBe(2);
    for (const n of [4, 5, 6, 7, 8]) expect(cyclesOfLength(LOGISTIC, 3.84, n), `length ${n}`).toBeGreaterThan(0);
  });
  it('orders numbers as Sharkovskii did', () => {
    expect(sharkovskiiOrder(12)).toEqual([3, 5, 7, 9, 11, 6, 10, 12, 8, 4, 2, 1]);
  });
  it('draws cobwebs and columns that stay finite', () => {
    expect(cobweb(LOGISTIC, 2, 0.25, 2)).toEqual([[0.25, 0], [0.25, 0.375], [0.375, 0.375], [0.375, 0.46875], [0.46875, 0.46875]]);
    expect(orbit1D(QUADRATIC, 0.25, 5, 100).length).toBeLessThan(10);
    const col = new Uint16Array(50);
    visitColumn(LOGISTIC, 3.2, 0, 1, 50, 300, 1000, col);
    expect(col.filter((v) => v).length).toBe(2);
    expect(col.reduce((a, b) => a + b, 0)).toBe(300);
  });
});

describe('flows', () => {
  it('integrates a harmonic motion to the order it should', () => {
    const f = (x: number, y: number) => [y, -x, 0] as const;
    const err = (h: number) => {
      let p: Vec3 = [1, 0, 0];
      for (let k = 0; k < 1 / h; k++) p = rk4(f, p, h);
      return Math.hypot(p[0] - Math.cos(1), p[1] + Math.sin(1));
    };
    expect(Math.log2(err(0.1) / err(0.05))).toBeCloseTo(4, 0);
  });
  it.each(ATTRACTORS_3D.map((a) => [a.name, a] as const))('%s stays bounded and is chaotic', (_n, a) => {
    const s = lyapunovSpectrum(fieldOf(a), a.start, 250, a.step * 1.5, 60)!;
    expect(s).not.toBeNull();
    expect(s[0]).toBeGreaterThan(0.02);
    expect(Math.abs(s[1])).toBeLessThan(0.06);
    expect(s[2]).toBeLessThan(0);
  });
  it('finds Lorenz’s exponents, whose sum is the constant rate of loss of volume', () => {
    const s = lyapunovSpectrum(fieldOf(ATTRACTORS_3D[0]), [1, 1, 20], 600, 0.01)!;
    expect(s[0]).toBeCloseTo(0.906, 1);
    expect(s[0] + s[1] + s[2]).toBeCloseTo(-(10 + 1 + 8 / 3), 2);
    expect(kaplanYorke(s)).toBeCloseTo(2.06, 1);
    expect(kaplanYorke([-1, -2, -3])).toBe(0);
  });
  it('sees two starts part at the rate of the exponent, then stop', () => {
    const f = fieldOf(ATTRACTORS_3D[0]);
    let [a, b]: Vec3[] = [[1, 1, 20], [1 + 1e-10, 1, 20]];
    const s: { t: number; log: number }[] = [];
    for (let k = 1; k <= 9000; k++) {
      [a, b] = [rk4(f, a, 0.005), rk4(f, b, 0.005)];
      if (k % 10 === 0) s.push({ t: k * 0.005, log: Math.log10(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) });
    }
    const early = s.filter((p) => p.t > 2 && p.t < 20);
    const rate = ((early[early.length - 1].log - early[0].log) / 18) * Math.LN10;
    expect(rate).toBeGreaterThan(0.5);
    expect(rate).toBeLessThan(1.4);
    expect(Math.max(...s.map((p) => p.log))).toBeLessThan(2);
  });
  it('makes Lorenz’s tent from successive peaks', () => {
    const p = peaks(fieldOf(ATTRACTORS_3D[0]), [1, 1, 20], 300);
    expect(p).toHaveLength(300);
    // Every branch is steeper than 1, so no cycle can attract: compare neighbours in height.
    const pairs = p.slice(0, -1).map((v, k) => [v, p[k + 1]]).sort((a, b) => a[0] - b[0]);
    const cusp = pairs.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    const left = pairs.filter((q) => q[0] < cusp - 1);
    for (let k = 1; k < left.length; k++) if (left[k][0] - left[k - 1][0] > 0.02) expect((left[k][1] - left[k - 1][1]) / (left[k][0] - left[k - 1][0])).toBeGreaterThan(1);
  });
  it.each(ATTRACTORS_2D.map((a) => [a.name, a] as const))('the %s map stays bounded and does not settle', (_n, a) => {
    let [x, y] = [0.1, 0.1];
    const seen = new Set<string>();
    for (let k = 0; k < 20000; k++) {
      [x, y] = a.iterate(x, y, a.params);
      if (k > 1000) seen.add(`${x.toFixed(4)},${y.toFixed(4)}`);
    }
    expect(Math.hypot(x, y)).toBeLessThan(100);
    expect(seen.size).toBeGreaterThan(1000);
  });
});

describe('Life', () => {
  const start = (id: string, w = 200, h = 160) => {
    const p = LIFE_PATTERNS.find((q) => q.id === id)!;
    return { p, sheet: place(emptySheet(w, h), p.rle, w / 2, h / 2) };
  };
  const run = (s: Sheet, n: number) => {
    let t = s;
    for (let k = 0; k < n; k++) t = lifeStep(t);
    return t;
  };
  const same = (a: Sheet, b: Sheet, [dx, dy]: readonly [number, number] = [0, 0]) => {
    for (let j = 20; j < a.height - 20; j++) for (let i = 20; i < a.width - 20; i++) if (a.cells[j * a.width + i] !== b.cells[(j + dy) * b.width + i + dx]) return false;
    return true;
  };
  it.each(LIFE_PATTERNS.filter((p) => p.kind === 'oscillator' || p.kind === 'spaceship').map((p) => [p.id, p] as const))('%s has the period and move stated, and no shorter one', (id, p) => {
    const { sheet } = start(id);
    expect(population(sheet)).toBe(readRle(p.rle).cells.length);
    expect(same(sheet, run(sheet, p.period), p.move)).toBe(true);
    for (let k = 1; k < p.period; k++) {
      const s = run(sheet, k);
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) expect(same(sheet, s, [dx, dy])).toBe(false);
    }
  });
  it('fires a glider every thirty generations', () => {
    const { sheet } = start('gun', 300, 260);
    const at = (n: number) => population(run(sheet, n));
    const a = at(120);
    expect(at(150) - a).toBe(5);
    expect(at(180) - a).toBe(10);
  });
  it('settles the R-pentomino at 1103 and kills the diehard at 130', () => {
    const { sheet } = start('r-pentomino', 700, 700);
    const before = run(sheet, 1102);
    const settled = run(before, 1);
    // From here only blocks, blinkers and gliders remain, so the count repeats every four generations.
    expect(population(settled)).toBe(116);
    expect(population(run(settled, 4))).toBe(116);
    const d = start('diehard').sheet;
    expect(population(run(d, 129))).toBeGreaterThan(0);
    expect(population(run(d, 130))).toBe(0);
  });
  it('lets gliders leave at the edge without trace', () => {
    const { sheet } = start('glider', 40, 40);
    const end = run(sheet, 200);
    expect(population(end)).toBeLessThanOrEqual(4);
    expect(population(soup(100, 80, 0.4, 1))).toBeGreaterThan(500);
  });
});

describe('rules on a line', () => {
  it('draws Pascal’s triangle mod 2 with rule 90', () => {
    const row = new Uint8Array(200);
    row[100] = 1;
    const rows = elementaryHistory(90, row, 63);
    const pascal = pascalMod(64, 2);
    for (let n = 0; n < 64; n++) for (let k = 0; k <= n; k++) expect(rows[n][100 - n + 2 * k]).toBe(pascal[n][k]);
  });
  it('obeys Lucas’s count for primes', () => {
    for (const [p, k] of [[2, 6], [3, 4], [5, 3], [7, 2]]) {
      const n = pascalMod(p ** k, p).reduce((s, r) => s + r.reduce((t, v) => t + (v ? 1 : 0), 0), 0);
      expect(n).toBe(lucasCount(p, k));
    }
    expect(pascalMod(3, 1)[2]).toEqual(Uint8Array.of(0, 0, 0));
  });
  it('spreads damage at full speed for rule 90 and not at all for rule 0', () => {
    const row = randomRow(301, 4);
    const d = damage(90, row, 150, 100);
    expect(d.width[100]).toBe(201);
    expect(damage(0, row, 150, 5).width.slice(1)).toEqual([0, 0, 0, 0, 0]);
    expect(damage(204, row, 150, 50).width[50]).toBe(1);
    expect(damage(30, row, 150, 100).width[100]).toBeGreaterThan(110);
  });
});
