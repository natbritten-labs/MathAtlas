import { describe, expect, it, vi } from 'vitest';
import { genusMesh, sphereMesh, standardLoopPoints, torusLoopPoints, torusMesh, type Mesh } from '@/lib/hodge/mesh';
import { d0, harmonicBasis, hodgeDecomposition, hodgeStars, largestLaplacianEigenvalue, loopThroughPoints, seededRandom } from '@/lib/hodge/dec';
import {
  bumpPotential,
  circleEnergy,
  circleEnergySplit,
  circleIntegral,
  circleShape,
  combine,
  countZeros,
  distance,
  dualHarmonicBasis,
  energy,
  harmonicResiduals,
  lowestEigenvalues,
  periodMatrix,
  periodicIntegral,
  runHeatFlow,
  spectrumIteration,
  swirlForm,
  symmetricEigen,
  type Bump,
} from '@/lib/hodge/harmonic';

vi.setConfig({ testTimeout: 30_000 });

const torus = torusMesh(32, 16);
const torusStars = hodgeStars(torus);
const torusLoops = torusLoopPoints(1.6, 0.6, 64).map((p) => loopThroughPoints(torus, p));
const torusBasis = harmonicBasis(torus, torusStars);

const g2 = genusMesh(2, 10);
const g2Stars = hodgeStars(g2);
const g2Loops = standardLoopPoints(2, 64).map((p) => loopThroughPoints(g2, p));
const g2Basis = harmonicBasis(g2, g2Stars);

function randomBumps(mesh: Mesh, seed: number, count = 5): Bump[] {
  const r = seededRandom(seed);
  return Array.from({ length: count }, () => ({ vertex: Math.floor(r() * mesh.vertexCount), height: 4 * r() - 2, width: 0.3 + 0.4 * r() }));
}

const maxIdentityError = (P: number[][]) => P.reduce((m, row, i) => row.reduce((mm, x, j) => Math.max(mm, Math.abs(x - (i === j ? 1 : 0))), m), 0);

describe('painted flows', () => {
  it('builds a gradient from bumps, and a swirl that is co-closed and orthogonal to closed flows', () => {
    const bumps = randomBumps(torus, 4);
    const alpha = bumpPotential(torus, bumps);
    expect(alpha.every(Number.isFinite)).toBe(true);
    const grad = d0(torus, alpha);
    const swirl = swirlForm(torus, torusStars, bumps);
    expect(energy(torusStars, swirl)).toBeGreaterThan(0);
    // The decomposition of the swirl is all coexact; of the gradient, all exact.
    const ds = hodgeDecomposition(torus, torusStars, swirl);
    expect(distance(torusStars, ds.coexact, swirl) / Math.sqrt(energy(torusStars, swirl))).toBeLessThan(1e-8);
    const dg = hodgeDecomposition(torus, torusStars, grad);
    expect(distance(torusStars, dg.exact, grad) / Math.sqrt(energy(torusStars, grad))).toBeLessThan(1e-8);
    // Bad bumps are ignored rather than producing NaN.
    const bad = bumpPotential(torus, [{ vertex: -1, height: 1, width: 1 }, { vertex: 3, height: 1, width: 0 }, { vertex: 99999, height: 1, width: 1 }]);
    expect(bad.every((x) => x === 0)).toBe(true);
  });

  it('measures harmonic forms as closed and co-closed, and a gradient as not', () => {
    for (const h of torusBasis) {
      const res = harmonicResiduals(torus, torusStars, h);
      expect(res.curl).toBeLessThan(1e-8);
      expect(res.divergence).toBeLessThan(1e-8);
    }
    const grad = d0(torus, bumpPotential(torus, randomBumps(torus, 9)));
    const res = harmonicResiduals(torus, torusStars, grad);
    expect(res.curl).toBeLessThan(1e-10);
    expect(res.divergence).toBeGreaterThan(1e-2);
    expect(harmonicResiduals(torus, torusStars, new Float64Array(torus.edgeCount))).toEqual({ curl: 0, divergence: 0 });
  });
});

describe('Pythagoras for flows', () => {
  it('has ‖h + dα‖² = ‖h‖² + ‖dα‖² for random α, on the torus and on genus 2', () => {
    for (const [mesh, stars, basis] of [
      [torus, torusStars, torusBasis],
      [g2, g2Stars, g2Basis],
    ] as const) {
      const r = seededRandom(11);
      for (let trial = 0; trial < 5; trial++) {
        const h = combine(basis.map(() => 2 * r() - 1), basis, mesh.edgeCount);
        const grad = d0(mesh, bumpPotential(mesh, randomBumps(mesh, 100 + trial)));
        const sum = combine([1, 1], [h, grad], mesh.edgeCount);
        const lhs = energy(stars, sum);
        const rhs = energy(stars, h) + energy(stars, grad);
        expect(Math.abs(lhs - rhs) / rhs).toBeLessThan(1e-9);
        // So the harmonic form has the least energy in its class.
        expect(lhs).toBeGreaterThanOrEqual(energy(stars, h));
      }
    }
  });
});

