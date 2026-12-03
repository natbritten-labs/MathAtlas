'use client';

import React from 'react';
import { lineFromPoints } from '@/components/Calculus/shared/three';
import { norm, type Vec } from '@/lib/linear-algebra/dense';
import type { GramSchmidtStage } from '@/lib/linear-algebra/orthogonality';
import { addArrow, addLabel, addRightAngle, addSubspace, useSubspaceScene } from '../Rank/space3d';
import { BASIS, INK } from '../shared/canvas';
import { picture, sub } from './gsPicture';

/**
 * Gram–Schmidt in 3D after the first k stages. Inputs a₁, a₂, a₃ are thin arrows (the one being
 * worked on is brighter); the q's found so far are thick arrows in the basis colours; the span of the
 * q's so far is a faint teal line or sheet; shadows are emerald, with thin lines dropping onto them;
 * the remainder is red. When it finishes, right-angle marks join each pair of q's.
 */

const HEIGHT = 420;
const tip = (v: Vec, k = 1.12) => v.map((x) => x * k) as Vec;

export function GramSchmidtScene({ vectors, stages, k }: { vectors: Vec[]; stages: GramSchmidtStage[]; k: number }) {
  const pic = picture(stages, k, 3);
  const containerRef = useSubspaceScene(
    { height: HEIGHT, axes: 3.5, cameraPosition: [6.2, -7, 4.6] },
    (group) => {
      const { qs, active, shadows, shadowSum, remainder, done } = pic;
      // The span of the q's found so far, while a later vector is being worked on.
      if (!done && active !== null && qs.length > 0 && qs.length < 3) addSubspace(group, qs, INK.column, { half: 3, opacity: 0.1, light: true });
      vectors.forEach((a, j) => {
        if (norm(a) < 1e-9) return;
        const on = active === j || (k === 0 && !done);
        const colour = on ? INK.vector : 'rgba(148, 163, 184, 0.75)';
        addArrow(group, [0, 0, 0], a, on ? INK.vector : '#64748b', on ? 0.028 : 0.018);
        addLabel(group, `a${sub(j)}`, tip(a), colour, 0.28);
      });
      if (active !== null) {
        const a = vectors[active];
        for (const s of shadows) {
          if (norm(s.vector) > 1e-9) addArrow(group, [0, 0, 0], s.vector, INK.projection, 0.035);
          group.add(lineFromPoints([a as [number, number, number], s.vector as [number, number, number]], INK.projection, 0.6));
        }
        if (remainder) {
          if (shadowSum) group.add(lineFromPoints([shadowSum as [number, number, number], a as [number, number, number]], INK.error, 0.7));
          if (norm(remainder) > 1e-9) {
            addArrow(group, [0, 0, 0], remainder, INK.error, 0.035);
            addLabel(group, `r${sub(active)}`, tip(remainder, 1.18), INK.error, 0.28);
          }
        }
      }
      qs.forEach((q, i) => {
        addArrow(group, [0, 0, 0], q, BASIS[i], 0.05);
        addLabel(group, `q${sub(i)}`, tip(q, 1.35), BASIS[i], 0.3);
      });
      if (done || qs.length >= 2) {
        for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) addRightAngle(group, qs[i], qs[j], '#cbd5e1', 0.22);
      }
    },
    [vectors, stages, k],
  );
  return (
    <div
      ref={containerRef}
      className="w-full"
      style={{ height: HEIGHT }}
      aria-label="Gram–Schmidt in three dimensions: the input vectors, the shadows being subtracted, the remainder and the orthonormal vectors found so far. Drag to turn the view."
    />
  );
}
