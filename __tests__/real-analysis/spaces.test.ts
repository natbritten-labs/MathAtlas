import { describe, expect, it } from 'vitest';
import { bernstein, chebyshevNodes, distances, evenNodes, fourierSum, gridX, integral01, interpolant, leastSquares, lebesgueFunction, lerp, minimax } from '@/lib/real-analysis/approximate';
import { bareSpot, finiteCover, lebesgueNumber, openEndCover } from '@/lib/real-analysis/covers';
import { bestCut, enclosures, runningArea, squeeze, tallKernels, tallestIn, type Spikes } from '@/lib/real-analysis/darboux';
import { applyMap, fixedPoint, fromCorners, gap, picard, solution, stepsFor, stretch } from '@/lib/real-analysis/fixed-points';
import { formula } from '@/lib/real-analysis/formula';
import { exact, q } from '@/lib/real-analysis/rational';
import { addDigits, around, base, childCell, cubeCurve, doors, pointAt, polyline, timeDigits, timesAt, type Cell, type CurveName } from '@/lib/real-analysis/space-filling';

const grid = gridX(1025);
const range = (n: number) => Array.from({ length: n }, (_, k) => k);

describe('covers', () => {
  it('always finds a finite cover of [0, 1] when the tents have a least width', () => {
    const centres = range(2001).map((k) => k / 2000);
    for (const r of [() => 0.01, (x: number) => 0.004 + 0.1 * x * x, (x: number) => 0.03 + 0.02 * Math.sin(40 * x)]) {
      const c = finiteCover(centres, r, 0, 1);
      expect(c.done).toBe(true);
      expect(bareSpot(c.chosen, 0, 1)).toBeNull();
      const L = lebesgueNumber(c.chosen, 0, 1);
      expect(L).toBeGreaterThan(0);
      for (let x = 0; x <= 1 - L; x += 0.0007) expect(c.chosen.some((o) => o.c - o.r < x && x + 0.999 * L < o.c + o.r)).toBe(true);
    }
  });
  it('never reaches 0 with the tents of (0, 1]', () => {
    let before = 0;
    for (const f of [0.1, 0.01, 1e-6, 1e-12]) {
      const c = openEndCover(f);
      expect(bareSpot(c, f, 1)).toBeNull();
      expect(bareSpot(c, 0, 1)).toBe(0);
      expect(c.length).toBeGreaterThan(before);
      before = c.length;
    }
    expect(bareSpot([{ c: 0.25, r: 0.25 }, { c: 0.75, r: 0.25 }], 0.1, 0.9)).toBe(0.5);
  });
});