describe('heat flow', () => {
  const h = combine([1, -0.6], torusBasis, torus.edgeCount);
  const bumps = randomBumps(torus, 21, 6);
  const grad = d0(torus, bumpPotential(torus, bumps));
  const w0 = combine([1, 1], [h, grad], torus.edgeCount);
  const harmonic = hodgeDecomposition(torus, torusStars, w0).harmonic;

  it('settles from h + dα on h, with energy falling monotonically and the periods unchanged', () => {
    expect(distance(torusStars, harmonic, h)).toBeLessThan(1e-8);
    const run = runHeatFlow(torus, torusStars, w0, { steps: 120, dt: 0.3, method: 'implicit', harmonic, loops: torusLoops });
    const { records } = run;
    const last = records[records.length - 1];
    expect(last.distance / Math.sqrt(energy(torusStars, h))).toBeLessThan(1e-3);
    for (let i = 1; i < records.length; i++) expect(records[i].energy).toBeLessThanOrEqual(records[i - 1].energy * (1 + 1e-12));
    // The energy never falls below the floor ‖h‖².
    expect(last.energy).toBeGreaterThanOrEqual(energy(torusStars, harmonic) * (1 - 1e-9));
    for (const rec of records) rec.periods.forEach((p, j) => expect(Math.abs(p - records[0].periods[j])).toBeLessThan(1e-8));
    // The distance is ‖ω − h‖, and ‖ω‖² = ‖h‖² + ‖ω − h‖² throughout (Pythagoras again).
    for (const rec of records) expect(Math.abs(rec.energy - energy(torusStars, harmonic) - rec.distance ** 2)).toBeLessThan(1e-7 * records[0].energy);
  });

  it('gives the same flow by explicit and implicit steps', () => {
    const lmax = largestLaplacianEigenvalue(torus, torusStars);
    const T = 0.4;
    const explicitSteps = Math.ceil(T / (1 / lmax));
    const ex = runHeatFlow(torus, torusStars, w0, { steps: explicitSteps, dt: T / explicitSteps, method: 'explicit', harmonic, loops: torusLoops });
    const im = runHeatFlow(torus, torusStars, w0, { steps: 400, dt: T / 400, method: 'implicit', harmonic, loops: torusLoops });
    const moved = distance(torusStars, ex.form, w0);
    expect(moved).toBeGreaterThan(1);
    expect(distance(torusStars, ex.form, im.form) / moved).toBeLessThan(0.01);
    ex.records[ex.records.length - 1].periods.forEach((p, j) => expect(Math.abs(p - ex.records[0].periods[j])).toBeLessThan(1e-8));
  });

  it('also settles on h when the start has swirl', () => {
    const swirl = swirlForm(torus, torusStars, bumps);
    const start = combine([1, 1, 0.5], [h, grad, swirl], torus.edgeCount);
    const harm = hodgeDecomposition(torus, torusStars, start).harmonic;
    expect(distance(torusStars, harm, h)).toBeLessThan(1e-7);
    const run = runHeatFlow(torus, torusStars, start, { steps: 120, dt: 0.3, method: 'implicit', harmonic: harm, loops: torusLoops });
    expect(run.records[run.records.length - 1].distance / Math.sqrt(energy(torusStars, h))).toBeLessThan(1e-3);
  });
});

describe('the dual basis', () => {
  it('has the identity period matrix on the torus and on genus 2', () => {
    for (const [basis, loops] of [
      [torusBasis, torusLoops],
      [g2Basis, g2Loops],
    ] as const) {
      const dual = dualHarmonicBasis(basis, loops);
      expect(dual).not.toBeNull();
      expect(dual!.length).toBe(basis.length);
      expect(maxIdentityError(periodMatrix(dual!, loops))).toBeLessThan(1e-8);
    }
  });

  it('returns an empty basis for the sphere and null when the counts differ', () => {
    expect(dualHarmonicBasis([], [])).toEqual([]);
    expect(dualHarmonicBasis(torusBasis, torusLoops.slice(0, 1))).toBeNull();
    // Two copies of the same loop do not span: the period matrix is singular.
    expect(dualHarmonicBasis(torusBasis, [torusLoops[0], torusLoops[0]])).toBeNull();
  });
});

