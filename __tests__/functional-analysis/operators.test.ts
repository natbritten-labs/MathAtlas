import { describe, expect, it } from 'vitest';
import { realMatrixEigenvalues } from '@/components/RandomMatrix/BeyondSemicircle/nonsymmetric';
import { svd } from '@/lib/linear-algebra/decompositions';
import { makeRng } from '@/lib/mechanics/numerics';
import { GRID, inner, mix, N, sample, shape, size } from '@/lib/functional-analysis/curves';
import { blur, blurFactor, board, cosineParts, fredholm, fromCosines, fromSines, KERNELS, machine, MACHINES, mostStretched, rebuild, run, sineParts, takeApart, unblur, type KernelId, type MachineId } from '@/lib/functional-analysis/operators';
import { fitThrough, halves, KINDS, slopeDot, slopeRepresenter, weightOf, windowWeight, type KindId } from '@/lib/functional-analysis/functionals';
import { cmatrix, cornerEigenvalues, eigenvaluesOf, flow2, norm2by2, resolventProbe, symbolAt, toHessenberg, truncation, windingAbout } from '@/lib/functional-analysis/matrices';

const rng = makeRng(11);
describe('machines', () => {
  it('stretch no more than their exact norms, and come near them', () => {
    for (const id of Object.keys(MACHINES) as MachineId[]) {
      const m = MACHINES[id].make(N);
      const { gain, input } = mostStretched(m, shape('mixed'), 400);
      if (id === 'slope') expect(gain).toBeGreaterThan(N);
      else {
        expect(gain).toBeLessThanOrEqual(MACHINES[id].exact + 2e-3);
        expect(gain).toBeGreaterThan(MACHINES[id].exact * 0.97);
      }
      expect(size(Float64Array.from(input), 'two')).toBeCloseTo(1, 9);
      const [f, g] = [shape('hill'), shape('step')];
      expect(inner(run(m, f), g)).toBeCloseTo(inner(f, run(m, g, true)), 8);
    }
  });
  it('blurs without changing the average, by the known factors', () => {
    const f = sample((x) => Math.cos(3 * Math.PI * x));
    const out = run(blur(N, 0.05), f);
    expect(out[0] / f[0]).toBeCloseTo(blurFactor(3, 0.05), 3);
    expect(run(blur(N, 0.08), sample(() => 2))[40]).toBeCloseTo(2, 10);
  });
});
describe('kernels taken apart', () => {
  it('has the singular values of the exact operators', () => {
    const s = takeApart(board('string', 48), 48).s;
    [1, 2, 3].forEach((k) => expect(s[k - 1]).toBeCloseTo(8 / (k * Math.PI) ** 2, 2));
    const t = takeApart(board('total', 64), 64).s;
    [0, 1, 2].forEach((k) => expect(t[k]).toBeCloseTo(1 / ((k + 0.5) * Math.PI), 1));
  });
  it('is the best copy of each rank, with the next value as its error', () => {
    for (const id of Object.keys(KERNELS) as KernelId[]) {
      const n = 24;
      const K = board(id, n);
      const parts = takeApart(K, n);
      const direct = svd(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => K[i * n + j] / n)));
      const values = [...direct.S].sort((a, b) => b - a);
      for (let k = 0; k < 6; k++) expect(parts.s[k]).toBeCloseTo(values[k], 6);
      for (const keep of [1, 3]) {
        const R = rebuild(parts, n, keep);
        const E = machine(n, (i, j) => (K[i * n + j] - R[i * n + j]) / n);
        expect(mostStretched(E, Float64Array.from({ length: n }, () => rng.gaussian()), 300).gain).toBeCloseTo(parts.s[keep], 4);
      }
      rebuild(parts, n, n).forEach((v, i) => expect(v).toBeCloseTo(K[i], 4));
    }
  });
});
describe('Fredholm’s equation', () => {
  it('is solved away from resonance', () => {
    const g = shape('mixed');
    const { f } = fredholm(g, 1.6);
    const K = machine(N, (i, j) => (Math.min(GRID[i], GRID[j]) - GRID[i] * GRID[j]) / N);
    const back = mix(1, f, -((1.6 * Math.PI) ** 2), run(K, f));
    expect(size(mix(1, back, -1, g), 'sup')).toBeLessThan(0.01);
  });
  it('needs a source at right angles to the resonant wave', () => {
    expect(fredholm(shape('hill'), 1).solvable).toBe(false);
    expect(fredholm(sample((x) => Math.sin(2 * Math.PI * x)), 1)).toMatchObject({ solvable: true, resonance: 1 });
    expect(fredholm(shape('hill'), 1.2).resonance).toBeNull();
  });
  it('goes to waves and back', () => {
    const f = shape('saw');
    const c = sineParts(f, N);
    c[N - 1] /= 2;
    expect(size(mix(1, fromSines(c), -1, f), 'sup')).toBeLessThan(1e-9);
    expect(size(mix(1, fromCosines(cosineParts(f)), -1, f), 'sup')).toBeLessThan(1e-9);
  });
  it('undoes a blur exactly when nothing is lost, and gently otherwise', () => {
    const f = shape('hill');
    const seen = fromCosines(cosineParts(f).map((c, k) => c * blurFactor(k, 0.01)));
    expect(size(mix(1, unblur(seen, 0.01, 0), -1, f), 'sup')).toBeLessThan(1e-3);
    expect(size(unblur(seen, 0.03, 1e6), 'sup')).toBeLessThan(1e-4);
  });
});
describe('functionals', () => {
  it('are inner products in both spaces', () => {
    const f = shape('hill');
    for (const k of [windowWeight(0.4, 0.1), windowWeight(0.4, 0), weightOf('middle', 0, 0), weightOf('tilt', 0, 0)]) expect(slopeDot(f, slopeRepresenter(k))).toBeCloseTo(inner(f, k), 8);
    expect(inner(windowWeight(0.3, 0), f)).toBeCloseTo(f[Math.floor(0.3 * N)], 10);
  });
  it('has the known kernel for the value at a point: cosh·cosh⁄sinh', () => {
    const g = slopeRepresenter(windowWeight(0.4, 0));
    const c = (Math.floor(0.4 * N) + 0.5) / N;
    GRID.forEach((x, i) => expect(g[i]).toBeCloseTo((Math.cosh(Math.min(x, c)) * Math.cosh(1 - Math.max(x, c))) / Math.sinh(1), 2));
    expect(Math.sqrt(slopeDot(g, g))).toBeCloseTo(Math.sqrt((Math.cosh(c) * Math.cosh(1 - c)) / Math.sinh(1)), 2);
  });
  it('never quite reaches 1 with a continuous function', () => {
    expect(halves(sample((x) => Math.max(-1, Math.min(1, 10 * (0.5 - x)))))).toBeCloseTo(0.9, 3);
  });
  it('fits through points with the least length', () => {
    const points = [[0.2, 0.5], [0.5, -0.3], [0.8, 0.6]] as const;
    for (const kind of Object.keys(KINDS) as KindId[]) {
      const w = kind === 'thread' ? 1 : 0.15;
      const fit = fitThrough(points, kind, w)!;
      for (const [x, y] of points) {
        expect(fit.at(x)).toBeCloseTo(y, 5);
        expect(fit.unknown(x)).toBeLessThan(1e-3);
      }
      const more = fitThrough([...points, [0.35, fit.at(0.35) + 0.4]], kind, w)!;
      expect(more.length).toBeGreaterThan(fit.length);
      // One extra point off by d costs d² ⁄ unknown² more.
      expect(more.length ** 2 - fit.length ** 2).toBeCloseTo((0.4 / fit.unknown(0.35)) ** 2, 2);
    }
    const thread = fitThrough([[0.25, 1], [0.75, 0]], 'thread', 1)!;
    expect(thread.at(0.5)).toBeCloseTo(0.5, 6);
    expect(thread.length ** 2).toBeCloseTo(4 + 2, 5);
    expect(fitThrough([], 'smooth', 0.1)!.unknown(0.3)).toBe(1);
  });
});
describe('matrices that are not normal', () => {
  const random = (n: number) => cmatrix(n, () => rng.gaussian(), () => rng.gaussian());
  const near = (a: [number, number][], b: [number, number][], tol: number) => {
    expect(a.length).toBe(b.length);
    const left = [...b];
    for (const p of a) {
      const d = left.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]));
      const k = d.indexOf(Math.min(...d));
      expect(d[k]).toBeLessThan(tol);
      left.splice(k, 1);
    }
  };
  it('agree with another eigenvalue routine', () => {
    const n = 24;
    const rows = Array.from({ length: n }, () => Float64Array.from({ length: n }, () => rng.gaussian()));
    const other = realMatrixEigenvalues(rows as never) as unknown as { re: number; im: number }[];
    const pairs = [...other].map((e) => (Array.isArray(e) ? [e[0], e[1]] : [e.re, e.im]) as [number, number]);
    near(eigenvaluesOf(cmatrix(n, (i, j) => rows[i][j])), pairs, 1e-8);
  });
  it('find eigenvalues that are known', () => {
    near(eigenvaluesOf(cmatrix(5, (i, j) => (j === i ? i : j > i ? 3 : 0))), [0, 1, 2, 3, 4].map((k) => [k, 0]), 1e-9);
    const ring = Array.from({ length: 8 }, (_, k): [number, number] => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]);
    near(eigenvaluesOf(cmatrix(8, (i, j) => ((j + 1) % 8 === i ? 1 : 0))), ring, 1e-9);
    const A = random(20);
    const e = eigenvaluesOf(A);
    let [x, y] = [0, 0];
    for (let i = 0; i < 20; i++) {
      x += A.re[i * 21];
      y += A.im[i * 21];
    }
    expect(e.reduce((s, v) => s + v[0], 0)).toBeCloseTo(x, 8);
    expect(e.reduce((s, v) => s + v[1], 0)).toBeCloseTo(y, 8);
  });
  it('measures the resolvent as a full decomposition does', () => {
    const n = 10;
    const A = random(n);
    const probe = resolventProbe(toHessenberg(A));
    for (const [x, y] of [[0, 0], [2, 1], [-3, 0.5], [9, 9]]) {
      // The real form [[Re, −Im], [Im, Re]] has the same singular values, each twice.
      const real = Array.from({ length: 2 * n }, (_, i) => Array.from({ length: 2 * n }, (_, j) => {
        const [p, q] = [i % n, j % n];
        const [re, im] = [(p === q ? x : 0) - A.re[p * n + q], (p === q ? y : 0) - A.im[p * n + q]];
        return i < n === j < n ? re : i < n ? -im : im;
      }));
      expect(probe(x, y, 60)).toBeCloseTo(Math.min(...svd(real).S), 5);
    }
  });
  it('finds the shift’s resolvent growing without a nearby eigenvalue', () => {
    const shift = truncation({ c: [0, 0, 1] }, 30);
    for (const [x, y] of eigenvaluesOf(shift)) expect(Math.hypot(x, y)).toBeLessThan(1e-9);
    const probe = resolventProbe(shift);
    expect(probe(0.5, 0, 6)).toBeLessThan(1e-8);
    expect(probe(2, 0, 6)).toBeGreaterThan(1);
  });
  it('sees plain cones over a normal matrix, wherever it looked before', () => {
    const n = 32;
    const probe = resolventProbe(cmatrix(n, (i, j) => ((j + 1) % n === i ? 1 : 0)));
    for (let k = 0; k < 400; k++) {
      const [x, y] = [-2 + (4 * (k % 20)) / 19, -2 + (4 * Math.floor(k / 20)) / 19];
      const near = Math.min(...Array.from({ length: n }, (_, m) => Math.hypot(x - Math.cos((2 * Math.PI * m) / n), y - Math.sin((2 * Math.PI * m) / n))));
      expect(Math.abs(Math.log10(probe(x, y, 14) / near))).toBeLessThan(0.05);
    }
  });
  it('reads the eigenvalues of a triangular corner off its diagonal, where rounding would scatter them', () => {
    expect(cornerEigenvalues({ c: [0, 0, 0, 0.8, 0.8] }, 48)).toEqual(Array.from({ length: 48 }, () => [0, 0]));
    expect(cornerEigenvalues({ c: [0.3, 2, 0] }, 3)).toEqual([[2, 0], [2, 0], [2, 0]]);
    // Unequal neighbours: 2√(ab)·cos(kπ⁄(n+1)).
    const own = cornerEigenvalues({ c: [0.5, 0, 1.5] }, 12).map(([x]) => x).sort((a, b) => b - a);
    own.forEach((x, k) => expect(x).toBeCloseTo(2 * Math.sqrt(0.75) * Math.cos(((k + 1) * Math.PI) / 13), 8));
  });
  it('winds the right number of times', () => {
    const s = { c: [0, 0, 0, 1, 1] };
    expect(windingAbout({ c: [0, 0, 1] }, 0.2, 0.1)).toBe(1);
    expect(windingAbout({ c: [0, 0, 1] }, 1.4, 0)).toBe(0);
    expect(windingAbout({ c: [0, 0, 0, 0, 1] }, 0, 0)).toBe(2);
    expect(symbolAt(s, 0)[0]).toBeCloseTo(2, 12);
  });
  it('exponentiates a 2 × 2 matrix', () => {
    const A = [-0.4, 3, -0.2, -0.7] as const;
    // A long product of short steps.
    let P = [1, 0, 0, 1];
    const n = 200000;
    for (let i = 0; i < n; i++) {
      const h = 1.5 / n;
      P = [P[0] + h * (A[0] * P[0] + A[1] * P[2]), P[1] + h * (A[0] * P[1] + A[1] * P[3]), P[2] + h * (A[2] * P[0] + A[3] * P[2]), P[3] + h * (A[2] * P[1] + A[3] * P[3])];
    }
    flow2(A, 1.5).forEach((v, i) => expect(v).toBeCloseTo(P[i], 4));
    flow2([-1, 5, 0, -1], 2).forEach((v, i) => expect(v).toBeCloseTo([Math.exp(-2), 10 * Math.exp(-2), 0, Math.exp(-2)][i], 10));
    expect(norm2by2([3, 0, 0, -4])).toBe(4);
  });
});
