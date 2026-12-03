import { describe, it, expect } from 'vitest';
import { computeHolonomy } from '@/lib/differential-geometry/parallel-transport';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { computeFundamentalForms, gaussianCurvature } from '@/lib/differential-geometry/curvature';
import { vec2 } from '@/lib/differential-geometry/types';
import type { ParametricSurface, Vec2 } from '@/lib/differential-geometry/types';

function circularLoop(centerU: number, centerV: number, radius: number, points: number): Vec2[] {
  const path: Vec2[] = [];
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    path.push(vec2.create(centerU + radius * Math.cos(angle), centerV + radius * Math.sin(angle)));
  }
  return path;
}

// Numerically integrate ∫∫ K dA over the disc bounded by the circular loop
function gaussBonnetIntegral(surface: ParametricSurface, cu: number, cv: number, radius: number): number {
  let total = 0;
  const N = 200;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const r = ((i + 0.5) / N) * radius;
      const th = ((j + 0.5) / N) * 2 * Math.PI;
      const u = cu + r * Math.cos(th);
      const v = cv + r * Math.sin(th);
      const forms = computeFundamentalForms(surface, u, v);
      const K = gaussianCurvature(forms);
      const { E, F, G } = forms.first;
      const dA = Math.sqrt(Math.max(0, E * G - F * F)) * r * (radius / N) * ((2 * Math.PI) / N);
      total += K * dA;
    }
  }
  return total;
}

describe('holonomy matches Gauss-Bonnet', () => {
  const cases: [string, ParametricSurface, number, number, number][] = [
    ['torus outer', FAMOUS_SURFACES.torus, Math.PI, 0.5, 0.3],
    ['torus inner', FAMOUS_SURFACES.torus, Math.PI, Math.PI, 0.3],
    ['sphere near pole', FAMOUS_SURFACES.sphere, 0, 0.3, 0.2],
    ['sphere equator', FAMOUS_SURFACES.sphere, 1, Math.PI / 2, 0.3],
  ];
  for (const [name, surface, cu, cv, radius] of cases) {
    it(name, () => {
      const hol = computeHolonomy(surface, circularLoop(cu, cv, radius, 80), 20);
      const gb = gaussBonnetIntegral(surface, cu, cv, radius);
      // Both mod 2π in [-π, π]
      let gbNorm = gb;
      while (gbNorm > Math.PI) gbNorm -= 2 * Math.PI;
      while (gbNorm < -Math.PI) gbNorm += 2 * Math.PI;
      console.log(name, 'holonomy(deg)=', (hol * 180 / Math.PI).toFixed(2), 'GaussBonnet(deg)=', (gbNorm * 180 / Math.PI).toFixed(2));
      expect(Math.abs(hol - gbNorm)).toBeLessThan(0.02);
    });
  }
});
