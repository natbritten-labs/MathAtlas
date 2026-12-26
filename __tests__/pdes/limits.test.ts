import { describe, expect, it } from 'vitest';
import { carry, factor, implicitHeat, worstFactor } from '@/lib/pdes/schemes';
import { cornerAnswer, refine, solveRoom, startPoints, tileConducts } from '@/lib/pdes/elements';
import { advance, findLaw, judge, newRun, readEquation, RING, samplesOf, type Typed } from '@/lib/pdes/equation';
import { fateOfHeap, fujita, newHeap, smallestAnswer, stepHeap, tipPower, wedge, wedgeHeight, wedgeSlope } from '@/lib/pdes/limits';

describe('schemes', () => {
  const n = 80;
  const wave = Float64Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * i) / n));
  it('carry a wave round the ring, or explode, as von Neumann says', () => {
    for (const s of ['upwind', 'lax-wendroff', 'implicit', 'centred'] as const) {
      const u = carry(wave, 0.5, s);
      const size = Math.sqrt((u.reduce((a, v) => a + v * v, 0) * 2) / n);
      expect(size).toBeCloseTo(factor(0.5, (2 * Math.PI) / n, s), 9);
    }
    expect(worstFactor(0.9, 'upwind')).toBeLessThanOrEqual(1 + 1e-12);
    expect(worstFactor(1.05, 'upwind')).toBeGreaterThan(1.05);
    expect(worstFactor(3, 'implicit')).toBeLessThanOrEqual(1);
    expect(worstFactor(0.1, 'centred')).toBeGreaterThan(1);
    let u: Float64Array = wave;
    for (let k = 0; k < n; k++) u = carry(u, 1, 'lax-wendroff');
    u.forEach((v, i) => expect(v).toBeCloseTo(wave[i], 9));
    expect(implicitHeat(wave, 50).reduce((a, b) => a + b, 0)).toBeCloseTo(0, 9);
  });
});

describe('finite elements', () => {
  it('know the corner', () => {
    expect(cornerAnswer(0, -0.5)).toBeCloseTo(0, 9);
    expect(cornerAnswer(0.5, 0)).toBeCloseTo(0, 9);
  });
  it('gain more from points put where they are needed', () => {
    const plain = [3, 6, 12].map((k) => solveRoom(startPoints(k)));
    expect(plain[1].error).toBeLessThan(0.6 * plain[0].error);
    let s = solveRoom(startPoints(3));
    while (s.mesh.x.length < plain[2].mesh.x.length) s = solveRoom(refine(s, 0.15));
    expect(s.error).toBeLessThan(0.7 * plain[2].error);
    const area = s.mesh.triangles.reduce((a, [p, q, r]) => a + ((s.mesh.x[q] - s.mesh.x[p]) * (s.mesh.y[r] - s.mesh.y[p]) - (s.mesh.y[q] - s.mesh.y[p]) * (s.mesh.x[r] - s.mesh.x[p])) / 2, 0);
    expect(area).toBeCloseTo(3, 6);
  });
  it('average a mixture: layers as series and parallel, a chessboard as the geometric mean', () => {
    const layers = Float64Array.from({ length: 64 }, (_, i) => (i % 2 ? 9 : 1));
    const l = tileConducts(layers, 8);
    expect(l.across).toBeCloseTo(1.8, 6);
    expect(l.down).toBeCloseTo(5, 6);
    const chess = Float64Array.from([4, 1, 1, 4]);
    const [a, b] = [8, 32].map((s) => tileConducts(chess, 2, s).across);
    expect(b).toBeLessThan(a);
    expect(b).toBeGreaterThan(2);
    expect(b).toBeCloseTo(2, 1);
  });
});