describe('upper and lower sums', () => {
  it('trap the integral', () => {
    for (const [s, a, b, I] of [['x^2', 0, 1, 1 / 3], ['sin(x)', 0, Math.PI, 2], ['exp(-x^2)', 0, 2, 0.8820813907624217], ['sign(x)', -1, 2, 1], ['abs(x)', -1, 1, 1]] as const) {
      const f = formula(s).enclose;
      let cuts: number[] = [a, b];
      let last = Infinity;
      for (let k = 0; k < 40; k++) {
        const r = squeeze(f, cuts);
        expect(r.lower).toBeLessThanOrEqual(I + 1e-12);
        expect(r.upper).toBeGreaterThanOrEqual(I - 1e-12);
        expect(r.upper - r.lower).toBeLessThanOrEqual(last + 1e-9);
        last = r.upper - r.lower;
        cuts = [...cuts, bestCut(r)!].sort((x, y) => x - y);
      }
      expect(last).toBeLessThan(0.2);
    }
    const wild = squeeze(formula('1/x').enclose, [0, 0.5, 1]);
    expect(wild.upper).toBe(Infinity);
    expect(squeeze(formula('sqrt(x)').enclose, [-2, -1, 1]).hole).toBe(true);
  });
  it('hold the whole graph in boxes that close on its highest and lowest point', () => {
    for (const [s, a, b, top] of [['x sin(3x)', 0, 3, 2.63891], ['x^3 - 3x', -2, 2, 2], ['sin(1/x)', 0, 1, 1]] as const) {
      const f = formula(s);
      const cells = enclosures(f.enclose, a, b, 200);
      for (let i = 0; i <= 500; i++) {
        const x = a + ((b - a) * i) / 500;
        const y = f.f(x);
        if (Number.isFinite(y)) expect(cells.some((c) => c.a <= x && x <= c.b && c.lo <= y && y <= c.hi)).toBe(true);
      }
      expect(Math.max(...cells.map((c) => c.hi))).toBeCloseTo(top, 2);
    }
  });
  it('finds the tallest kernel of Thomae’s popcorn in every piece', () => {
    const phi = (m: number) => range(m).filter((k) => { let [a, b] = [k + 1, m]; while (b) [a, b] = [b, a % b]; return a === 1; }).length;
    for (const e of [0.3, 0.1, 0.03]) expect(tallKernels(e).length).toBe(1 + range(Math.ceil(1 / e) - 1).reduce((s, k) => s + phi(k + 1), 0));
    for (const m of [1, 2, 7, 60, 240]) {
      const top = tallestIn(m, (d) => 1 / d);
      for (let i = 0; i < m; i++) {
        // the simplest fraction n/d with i/m ≤ n/d ≤ (i + 1)/m, by trying them all in order
        let d = 1;
        while (!range(d + 1).some((n) => n * m >= i * d && n * m <= (i + 1) * d)) d++;
        expect(top[i].h).toBe(1 / d);
        expect(top[i].x * m).toBeGreaterThanOrEqual(i - 1e-9);
        expect(top[i].x * m).toBeLessThanOrEqual(i + 1 + 1e-9);
      }
    }
    // the largest sum tends to 0, unless every fraction counts the same
    const largest = (m: number, h: Spikes) => tallestIn(m, h).reduce((s, t) => s + t.h / m, 0);
    expect(largest(2000, (d) => 1 / d)).toBeLessThan(0.05);
    expect(largest(2000, () => 1)).toBeCloseTo(1, 12);
  });
  it('adds up running areas', () => {
    expect(runningArea([0, 1, 1, 3], [0, 2, -1, -1])).toEqual([0, 1, 1, -1]);
  });
});

describe('approximation', () => {
  it('has Bernstein polynomials with their known errors', () => {
    // B_n(x²) = x² + x(1 − x)/n
    for (const n of [1, 7, 100, 1000]) bernstein((x) => x * x, n, grid).forEach((v, i) => expect(v).toBeCloseTo(grid[i] ** 2 + (grid[i] * (1 - grid[i])) / n, 10));
    // |x − ½| at ½ is off by about 1/√(2πn)
    expect(bernstein((x) => Math.abs(x - 0.5), 400, Float64Array.of(0.5))[0] * Math.sqrt(2 * Math.PI * 400)).toBeCloseTo(1, 2);
  });
  it('reproduces polynomials and waves', () => {
    const cubic = grid.map((x) => 1 - 3 * x + 4 * x ** 3);
    expect(distances(leastSquares(cubic, 3), cubic).sup).toBeLessThan(1e-9);
    expect(distances(leastSquares(cubic, 2), cubic).l2).toBeGreaterThan(0.01);
    const wave = grid.map((x) => 2 + Math.sin(6 * Math.PI * x));
    expect(distances(fourierSum(wave, 3), wave).sup).toBeLessThan(1e-9);
    expect(integral01(grid.map((x) => x ** 3))).toBeCloseTo(0.25, 14);
    expect(lerp([0, 1, 0], 0.25)).toBe(0.5);
  });
  it('gives nearest polynomials that no other of the same kind beats', () => {
    const v = grid.map((x) => Math.abs(x - 0.4) + 0.3 * Math.sin(9 * x));
    for (const n of [0, 1, 3, 6, 10]) {
      const [ls, mm] = [leastSquares(v, n), minimax(v, n)];
      expect(distances(mm.values, v).sup).toBeCloseTo(mm.error, 12);
      expect(mm.error).toBeLessThan(distances(ls, v).sup + 1e-12);
      expect(distances(ls, v).l2).toBeLessThan(distances(mm.values, v).l2 + 1e-9);
      expect(mm.error / mm.floor).toBeCloseTo(1, 6);
      expect(mm.touches).toHaveLength(n + 2);
      for (let k = 1; k < n + 2; k++) expect(mm.touches[k].sign).toBe(-mm.touches[k - 1].sign);
    }
    // the best line to x² on [0, 1] misses by 1/8
    expect(minimax(grid.map((x) => x * x), 1).error).toBeCloseTo(1 / 8, 6);
  });
  it('shows Runge’s trouble and Chebyshev’s cure', () => {
    const f = (x: number) => 1 / (1 + 25 * x * x);
    const err = (nodes: number[]) => Math.max(...range(801).map((k) => Math.abs(interpolant(nodes, nodes.map(f))(-1 + k / 400) - f(-1 + k / 400))));
    expect(err(evenNodes(21))).toBeGreaterThan(50);
    expect(err(chebyshevNodes(21))).toBeLessThan(0.02);
    const L = (nodes: number[]) => Math.max(...range(801).map((k) => lebesgueFunction(nodes)(-1 + k / 400)));
    expect(L(evenNodes(11))).toBeCloseTo(29.9, 0);
    expect(L(chebyshevNodes(11))).toBeCloseTo((2 / Math.PI) * (Math.log(11) + 0.5772 + Math.log(8 / Math.PI)), 1);
    expect(interpolant([-1, 0, 1], [1, 0, 1])(0.3)).toBeCloseTo(0.09, 14);
  });
});

