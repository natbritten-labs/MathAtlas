'use client';

import React, { useRef } from 'react';
import { type Matrix, type Vec, vScale } from '@/lib/linear-algebra/dense';
import { apply, drawingScale, outputReach, type SubspacePicture } from '@/lib/linear-algebra/subspaces';
import { BASIS, INK } from '../shared/canvas';
import { addArrow, addDot, addLabel, addSubspace, moveArrow, useSubspaceScene, v3 } from './space3d';

/**
 * The space version of "What gets crushed": two 3D scenes side by side (stacked on a phone). Inputs:
 * the null space N(A) in rose, the input x, and the dashed copy x + N(A) of inputs that land where x
 * does. Outputs: the column space C(A) in teal, the columns Ae₁, Ae₂, Ae₃ and the output A x.
 */

const HEIGHT = 320;
export const INPUT_LIMIT_3 = 2;

export function CrushScenes({ A, pic, x, shown }: { A: Matrix; pic: SubspacePicture; x: Vec; shown: Vec }) {
  // The animated input reaches the scenes through a ref, so sliding does not rebuild them.
  const live = useRef(shown);
  live.current = shown;

  const inputRef = useSubspaceScene(
    { height: HEIGHT, axes: 3 },
    (g) => {
      addSubspace(g, pic.nullSpace, INK.nullSpace, { half: 3.2, opacity: 0.2 });
      if (pic.nullSpace.length === 1 || pic.nullSpace.length === 2) {
        addSubspace(g, pic.nullSpace, INK.nullSpace, { through: x, half: 3.2, light: true, opacity: 0.08 });
      }
      if (pic.nullSpace.length === 1 || pic.nullSpace.length === 2) {
        const d = pic.nullSpace[0];
        const s = d[2] < 0 ? -1 : 1;
        addLabel(g, 'N(A)', [2.6 * d[0] * s, 2.6 * d[1] * s, 2.6 * d[2] * s + 0.3], INK.nullSpace);
      }
      BASIS.forEach((colour, j) => {
        const e = [0, 0, 0];
        e[j] = 1;
        addArrow(g, [0, 0, 0], e, colour, 0.02);
      });
      const arrow = addArrow(g, [0, 0, 0], x, INK.vector, 0.035);
      const dot = addDot(g, x, INK.vector, 0.1);
      const name = addLabel(g, 'x', x, INK.vector, 0.4);
      addDot(g, x, '#64748b', 0.06);
      return () => {
        const p = live.current;
        moveArrow(arrow, [0, 0, 0], p);
        dot.position.copy(v3(p));
        name.position.set(p[0] + 0.25, p[1], p[2] + 0.35);
      };
    },
    [pic, x],
  );

  // Outputs are drawn at a power-of-two scale that keeps everything A can reach in view.
  const zoom = drawingScale(outputReach(A, INPUT_LIMIT_3 + 1.5), 3.6);
  const outputRef = useSubspaceScene(
    { height: HEIGHT, axes: 3.5 },
    (g) => {
      addSubspace(g, pic.column, INK.column, { half: 3.5, opacity: 0.18 });
      if (pic.column.length === 1 || pic.column.length === 2) {
        const d = pic.column[0];
        const s = d[2] < 0 ? -1 : 1;
        addLabel(g, 'C(A)', [2.9 * d[0] * s, 2.9 * d[1] * s, 2.9 * d[2] * s + 0.3], INK.column);
      }
      BASIS.forEach((colour, j) => {
        const c = vScale([A[0][j], A[1][j], A[2][j]], zoom);
        addArrow(g, [0, 0, 0], c, colour, 0.03);
        if (Math.hypot(...c) > 1e-9) addLabel(g, `Ae${'₁₂₃'[j]}`, [c[0] * 1.12, c[1] * 1.12, c[2] * 1.12 + 0.25], colour, 0.3);
      });
      const arrow = addArrow(g, [0, 0, 0], [0, 0, 0], INK.image, 0.045);
      const dot = addDot(g, [0, 0, 0], INK.image, 0.11);
      const name = addLabel(g, 'Ax', [0, 0, 0], INK.image, 0.4);
      if (zoom < 1) addLabel(g, `drawn at ×${zoom}`, [3.2, -3.2, 3.2], INK.muted, 0.28);
      return () => {
        const y = vScale(apply(A, live.current), zoom);
        moveArrow(arrow, [0, 0, 0], y);
        dot.position.copy(v3(y));
        name.position.set(y[0] + 0.3, y[1], y[2] + 0.35);
      };
    },
    [A, pic, zoom],
  );

  return (
    <div className="grid gap-px bg-slate-800 md:grid-cols-2">
      <div className="relative">
        <div ref={inputRef} className="w-full" style={{ height: HEIGHT }} role="img" aria-label="Inputs in three dimensions: the null space in rose and the input x. Drag to turn." />
        <span className="pointer-events-none absolute left-2 top-2 text-xs text-slate-400">inputs, ℝ³</span>
      </div>
      <div className="relative">
        <div ref={outputRef} className="w-full" style={{ height: HEIGHT }} role="img" aria-label="Outputs in three dimensions: the column space in teal and the output A x in lime. Drag to turn." />
        <span className="pointer-events-none absolute left-2 top-2 text-xs text-slate-400">outputs, ℝ³</span>
      </div>
    </div>
  );
}
