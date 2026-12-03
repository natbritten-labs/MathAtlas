import { describe, it, expect } from 'vitest';

import { area } from '@/lib/aperiodic/hat';
import {
  BULGE,
  curvedArea,
  curvedOutline,
  curvedPathD,
  edgeCurve,
  matchesMirror,
  matchesReversed,
  mirrorSeparation,
  sampleCurve,
} from '@/lib/aperiodic/edgecurves';
import { familyArea, hatFromFamily, spectreSkeleton, turtle } from '@/lib/aperiodic/spectre';

const SHAPES = {
  spectre: spectreSkeleton(),
  hat: hatFromFamily(),
  turtle: turtle(),
};

describe('the curved edge', () => {
  it('traces the same points forwards and backwards', () => {
    // Required, or two copies of the tile could not meet along the edge.
    for (const polygon of Object.values(SHAPES)) {
      for (let i = 0; i < polygon.length; i++) {
        const from = polygon[i];
        const to = polygon[(i + 1) % polygon.length];
        expect(matchesReversed(from, to)).toBe(true);
      }
    }
  });

  it('does not coincide with its own reflection', () => {
    // The mechanism: a mirrored tile presents the other S and cannot fit.
    for (const polygon of Object.values(SHAPES)) {
      for (let i = 0; i < polygon.length; i++) {
        const from = polygon[i];
        const to = polygon[(i + 1) % polygon.length];
        expect(matchesMirror(from, to)).toBe(false);
        const length = Math.hypot(to.x - from.x, to.y - from.y);
        // The separation scales with the edge, so it never becomes negligible.
        // A cubic does not reach its control points, so the gap comes to about
        // 0.577 of the control offset rather than the whole of it.
        const ratio = mirrorSeparation(from, to) / (length * BULGE);
        expect(ratio).toBeGreaterThan(0.5);
        expect(ratio).toBeCloseTo(0.577, 2);
      }
    }
  });

  it('has half-turn symmetry about the edge midpoint', () => {
    const from = { x: 0, y: 0 };
    const to = { x: 3, y: 1 };
    const samples = sampleCurve(edgeCurve(from, to), 40);
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    for (let i = 0; i < samples.length; i++) {
      const opposite = samples[samples.length - 1 - i];
      expect(2 * mid.x - samples[i].x).toBeCloseTo(opposite.x, 9);
      expect(2 * mid.y - samples[i].y).toBeCloseTo(opposite.y, 9);
    }
  });

  it('leaves the area exactly where it was', () => {
    // Each S adds one lobe and removes a congruent one.
    for (const polygon of Object.values(SHAPES)) {
      expect(curvedArea(polygon)).toBeCloseTo(area(polygon), 6);
    }
    expect(curvedArea(spectreSkeleton())).toBeCloseTo(familyArea(1, 1), 6);
  });

  it('keeps the tile corners where they were', () => {
    for (const polygon of Object.values(SHAPES)) {
      const curves = curvedOutline(polygon);
      expect(curves).toHaveLength(polygon.length);
      curves.forEach((curve, i) => {
        expect(curve[0]).toEqual(polygon[i]);
        expect(curve[3]).toEqual(polygon[(i + 1) % polygon.length]);
      });
    }
  });

  it('produces a closed SVG path', () => {
    const d = curvedPathD(curvedOutline(spectreSkeleton()));
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect((d.match(/C/g) ?? []).length).toBe(spectreSkeleton().length);
  });

  it('degenerates gracefully on a zero-length edge', () => {
    const p = { x: 1, y: 2 };
    expect(edgeCurve(p, p)).toEqual([p, p, p, p]);
  });
});