describe('a typed equation', () => {
  const read = (s: string, order: 1 | 2 = 1) => readEquation(s, order).value as Typed;
  const start = Float64Array.from({ length: 160 }, (_, i) => Math.cos((4 * Math.PI * i) / 160));
  it('is read or refused with a reason', () => {
    for (const s of ['uxx', 'u_xx + u(1-u)', '-6u ux - uxxx', 'uxx - sin(u)', '-uxx - uxxxx - ux^2/2', 'u_{xx} + x^2 u', 'abs(ux)']) expect(readEquation(s, 1).error).toBeNull();
    for (const s of ['', 'ut = uxx', 'uxxxxx', 'v', 'u+', 'p + 1', '1/0', 'x'.repeat(200)]) expect(readEquation(s, 1).error).toBeTruthy();
    expect(read('u^2 uxx').highest).toBe(2);
  });
  it('is judged by its shortest ripples', () => {
    const at = (s: string, o: 1 | 2 = 1) => judge(read(s, o), samplesOf(newRun(start)));
    const then = (time: number) => judge(read('-t uxx', 1), samplesOf({ ...newRun(start), time }));
    expect([then(0), then(1)]).toEqual(['fine', 'ill-posed']);
    expect(at('uxx')).toBe('fine');
    expect(at('-uxx')).toBe('ill-posed');
    expect(at('u uxx')).toBe('ill-posed');
    expect(at('-uxx - uxxxx')).toBe('fine');
    expect(at('uxxxx')).toBe('ill-posed');
    expect(at('uxx', 2)).toBe('fine');
    expect(at('-uxx', 2)).toBe('ill-posed');
    expect(at('u - u^3')).toBe('plain');
    expect(at('ux', 1)).toBe('fine');
  });
  it('runs and matches exact answers', () => {
    const k = (4 * Math.PI) / RING;
    const r = newRun(start);
    advance(read('uxx'), r, 0.5, 5000);
    expect(r.u[0]).toBeCloseTo(Math.exp(-k * k * 0.5), 3);
    const w = newRun(start);
    advance(read('uxx', 2), w, 1, 5000);
    expect(w.u[0]).toBeCloseTo(Math.cos(k), 2);
    const b = newRun(start.map(() => 1));
    advance(read('u^2'), b, 2, 20000);
    expect(b.gone).toBe('blow-up');
    expect(b.time).toBeCloseTo(1, 1);
  });
  it('can be found again from a film', () => {
    const cases: [string, number[]][] = [
      ['0.4uxx', [0, 0, 0.4, 0, 0]],
      ['0.1uxx - u ux', [0, 0, 0.1, 0, -1]],
      ['-0.7ux - 0.15 u', [-0.15, -0.7, 0, 0, 0]],
      ['-uxxx - 6u ux', [0, 0, 0, -1, -6]],
    ];
    for (const [s, want] of cases) {
      const r = newRun(Float64Array.from({ length: 160 }, (_, i) => Math.exp(-(((i - 60) / 12) ** 2)) + 0.5 * Math.exp(-(((i - 110) / 9) ** 2))));
      const film: Float64Array[] = [];
      for (let k = 0; k < 14; k++) {
        film.push(r.u);
        advance(read(s), r, 0.02, 4000);
      }
      const { amounts, left } = findLaw(film, 0.02, RING / 160);
      amounts.forEach((v, i) => expect(Math.abs(v - want[i])).toBeLessThan(0.08 * Math.max(1, Math.abs(want[i]))));
      expect(left).toBeLessThan(0.1);
    }
  });
});

describe('edges of the theory', () => {
  it('a source can win or lose', () => {
    expect(fujita(2)).toBe(2);
    expect(fateOfHeap(0.3, 1, 3, 3)).toBe('dies out');
    expect(fateOfHeap(4, 1, 3, 3)).toBe('blows up');
    const s = newHeap(1, 1e6);
    // Flat in the middle: u' = u², which blows up at time 1.
    for (let k = 0; k < 200000 && !s.blown; k++) stepHeap(s, 1, 2);
    expect(s.time).toBeCloseTo(1, 1);
  });
  it('a corner that sticks in has an endless slope', () => {
    const rim = Float64Array.from({ length: 61 }, (_, i) => Math.sin((Math.PI * i) / 60));
    const w = wedge(1.5 * Math.PI, rim);
    expect(wedgeHeight(w, 1, 0.75 * Math.PI)).toBeCloseTo(1, 6);
    const p = Math.log(wedgeSlope(w, 1e-4, 1) / wedgeSlope(w, 1e-5, 1)) / Math.LN10;
    expect(p).toBeCloseTo(tipPower(1.5 * Math.PI), 6);
    expect(p).toBeCloseTo(-1 / 3, 6);
    expect(wedgeSlope(wedge(Math.PI / 2, rim), 1e-6, 0.4)).toBeLessThan(1e-4);
  });
  it('one equation has answers for every ripple and its neighbour has not', () => {
    const f = Float64Array.from({ length: 401 }, (_, i) => Math.exp(-(((-1 + i / 200) / 0.3) ** 2)));
    for (const b of ['steady', 'touching'] as const) expect(smallestAnswer(f, 60, b)).toBeLessThan(0.5);
    expect(smallestAnswer(f, -60, 'crossing')).toBeLessThan(0.5);
    const [p, q] = [smallestAnswer(f, 30, 'crossing'), smallestAnswer(f, 60, 'crossing')];
    // It grows like e^{η/2}, up to a small power of η.
    expect((q - p) * Math.LN10).toBeGreaterThan(12);
    const even = f.map((v, i) => (v * (i - 200)) / 200);
    expect(smallestAnswer(even, 60, 'crossing')).toBeLessThan(1);
  });
});
