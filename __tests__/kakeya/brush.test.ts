import { describe, expect, it } from 'vitest';
import { VoxelMaskJob, brushVolumes, bushLowerBound, capsuleVolume } from '@/lib/kakeya/brush';
import { bush, hairbrush, voxelize } from '@/lib/kakeya/tubes3d';

describe('hairbrush volumes', () => {
  it('measures one plane against the voxel count of the same tubes', () => {
    const tubes = hairbrush(1, 6, 2);
    const v = brushVolumes(tubes, 1, 6, 0.03, 64, 0.75);
    const direct = voxelize(tubes.slice(1), 0.03, 64, 0.75);
    expect(v.perPlane.length).toBe(1);
    expect(v.perPlane[0]).toBeCloseTo(direct.volume, 10);
    expect(v.union).toBeCloseTo(direct.volume, 10);
    expect(v.shared).toBe(0);
  });

  it('finds little volume shared between planes, mostly near the stem', () => {
    const v = brushVolumes(hairbrush(8, 8, 1), 8, 8, 0.025, 72);
    expect(v.sumPlanes).toBeGreaterThan(v.union);
    expect(v.shared / v.sumPlanes).toBeLessThan(0.15);
    expect(v.sharedNearStem / Math.max(1e-12, v.shared)).toBeGreaterThan(0.5);
    expect(v.stem).toBeGreaterThan(0);
  });

  it('ignores planes beyond the count and handles an empty brush', () => {
    const v = brushVolumes(hairbrush(3, 4, 1), 0, 4, 0.03, 32);
    expect(v.union).toBe(0);
    expect(v.perPlane).toEqual([]);
    const e = brushVolumes([], 2, 4, 0.03, 32);
    expect(e.union).toBe(0);
  });
});

describe('bushes', () => {
  it('barely compress: volume close to N|T| until the tubes crowd the centre', () => {
    const r = 0.025;
    const few = voxelize(bush(20), r, 72, 0.6);
    expect(few.volume / few.sumVolumes).toBeGreaterThan(0.85);
    const many = voxelize(bush(300), r, 72, 0.6);
    expect(many.volume / many.sumVolumes).toBeLessThan(few.volume / few.sumVolumes);
    expect(many.maxMultiplicity).toBe(300);
  });

  it('computes the capsule volume and the √N bound', () => {
    expect(capsuleVolume(0)).toBe(0);
    expect(capsuleVolume(0.1)).toBeCloseTo(Math.PI * 0.01 + (4 / 3) * Math.PI * 0.001, 14);
    expect(bushLowerBound(100, 0.01)).toBeCloseTo(0.1, 14);
    expect(bushLowerBound(0, 0.01)).toBe(0);
  });
});

describe('the chunked voxel job', () => {
  it('matches voxelize for a bush, in small steps', () => {
    const tubes = bush(60);
    const job = new VoxelMaskJob(tubes, () => 1, 0.03, 48, 0.6);
    let guard = 0;
    while (job.step(0) && guard++ < 1e5);
    expect(job.done).toBe(true);
    expect(job.progress).toBe(1);
    const v = voxelize(tubes, 0.03, 48, 0.6);
    expect(job.unionVolume()).toBeCloseTo(v.volume, 12);
    expect(job.sumVolumes()).toBeCloseTo(v.sumVolumes, 12);
  });
});
