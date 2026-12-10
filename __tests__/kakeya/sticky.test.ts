import { describe, expect, it } from 'vitest';
import { type Tube3, direction, norm, scattered, segmentAt, twoScale, voxelize } from '@/lib/kakeya/tubes3d';
import {
  WolffSearch,
  boxVolume,
  candidateFrames,
  fatTubes,
  groupOf,
  localShape,
  multiscaleCount,
  planeFit,
  planyBush,
  rescaleGroup,
  scaleSample,
  slabPacked,
  spreadBush,
  symmetricEigen,
  tubesInBox,
  tubesNear,
} from '@/lib/kakeya/sticky';

describe('symmetric eigenproblems', () => {
  it('diagonalises a known matrix', () => {
    const { values, vectors } = symmetricEigen([
      [2, 1, 0],
      [1, 2, 0],
      [0, 0, 5],
    ]);
    expect(values[0]).toBeCloseTo(1, 10);
    expect(values[1]).toBeCloseTo(3, 10);
    expect(values[2]).toBeCloseTo(5, 10);
    expect(Math.abs(vectors[0][0] + vectors[0][1])).toBeLessThan(1e-9);
    for (const v of vectors) expect(norm(v)).toBeCloseTo(1, 12);
  });
});

describe('stickiness across scales', () => {
  it('groups and fat tubes', () => {
    expect(groupOf(0, 5)).toBe(0);
    expect(groupOf(9, 5)).toBe(1);
    const T = twoScale(6, 5, 0.15, true, 2);
    const fat = fatTubes(T, 5);
    expect(fat.length).toBe(6);
    for (const f of fat) expect(norm([f.b[0] - f.a[0], f.b[1] - f.a[1], f.b[2] - f.a[2]])).toBeCloseTo(1, 10);
  });

  it('a sticky family looks like far fewer tubes at the coarse scale than a non-sticky one', () => {
    const sticky = twoScale(10, 10, 0.2, true, 3);
    const loose = twoScale(10, 10, 0.2, false, 3);
    const fineS = scaleSample(sticky, 0.015, 48);
    const fineL = scaleSample(loose, 0.015, 48);
    // At the fine scale both are about a hundred thin tubes.
    expect(fineS.volume / fineL.volume).toBeGreaterThan(0.7);
    const coarseS = scaleSample(sticky, 0.1, 48);
    const coarseL = scaleSample(loose, 0.1, 48);
    expect(coarseS.volume).toBeLessThan(0.7 * coarseL.volume);
    expect(coarseS.multiplicity).toBeGreaterThan(coarseL.multiplicity);
  });

  it('sticky and non-sticky families share every direction and differ only in position', () => {
    const sticky = twoScale(8, 6, 0.2, true, 5);
    const loose = twoScale(8, 6, 0.2, false, 5);
    expect(loose.length).toBe(sticky.length);
    sticky.forEach((t, i) => {
      const d1 = direction(t);
      const d2 = direction(loose[i]);
      for (let k = 0; k < 3; k++) expect(d2[k]).toBeCloseTo(d1[k], 12);
    });
  });

  it('agrees with voxelize', () => {
    const T = scattered(20, 0.3, 1);
    const a = scaleSample(T, 0.04, 40);
    const b = voxelize(T, 0.04, 40);
    expect(a.volume).toBeCloseTo(b.volume, 12);
    expect(a.sum).toBeCloseTo(b.sumVolumes, 12);
  });

  it('handles an empty family and a zero radius', () => {
    const e = scaleSample([], 0.05, 16);
    expect(e.volume).toBe(0);
    expect(e.multiplicity).toBe(0);
    expect(scaleSample(scattered(5, 0.2), 0, 16).distinct).toBe(0);
  });

  it('rescales one fat tube to the unit tube along z', () => {
    const T = twoScale(4, 6, 0.2, true, 1);
    const R = rescaleGroup(T, 1, 6, 0.2);
    expect(R.length).toBe(6);
    for (const t of R) {
      expect(Math.abs(t.b[2] - t.a[2])).toBeGreaterThan(0.8);
      // Across the fat tube, offsets of up to about ρ become offsets of order 1.
      expect(Math.hypot(t.a[0], t.a[1])).toBeLessThan(2);
    }
    expect(rescaleGroup(T, 9, 6, 0.2)).toEqual([]);
    expect(rescaleGroup(T, 0, 6, 0)).toEqual([]);
  });

  it('the multiscale inequality μ_T ≤ μ_coarse · μ_fine holds, and μ_coarse ≤ μ_Tρ', () => {
    for (const sticky of [true, false]) {
      const T = twoScale(8, 10, 0.25, sticky, 4);
      const m = multiscaleCount(T, 10, 0.04, 0.25, 40);
      expect(m.covered).toBeGreaterThan(0);
      expect(m.muT).toBeLessThanOrEqual(m.muCoarse * m.muFine + 1e-12);
      expect(m.muCoarse).toBeLessThanOrEqual(m.muRho + 1e-12);
      expect(m.muT).toBeGreaterThanOrEqual(1);
    }
    expect(multiscaleCount([], 5, 0.04, 0.2, 16).muT).toBe(0);
  });
});

