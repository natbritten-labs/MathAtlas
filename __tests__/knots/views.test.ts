import { describe, expect, it } from 'vitest';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { diagramCurves, torusCurve } from '@/lib/knots/curves';
import { jones } from '@/lib/knots/bracket';
import { equals, substitutePower } from '@/lib/knots/poly';
import { projectCurves } from '@/lib/knots/project';
import { cameraRotation, relaxedCurves, scanViews } from '@/lib/knots/views';

describe('views of a knot', () => {
  it('builds orthonormal camera rotations whose third row points at the camera', () => {
    for (const [yaw, pitch] of [[0, 0], [1.2, -0.7], [3, 1.39], [-2, -1.39]]) {
      const R = cameraRotation(yaw, pitch);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const dot = R[i][0] * R[j][0] + R[i][1] * R[j][1] + R[i][2] * R[j][2];
        expect(dot).toBeCloseTo(i === j ? 1 : 0, 10);
      }
      expect(R[2][1]).toBeCloseTo(Math.sin(pitch), 10);
      // Right-handed: x × y = z, so projections are not mirrored.
      const [x, y, z] = R;
      expect(x[1] * y[2] - x[2] * y[1]).toBeCloseTo(z[0], 10);
    }
  });

  it('relaxes a knot into 3D without changing it', () => {
    for (const name of ['3_1', '5_2', '7_4']) {
      const k = findKnot(name)!;
      const cv = relaxedCurves(diagramCurves(diagramOf(k)), 300);
      const p = projectCurves(cv, cameraRotation(0.4, 0.3));
      expect(equals(jones(p.diagram), k.jones), name).toBe(true);
    }
  });

  it('finds views with different crossing counts but never fewer than the crossing number', () => {
    const cv = torusCurve(2, 5);
    const views = scanViews(cv, 120);
    expect(views.length).toBeGreaterThan(100);
    const counts = views.map((v) => v.crossings);
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(5);
    expect(Math.max(...counts)).toBeGreaterThan(Math.min(...counts));
    const best = views.find((v) => v.crossings === Math.min(...counts))!;
    const d = projectCurves(cv, cameraRotation(best.yaw, best.pitch)).diagram;
    const J = findKnot('5_1')!.jones;
    expect(equals(jones(d), J) || equals(jones(d), substitutePower(J, -1))).toBe(true);
  });
});
