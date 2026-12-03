import { describe, it, expect } from 'vitest';
import {
  applyMobius,
  crossesBranchCut,
  forwardMap,
  inverseMap,
  localAction,
  mobiusFromPoints,
  principalSqrt,
  type ConformalMapId,
} from '@/lib/complex/conformal';

const c = (re: number, im: number) => ({ re, im });
const near = (a: { re: number; im: number } | null, b: { re: number; im: number }, digits = 9) => {
  expect(a).not.toBeNull();
  expect(a!.re).toBeCloseTo(b.re, digits);
  expect(a!.im).toBeCloseTo(b.im, digits);
};

describe('mobiusFromPoints', () => {
  it('sends each zₖ to wₖ', () => {
    const z: [ReturnType<typeof c>, ReturnType<typeof c>, ReturnType<typeof c>] = [c(-1, 0), c(0, 0), c(1, 0)];
    const w: typeof z = [c(0, 1), c(-1, 0), c(0, -1)];
    const m = mobiusFromPoints(z, w);
    z.forEach((zk, k) => near(applyMobius(m, zk), w[k]));
  });

  it('reproduces the Cayley map (z − i)/(z + i), which sends the real line to the unit circle', () => {
    const m = mobiusFromPoints([c(-1, 0), c(0, 0), c(1, 0)], [c(0, 1), c(-1, 0), c(0, -1)]);
    for (const x of [-3, -0.4, 0.7, 5]) {
      expect(Math.hypot(applyMobius(m, c(x, 0)).re, applyMobius(m, c(x, 0)).im)).toBeCloseTo(1, 9);
    }
    // i is sent to 0
    near(applyMobius(m, c(0, 1)), c(0, 0));
  });
});

describe('inverse branches', () => {
  const ids: ConformalMapId[] = ['square', 'sqrt', 'exp', 'log', 'inverse', 'joukowsky'];
  it('forward(inverse(w)) = w wherever the inverse exists', () => {
    const samples = [c(0.3, 0.8), c(-1.2, 0.4), c(-0.7, -1.1), c(2, -0.3), c(0.1, 2.5)];
    for (const id of ids) {
      for (const w of samples) {
        const z = inverseMap(id, w);
        if (z) near(forwardMap(id, z), w, 9);
      }
    }
  });

  it('uses the principal square root', () => {
    near(principalSqrt(c(-4, 0)), c(0, 2));
    near(principalSqrt(c(-4, -1e-12)), c(0, -2), 6);
    near(inverseMap('square', c(-1, 0)), c(0, 1));
  });

  it('√z has image Re w > 0 only; log z has image −π < Im w ≤ π only', () => {
    expect(inverseMap('sqrt', c(-0.5, 1))).toBeNull();
    expect(inverseMap('log', c(0, 3.5))).toBeNull();
    near(inverseMap('log', c(0, Math.PI)), c(-1, 0));
  });

  it('Joukowsky inverse picks the preimage outside the unit circle', () => {
    for (const w of [c(0.5, 0.5), c(3, 0), c(-1, -2), c(0, 0.1)]) {
      const z = inverseMap('joukowsky', w)!;
      expect(Math.hypot(z.re, z.im)).toBeGreaterThanOrEqual(1 - 1e-12);
    }
  });
});

describe('crossesBranchCut', () => {
  it('detects segments crossing the negative real axis for √z and log z only', () => {
    expect(crossesBranchCut('sqrt', c(-1, 0.1), c(-1, -0.1))).toBe(true);
    expect(crossesBranchCut('log', c(1, 0.1), c(1, -0.1))).toBe(false);
    expect(crossesBranchCut('square', c(-1, 0.1), c(-1, -0.1))).toBe(false);
  });
});

describe('localAction', () => {
  it('keeps a right angle a right angle where f′ ≠ 0', () => {
    for (const id of ['square', 'sqrt', 'exp', 'log', 'inverse', 'joukowsky'] as ConformalMapId[]) {
      expect(localAction(id, c(0.7, 0.9)).angleDeg).toBeCloseTo(90, 3);
    }
  });

  it('measures stretch |f′| and rotation arg f′', () => {
    const a = localAction('square', c(1, 1)); // f′ = 2 + 2i
    expect(a.scale).toBeCloseTo(2 * Math.SQRT2, 5);
    expect(a.rotationDeg).toBeCloseTo(45, 4);
  });

  it('doubles the angle at a critical point of z²', () => {
    expect(Math.abs(localAction('square', c(0, 0)).angleDeg)).toBeCloseTo(180, 6);
  });
});