describe('planiness and grains', () => {
  it('a coplanar bush has a zero eigenvalue, a spread bush has three near 1/3', () => {
    const flat = planeFit(planyBush(30, 0, 1).map(direction));
    expect(flat.eigenvalues[0]).toBeLessThan(1e-12);
    expect(Math.abs(flat.normal[2])).toBeCloseTo(1, 9);
    expect(flat.maxAngle).toBeLessThan(1e-6);
    const spread = planeFit(spreadBush(200).map(direction));
    for (const e of spread.eigenvalues) expect(Math.abs(e - 1 / 3)).toBeLessThan(0.03);
    const tilted = planeFit(planyBush(60, 0.2, 2).map(direction));
    // The best plane fits at least as well as the horizontal one, where every angle is ≤ 0.2.
    expect(tilted.rmsAngle).toBeLessThanOrEqual(0.2);
    expect(tilted.eigenvalues.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 9);
  });

  it('finds the tubes near a point', () => {
    const T = [segmentAt([0, 0, 0], [1, 0, 0]), segmentAt([0, 0, 0.5], [1, 0, 0])];
    expect(tubesNear(T, [0, 0, 0], 0.1)).toEqual([0]);
  });

  it('a plany bush fills a thin slab near its centre; a spread bush fills a round blob', () => {
    const slab = localShape(planyBush(40, 0, 1), 0.015, [0, 0, 0], 0.17, 32);
    expect(slab.widths[0]).toBeLessThan(0.05);
    expect(slab.widths[2]).toBeGreaterThan(0.25);
    expect(Math.abs(slab.axes[0][2])).toBeGreaterThan(0.99);
    const blob = localShape(spreadBush(40), 0.015, [0, 0, 0], 0.17, 32);
    expect(blob.widths[0] / blob.widths[2]).toBeGreaterThan(0.8);
    const none = localShape([], 0.015, [0, 0, 0], 0.17, 16);
    expect(none.points).toEqual([]);
    expect(none.fill).toBe(0);
  });
});

describe('the Convex Wolff Axioms', () => {
  it('box containment is exact for axis-aligned cases', () => {
    const T: Tube3[] = [segmentAt([0, 0, 0], [1, 0, 0]), segmentAt([0, 0.3, 0], [1, 0, 0])];
    const frame = { e1: [1, 0, 0] as const, e2: [0, 1, 0] as const, e3: [0, 0, 1] as const };
    expect(tubesInBox(T, 0.05, { centre: [0, 0, 0], frame, sides: [1.1, 0.1, 0.1] })).toEqual([0]);
    expect(tubesInBox(T, 0.05, { centre: [0, 0.15, 0], frame, sides: [1.1, 0.4, 0.1] })).toEqual([0, 1]);
    expect(tubesInBox(T, 0.05, { centre: [0, 0, 0], frame, sides: [1.05, 0.1, 0.1] })).toEqual([]);
    expect(boxVolume([1, 2, 3])).toBe(6);
  });

  it('a slab-packed family violates the axioms; a direction-separated family does not', () => {
    const delta = 0.1;
    const slab = new WolffSearch(slabPacked(100, 2), delta, [1.5, 1.5, delta]).run();
    expect(slab.best.contained.length).toBeGreaterThan(80);
    expect(slab.best.ratio).toBeGreaterThan(3);
    const spread = new WolffSearch(scattered(100, 0.35, 2), delta, [1.5, 1.5, delta]).run();
    expect(spread.best.ratio).toBeLessThan(1);
    // Whatever box was found really contains the tubes reported.
    const box = slab.best.box!;
    expect(tubesInBox(slabPacked(100, 2), delta / 2, box).length).toBe(slab.best.contained.length);
  });

  it('builds frames for degenerate families', () => {
    const parallel = [segmentAt([0, 0, 0], [0, 0, 1]), segmentAt([0.2, 0, 0], [0, 0, 1])];
    const frames = candidateFrames(parallel, 10);
    expect(frames.length).toBeGreaterThan(0);
    expect(candidateFrames([], 10)).toEqual([]);
    expect(new WolffSearch([], 0.1, [1.1, 0.2, 0.1]).run().best.contained).toEqual([]);
  });
});
