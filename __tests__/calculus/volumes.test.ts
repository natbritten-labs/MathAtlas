import { describe, expect, it } from 'vitest';
import {
  crossSectionSum,
  crossSectionVolume,
  cylinderMinusConeSliceArea,
  hemisphereSliceArea,
  horizontalWasherSum,
  regionCutAtHeight,
  sectionArea,
  shellSum,
  shellVolume,
  washerRadii,
  washerSum,
  washerVolume,
  type PlaneRegion,
} from '@/lib/calculus/volumes';

const zero = () => 0;
const underSqrt: PlaneRegion = { top: Math.sqrt, bottom: zero, a: 0, b: 4 };
const lens: PlaneRegion = { top: (x) => x, bottom: (x) => x * x, a: 0, b: 1 };
const sine: PlaneRegion = { top: Math.sin, bottom: zero, a: 0, b: Math.PI };

describe('disks and washers', () => {
  it('reproduces the textbook volumes about the x-axis', () => {
    expect(washerVolume(underSqrt, 0)).toBeCloseTo(8 * Math.PI, 8);
    expect(washerVolume(lens, 0)).toBeCloseTo((2 * Math.PI) / 15, 9);
    expect(washerVolume(sine, 0)).toBeCloseTo(Math.PI ** 2 / 2, 8);
  });

  it('handles an axis below the region and an axis that cuts through it', () => {
    // between x and x² about y = −1: π∫((x + 1)² − (x² + 1)²) dx = 7π/15
    expect(washerVolume(lens, -1)).toBeCloseTo((7 * Math.PI) / 15, 9);
    // a region straddling the axis gives full disks of the farther radius
    expect(washerRadii(underSqrt, 4, 1)).toEqual([1, 0]);
    expect(washerRadii(underSqrt, 1, 2)).toEqual([2, 1]);
  });

  it('converges at the midpoint rate 1/N²', () => {
    const exact = washerVolume(lens, 0);
    const e1 = Math.abs(washerSum(lens, 0, 20) - exact);
    const e2 = Math.abs(washerSum(lens, 0, 40) - exact);
    expect(e1 / e2).toBeGreaterThan(3.5);
    expect(e1 / e2).toBeLessThan(4.5);
  });
});

describe('cylindrical shells', () => {
  it('matches the classical shell volumes', () => {
    // under √x on [0, 1] about the y-axis: 2π∫x√x dx = 4π/5
    expect(shellVolume({ ...underSqrt, b: 1 }, 0)).toBeCloseTo((4 * Math.PI) / 5, 9);
    // under sin x about the y-axis: 2π∫x sin x dx = 2π²
    expect(shellVolume(sine, 0)).toBeCloseTo(2 * Math.PI ** 2, 8);
    expect(shellSum(sine, 0, 400)).toBeCloseTo(2 * Math.PI ** 2, 3);
  });

  it('agrees with horizontal washers for the same solid', () => {
    for (const [region, h] of [
      [sine, 0],
      [lens, 0],
      [lens, -1],
      [{ ...underSqrt, b: 1 }, -0.5],
    ] as [PlaneRegion, number][]) {
      const exact = shellVolume(region, h);
      expect(horizontalWasherSum(region, h, 400).volume).toBeCloseTo(exact, 2);
    }
  });

  it('cuts the region at a given height into intervals', () => {
    const cut = regionCutAtHeight(sine, 0.5);
    expect(cut).toHaveLength(1);
    expect(cut[0][0]).toBeCloseTo(Math.PI / 6, 8);
    expect(cut[0][1]).toBeCloseTo((5 * Math.PI) / 6, 8);
    const lensCut = regionCutAtHeight(lens, 0.25);
    expect(lensCut[0][0]).toBeCloseTo(0.25, 8);
    expect(lensCut[0][1]).toBeCloseTo(0.5, 8);
  });
});

describe('known cross-sections', () => {
  const disc = (x: number) => 2 * Math.sqrt(Math.max(0, 1 - x * x));
  it('gives the classical volumes over the unit disc', () => {
    expect(crossSectionVolume(disc, -1, 1, 'square')).toBeCloseTo(16 / 3, 6);
    expect(crossSectionVolume(disc, -1, 1, 'triangle')).toBeCloseTo((4 * Math.sqrt(3)) / 3, 6);
    // semicircles on the diameters build half a ball
    expect(crossSectionVolume(disc, -1, 1, 'semicircle')).toBeCloseTo((2 * Math.PI) / 3, 6);
    expect(crossSectionSum(disc, -1, 1, 'square', 2000)).toBeCloseTo(16 / 3, 4);
  });

  it('measures the shapes correctly', () => {
    expect(sectionArea('square', 3)).toBe(9);
    expect(sectionArea('triangle', 2)).toBeCloseTo(Math.sqrt(3), 12);
    expect(sectionArea('semicircle', 2)).toBeCloseTo(Math.PI / 2, 12);
  });

  it('confirms Archimedes: hemisphere and cylinder-minus-cone have equal slices', () => {
    for (const z of [0, 0.2, 0.5, 0.9, 1]) {
      expect(hemisphereSliceArea(1, z)).toBeCloseTo(cylinderMinusConeSliceArea(1, z), 12);
    }
  });
});