describe('fixed points', () => {
  it('finds the point under itself', () => {
    const m = fromCorners([0.2, 0.3], [0.6, 0.45], [0.05, 0.6]);
    const p = fixedPoint(m)!;
    const r = applyMap(m, p);
    expect(Math.hypot(r[0] - p[0], r[1] - p[1])).toBeLessThan(1e-14);
    let x: readonly [number, number] = [0.9, 0.9];
    const start = Math.hypot(applyMap(m, x)[0] - x[0], applyMap(m, x)[1] - x[1]);
    const n = stepsFor(stretch(m), start, 1e-6);
    for (let k = 0; k < n; k++) x = applyMap(m, x);
    expect(Math.hypot(x[0] - p[0], x[1] - p[1])).toBeLessThan(1e-6);
    expect(stretch({ a: 0, b: -2, c: 2, d: 0, e: 0, f: 0 })).toBeCloseTo(2, 14);
    expect(stepsFor(1, 1, 1e-3)).toBe(Infinity);
    expect(fixedPoint({ a: 1, b: 0, c: 0, d: 1, e: 1, f: 0 })).toBeNull();
  });
  it('iterates Picard’s integral to the solution', () => {
    const p = picard((_, y) => y, 0, 1, 1, 5);
    // y₅ is the Taylor polynomial of e^t
    p.t.forEach((t, i) => expect(p.curves[5][i]).toBeCloseTo(1 + t + t ** 2 / 2 + t ** 3 / 6 + t ** 4 / 24 + t ** 5 / 120, 8));
    const f = (t: number, y: number) => Math.sin(t) - y * y;
    expect(gap(picard(f, 0, 0.5, 1.2, 14).curves[14], solution(f, 0, 0.5, 1.2)).sup).toBeLessThan(1e-5);
    // y′ = 1 + y² runs away at π/2
    const s = solution((_, y) => 1 + y * y, 0, 0, 3);
    expect(Number.isNaN(s[800])).toBe(true);
    expect(s[400 + 133]).toBeCloseTo(Math.tan((133 / 400) * 3), 6);
    // a different first guess leads to the same place
    expect(gap(picard((_, y) => y, 0, 1, 1, 20, (t) => 3 * Math.sin(5 * t)).curves[20], solution((_, y) => y, 0, 1, 1)).sup).toBeLessThan(1e-7);
  });
});

