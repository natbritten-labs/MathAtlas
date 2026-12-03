'use client';

import React, { useRef } from 'react';
import { type Matrix, type Vec, vAdd, vScale, vSub } from '@/lib/linear-algebra/dense';
import type { SubspacePicture } from '@/lib/linear-algebra/subspaces';
import { BASIS, INK } from '../shared/canvas';
import { addArrow, addDot, addLabel, addSubspace, moveArrow, useSubspaceScene, v3 } from './space3d';

/**
 * The two pictures of "All the solutions". Inputs: the null space N(A) through the origin (rose) and,
 * when A x = b can be solved, the solution set x_min + N(A) parallel to it (white), with the chosen
 * solution x; the step from x_min to x is a null-space vector. Outputs: the column space (teal), the
 * columns of A, the target b and, when b is out of reach, the nearest reachable point and the gap.
 */

const HEIGHT = 320;

export interface SolutionView {
  A: Matrix;
  pic: SubspacePicture;
  b: Vec;
  /** The solution nearest the origin (in the row space), or null when there is none. */
  xMin: Vec | null;
  /** The nearest reachable output (b itself when b is in the column space). */
  nearest: Vec;
  /** Drawing scales for the two pictures (powers of two). */
  inScale: number;
  outScale: number;
}

export function SolutionScenes({ view, current }: { view: SolutionView; current: Vec | null }) {
  const { A, pic, b, xMin, nearest, inScale, outScale } = view;
  const live = useRef(current);
  live.current = current;

  const inputRef = useSubspaceScene(
    { height: HEIGHT, axes: 3.5 },
    (g) => {
      addSubspace(g, pic.nullSpace, INK.nullSpace, { half: 3.5, opacity: 0.14 });
      if (pic.nullSpace.length >= 1 && pic.nullSpace.length <= 2) {
        const d = pic.nullSpace[0];
        const k = d[2] < 0 ? -3 : 3;
        addLabel(g, 'N(A)', [k * d[0], k * d[1], k * d[2] + 0.3], INK.nullSpace, 0.3);
      }
      if (!xMin) {
        addLabel(g, 'no solution', [0, 0, 3.2], INK.error, 0.4);
        return;
      }
      const base = vScale(xMin, inScale);
      // The whole solution set: a copy of the null space through x_min.
      addSubspace(g, pic.nullSpace, INK.vector, { through: base, half: 3.5, opacity: 0.12 });
      addDot(g, base, '#94a3b8', 0.06);
      const xArrow = addArrow(g, [0, 0, 0], base, INK.vector, 0.035);
      const xDot = addDot(g, base, INK.vector, 0.11);
      const xName = addLabel(g, 'x', base, INK.vector, 0.4);
      const step = addArrow(g, base, base, INK.nullSpace, 0.03);
      if (inScale < 1) addLabel(g, `drawn at ×${inScale}`, [3.2, -3.2, 3.4], INK.muted, 0.26);
      return () => {
        const c = live.current;
        if (!c) return;
        const p = vScale(c, inScale);
        moveArrow(xArrow, [0, 0, 0], p);
        xDot.position.copy(v3(p));
        xName.position.set(p[0] + 0.25, p[1], p[2] + 0.35);
        moveArrow(step, base, p);
      };
    },
    [pic, xMin, inScale],
  );

  const outputRef = useSubspaceScene(
    { height: HEIGHT, axes: 3.5 },
    (g) => {
      addSubspace(g, pic.column, INK.column, { half: 3.5, opacity: 0.16 });
      if (pic.column.length >= 1 && pic.column.length <= 2) {
        const d = pic.column[0];
        const k = d[2] < 0 ? -3 : 3;
        addLabel(g, 'C(A)', [k * d[0], k * d[1], k * d[2] + 0.3], INK.column, 0.3);
      }
      BASIS.forEach((colour, j) => addArrow(g, [0, 0, 0], vScale([A[0][j], A[1][j], A[2][j]], outScale), colour, 0.022));
      const bs = vScale(b, outScale);
      const ns = vScale(nearest, outScale);
      const gap = Math.hypot(...vSub(b, nearest));
      if (gap > 1e-9) {
        addArrow(g, [0, 0, 0], ns, INK.projection, 0.03);
        addDot(g, ns, INK.projection, 0.1);
        addLabel(g, 'nearest', vAdd(ns, [0.25, 0, -0.35]), INK.projection, 0.3);
        addArrow(g, ns, bs, INK.error, 0.025);
      }
      addArrow(g, [0, 0, 0], bs, INK.image, 0.04);
      addDot(g, bs, INK.image, 0.11);
      addLabel(g, 'b', vAdd(bs, [0.25, 0, 0.35]), INK.image, 0.4);
      if (outScale < 1) addLabel(g, `drawn at ×${outScale}`, [3.2, -3.2, 3.4], INK.muted, 0.26);
    },
    [A, pic, b, nearest, outScale],
  );

  return (
    <div className="grid gap-px bg-slate-800 md:grid-cols-2">
      <div className="relative">
        <div ref={inputRef} className="w-full" style={{ height: HEIGHT }} role="img" aria-label="Inputs: the null space in rose and the set of all solutions of A x = b, a parallel copy of it. Drag to turn." />
        <span className="pointer-events-none absolute left-2 top-2 text-xs text-slate-400">inputs x, ℝ³</span>
      </div>
      <div className="relative">
        <div ref={outputRef} className="w-full" style={{ height: HEIGHT }} role="img" aria-label="Outputs: the column space in teal and the target b. Drag to turn." />
        <span className="pointer-events-none absolute left-2 top-2 text-xs text-slate-400">outputs b, ℝ³</span>
      </div>
    </div>
  );
}