describe('the spectrum of the Laplacian on 1-forms', () => {
  it('diagonalises small symmetric matrices', () => {
    const r = seededRandom(2);
    const n = 6;
    const B = Array.from({ length: n }, () => Array.from({ length: n }, () => r() - 0.5));
    const A = B.map((row, i) => row.map((_, j) => B[i][j] + B[j][i]));
    const { values, vectors } = symmetricEigen(A);
    for (let c = 0; c < n; c++)
      for (let i = 0; i < n; i++) {
        const Av = A[i].reduce((s, a, k) => s + a * vectors[k][c], 0);
        expect(Math.abs(Av - values[c] * vectors[i][c])).toBeLessThan(1e-10);
      }
    for (let c = 1; c < n; c++) expect(values[c]).toBeGreaterThanOrEqual(values[c - 1]);
  });

  it('finds 0 zeros on the sphere, 2 on the torus and 4 on genus 2, then a clear gap', () => {
    const sphere = sphereMesh(2);
    for (const [mesh, g] of [
      [sphere, 0],
      [torus, 1],
      [g2, 2],
    ] as const) {
      const stars = hodgeStars(mesh);
      const { values } = lowestEigenvalues(mesh, stars, 2 * g + 6);
      expect(values.length).toBe(2 * g + 6);
      expect(countZeros(values)).toBe(2 * g);
      const zeros = values.slice(0, 2 * g);
      const largestZero = Math.max(0, ...zeros.map(Math.abs));
      expect(largestZero).toBeLessThan(1e-8);
      expect(values[2 * g]).toBeGreaterThan(100 * largestZero);
      expect(values[2 * g]).toBeGreaterThan(0.1);
    }
  });

  it('gives the round sphere its first eigenvalue 2 (six times), as the smooth theory says', () => {
    const sphere = sphereMesh(3);
    const { values } = lowestEigenvalues(sphere, hodgeStars(sphere), 6);
    for (const v of values) expect(Math.abs(v - 2)).toBeLessThan(0.05);
  });

  it('reports progress one solve at a time and handles an empty request', () => {
    const it0 = spectrumIteration(torus, torusStars, 4);
    expect(it0.state.values).toEqual([]);
    for (let i = 0; i < it0.blockSize; i++) it0.step();
    expect(it0.state.rounds).toBe(1);
    expect(it0.state.values.length).toBe(4);
    const empty = spectrumIteration(torus, torusStars, 0);
    expect(empty.state.done).toBe(true);
    expect(countZeros([])).toBe(0);
    expect(countZeros([0, 0])).toBe(2);
  });
});

describe('the circle', () => {
  it('integrates ω = (c + A f′) dθ to 2πc whatever f is', () => {
    for (const kind of ['one-bump', 'two-bumps', 'wiggle'] as const) {
      const shape = circleShape(kind, 5);
      for (const [c, A] of [
        [1, 0],
        [1, 3],
        [-0.4, 1.7],
        [0, 2],
      ]) {
        expect(Math.abs(circleIntegral(c, A, shape) - 2 * Math.PI * c)).toBeLessThan(1e-10);
      }
    }
  });

  it('has energy 2πc² + A²∫f′², with its minimum 2πc² exactly at A = 0', () => {
    for (const kind of ['one-bump', 'two-bumps', 'wiggle'] as const) {
      const shape = circleShape(kind, 5);
      for (const [c, A] of [
        [1, 0],
        [1, 0.8],
        [-0.4, 1.7],
      ]) {
        const direct = circleEnergy(c, A, shape);
        const split = circleEnergySplit(c, A, shape);
        expect(Math.abs(direct - split.total) / Math.max(1, direct)).toBeLessThan(1e-10);
      }
      expect(circleEnergy(1.3, 0, shape)).toBeCloseTo(2 * Math.PI * 1.3 ** 2, 12);
      // A parabola in A with vertex at 0.
      const at = (A: number) => circleEnergy(1, A, shape);
      expect(at(0.5)).toBeGreaterThan(at(0));
      expect(at(-0.5)).toBeGreaterThan(at(0));
      expect(Math.abs(at(0.5) - at(-0.5))).toBeLessThan(1e-10);
    }
  });

  it('scales each shape to height 1 and differentiates it correctly', () => {
    for (const kind of ['one-bump', 'two-bumps', 'wiggle'] as const) {
      const { f, df } = circleShape(kind, 2);
      let peak = 0;
      for (let i = 0; i < 4096; i++) peak = Math.max(peak, Math.abs(f((2 * Math.PI * i) / 4096)));
      expect(peak).toBeCloseTo(1, 4);
      for (const t of [0.1, 1.3, 2.9, 5.5]) expect((f(t + 1e-6) - f(t - 1e-6)) / 2e-6).toBeCloseTo(df(t), 5);
    }
    // Known value: ∫ cos² = π.
    expect(periodicIntegral((t) => Math.cos(t) ** 2, 64)).toBeCloseTo(Math.PI, 12);
    expect(periodicIntegral(() => 1, 0)).toBe(0);
  });
});