describe('space-filling curves', () => {
  const curves: CurveName[] = ['hilbert', 'peano'];
  it('visits every cell once, moving to a neighbour each time', () => {
    for (const c of curves) {
      const level = c === 'hilbert' ? 5 : 3;
      const p = polyline(c, level);
      const side = c === 'hilbert' ? 32 : 27;
      expect(new Set(range(side * side).map((k) => `${Math.round(p[2 * k] * side - 0.5)},${Math.round(p[2 * k + 1] * side - 0.5)}`)).size).toBe(side * side);
      for (let k = 1; k < side * side; k++) expect(Math.abs(p[2 * k] - p[2 * k - 2]) + Math.abs(p[2 * k + 1] - p[2 * k - 1])).toBeCloseTo(1 / side, 12);
    }
    const cube = cubeCurve(3);
    expect(new Set(range(512).map((k) => [0, 1, 2].map((j) => Math.round(cube[3 * k + j] * 8 - 0.5)).join())).size).toBe(512);
    for (let k = 1; k < 512; k++) expect([0, 1, 2].reduce((s, j) => s + Math.abs(cube[3 * k + j] - cube[3 * k + j - 3]), 0)).toBeCloseTo(1 / 8, 12);
  });
  it('leaves each cell where it enters the next, so the limit is continuous', () => {
    const whole: Cell = { x: 0.5, y: 0.5, half: 0.5, turn: [1, 0, 0, 1] };
    for (const c of curves) {
      const check = (p: Cell, left: number) => {
        const kids = range(base(c)).map((k) => childCell(c, p, k));
        const D = kids.map((k) => doors(c, k));
        const P = doors(c, p);
        expect(D[0].inX).toBeCloseTo(P.inX, 12);
        expect(D[0].inY).toBeCloseTo(P.inY, 12);
        expect(D.at(-1)!.outX).toBeCloseTo(P.outX, 12);
        expect(D.at(-1)!.outY).toBeCloseTo(P.outY, 12);
        for (let k = 1; k < D.length; k++) expect(Math.abs(D[k].inX - D[k - 1].outX) + Math.abs(D[k].inY - D[k - 1].outY)).toBeLessThan(1e-12);
        if (left) kids.forEach((k) => check(k, left - 1));
      };
      check(whole, 2);
      // |H(s) − H(t)| ≤ C √|s − t|
      for (let k = 0; k < 2000; k++) {
        const [s, t] = [(k * 0.618034) % 1, (k * 0.618034 + 10 ** (-1 - (k % 7))) % 1];
        const [a, b] = [pointAt(c, s), pointAt(c, t)];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(3.8 * Math.sqrt(Math.abs(s - t)) + 1e-7);
      }
    }
  });
  it('finds every time a point is visited', () => {
    // the middle of the square is met three times by Hilbert's curve
    expect(timesAt('hilbert', q(1, 2), q(1, 2))).toHaveLength(3);
    expect(timesAt('hilbert', q(0), q(0))).toHaveLength(1);
    const counts = new Set<number>();
    for (const c of curves) for (let i = 1; i < 32; i++) for (let j = 1; j < 32; j++) {
      const [x, y] = c === 'hilbert' ? [q(i, 32), q(j, 32)] : [q(i % 27, 27), q(j % 27, 27)];
      const depth = 20;
      const T = timesAt(c, x, y, depth);
      if (c === 'hilbert') counts.add(T.length);
      expect(T.length >= 1 && T.length <= 4).toBe(true);
      for (const { from } of T.slice(0, 2)) {
        const [px, py] = pointAt(c, (Number(from) + 0.5) / base(c) ** depth);
        expect(Math.abs(px - Number(x.n) / Number(x.d)) + Math.abs(py - Number(y.n) / Number(y.d))).toBeLessThan(1e-4);
      }
    }
    expect([...counts].sort()).toEqual([2, 3, 4]);
    // a point off every grid line is met once
    expect(timesAt('hilbert', q(1, 3), q(3, 7))).toHaveLength(1);
  });
  it('visits each point as often as a separate construction of the two curves says', () => {
    // Hilbert’s order by the usual bit rule; Peano’s by its serpentine rule on base-3 digits
    const hilbert = (n: number, d: number): [number, number] => {
      let [x, y, t] = [0, 0, d];
      for (let s = 1; s < n; s *= 2) {
        const rx = 1 & (t >> 1);
        const ry = 1 & (t ^ rx);
        if (!ry) {
          if (rx) [x, y] = [s - 1 - x, s - 1 - y];
          [x, y] = [y, x];
        }
        [x, y, t] = [x + s * rx, y + s * ry, t >> 2];
      }
      return [x, y];
    };
    const peano = (n: number, d: number): [number, number] => {
      let [x, y, fx, fy] = [0, 0, false, false];
      for (let s = (n * n) / 9; s >= 1; s /= 9) {
        const k = Math.floor(d / s) % 9;
        const a = Math.floor(k / 3);
        const b = a % 2 ? 2 - (k % 3) : k % 3;
        [x, y] = [3 * x + (fx ? 2 - a : a), 3 * y + (fy ? 2 - b : b)];
        [fx, fy] = [fx !== (b % 2 === 1), fy !== (a % 2 === 1)];
      }
      return [x, y];
    };
    for (const [c, n, grid, walk] of [['hilbert', 256, 16, hilbert], ['peano', 243, 9, peano]] as const) {
      const when = new Int32Array(n * n);
      for (let d = 0; d < n * n; d++) {
        const [x, y] = walk(n, d);
        when[x * n + y] = d;
      }
      const seen = new Set<number>();
      for (let i = 0; i <= grid; i++) for (let j = 0; j <= grid; j++) {
        const [X, Y] = [(i * n) / grid, (j * n) / grid];
        const cells = [X - 1, X].flatMap((x) => [Y - 1, Y].filter((y) => x >= 0 && y >= 0 && x < n && y < n).map((y) => when[x * n + y])).sort((p, r) => p - r);
        const visits = 1 + cells.slice(1).filter((d, k) => d - cells[k] > 1).length;
        seen.add(visits);
        expect(timesAt(c, q(i, grid), q(j, grid)).length, `${c} ${i} ${j}`).toBe(visits);
      }
      expect(Math.max(...seen)).toBe(4);
    }
  });
  it('shows the same surroundings from close by as from the whole drawing', () => {
    const digits = timeDigits('hilbert', q(5, 13), 40);
    expect(digits.reduce((s, d, k) => s + d / 4 ** (k + 1), 0)).toBeCloseTo(5 / 13, 12);
    const [x, y] = pointAt('hilbert', 5 / 13);
    const L = around('hilbert', digits, 4, 3);
    const real = polyline('hilbert', 7);
    const set = new Set(range(4 ** 7).map((k) => `${real[2 * k].toFixed(6)},${real[2 * k + 1].toFixed(6)}`));
    let seen = 0;
    for (let k = 0; k < L.path.length; k += 2) {
      if (Number.isNaN(L.path[k])) continue;
      seen++;
      // units: the half side of a level-4 cell
      const [px, py] = [x + L.path[k] / 32, y + L.path[k + 1] / 32];
      expect([-1, 0, 1].some((a) => [-1, 0, 1].some((b) => set.has(`${(px + a * 1e-6).toFixed(6)},${(py + b * 1e-6).toFixed(6)}`)))).toBe(true);
    }
    expect(seen).toBeGreaterThan(60);
    const deep = around('hilbert', timeDigits('hilbert', q(5, 13), 330), 300, 3);
    expect(deep.path.filter((v) => Number.isFinite(v)).length).toBeGreaterThan(100);
    expect(addDigits([0, 3, 3], 1, 4)).toEqual([1, 0, 0]);
    expect(addDigits([0, 0], -1, 4)).toBeNull();
    expect(exact(0.5).d).toBe(BigInt(2));
  });
});
