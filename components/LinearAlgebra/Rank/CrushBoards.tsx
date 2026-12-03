'use client';

import React, { useEffect } from 'react';
import { makeBoard, useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { apply, drawingScale, outputReach, type SubspacePicture } from '@/lib/linear-algebra/subspaces';
import { INK, useCanvas } from '../shared/canvas';
import { clamp } from '../shared/ui';

/**
 * The plane version of "What gets crushed": two boards, inputs and outputs. The input board shows the
 * null space (rose) and the dashed copy of it through x, every point of which lands on A x; the output
 * board shows the column space (teal), the columns and A x.
 */

const IN_VIEW: View = { xMin: -3.5, xMax: 3.5, yMin: -3, yMax: 3 };
const INPUT_LIMIT_2 = 3;

const pt = (v: readonly number[]): P => ({ x: v[0], y: v[1] });

/** A subspace of the plane through `through`: a dot, a line, or the whole visible plane tinted. */
function drawSubspace(b: Board, basis: readonly Vec[], colour: string, soft: string, through: P, options: { dashed?: boolean } = {}) {
  if (basis.length === 0) {
    b.point(through, colour, 5);
  } else if (basis.length === 1) {
    const d = basis[0];
    b.line(through, { x: through.x + d[0], y: through.y + d[1] }, { colour, width: options.dashed ? 1.5 : 3, dash: options.dashed ? [6, 5] : undefined });
  } else {
    const v = b.visible;
    b.polygon(
      [
        { x: v.xMin, y: v.yMin },
        { x: v.xMax, y: v.yMin },
        { x: v.xMax, y: v.yMax },
        { x: v.xMin, y: v.yMax },
      ],
      { colour: 'transparent', width: 0, fill: soft },
    );
  }
}

export function CrushBoards({
  A,
  pic,
  x,
  shown,
  sliding,
  onMoveX,
}: {
  A: Matrix;
  pic: SubspacePicture;
  /** The input the reader chose. */
  x: Vec;
  /** Where the input is drawn now (x, or x slid along the null space). */
  shown: Vec;
  sliding: boolean;
  onMoveX: (x: Vec) => void;
}) {
  const ax = apply(A, shown);

  const { ref: inRef, bind, setPoints } = useBoard<'x'>({
    view: IN_VIEW,
    initial: { x: pt(x) },
    draggable: () => !sliding,
    constrain: (_id, p) => {
      const next = { x: Math.round(clamp(p.x, -INPUT_LIMIT_2, INPUT_LIMIT_2) * 10) / 10, y: Math.round(clamp(p.y, -INPUT_LIMIT_2, INPUT_LIMIT_2) * 10) / 10 };
      onMoveX([next.x, next.y]);
      return next;
    },
    deps: [A, pic, x, shown, sliding],
    draw: (b) => {
      b.grid(1, INK.gridBefore);
      b.axes(1, INK.axis);
      const o = { x: 0, y: 0 };
      // The inputs that land where x does: x + N(A), dashed (unless that is the whole plane, already tinted).
      drawSubspace(b, pic.nullSpace, INK.nullSpace, INK.nullSoft, o);
      if (pic.nullSpace.length === 1) drawSubspace(b, pic.nullSpace, INK.nullSpace, INK.nullSoft, pt(shown), { dashed: true });
      b.arrow(o, { x: 1, y: 0 }, 'rgba(56, 189, 248, 0.55)', 1.5);
      b.arrow(o, { x: 0, y: 1 }, 'rgba(251, 191, 36, 0.55)', 1.5);
      b.text({ x: 1, y: 0 }, 'e_1', { colour: INK.e1, dx: 4, dy: 12 });
      b.text({ x: 0, y: 1 }, 'e_2', { colour: INK.e2, dx: 8, dy: -4 });
      if (sliding) b.point(pt(x), 'rgba(226, 232, 240, 0.5)', 3);
      b.arrow(o, pt(shown), INK.vector, 2.5);
      if (sliding) b.point(pt(shown), INK.vector, 5);
      else b.handle(pt(shown), undefined, INK.vector);
      b.text(pt(shown), 'x', { colour: INK.vector, dx: 10, dy: -10 });
      if (pic.nullSpace.length === 1) {
        const d = pic.nullSpace[0];
        const s = d[1] < 0 ? -1 : 1;
        const tip = { x: 2.6 * d[0] * s, y: 2.6 * d[1] * s };
        b.text(tip, 'N(A)', { colour: INK.nullSpace, dx: 8, dy: 0 });
      }
      b.text({ x: IN_VIEW.xMin, y: IN_VIEW.yMax }, 'inputs, ℝ²', { colour: INK.muted, align: 'left', dx: 6, dy: 10 });
    },
  });

  // Keep the handle where the demo says x is (presets and resets move it from outside).
  const [x0, x1] = x;
  useEffect(() => setPoints({ x: { x: x0, y: x1 } }), [x0, x1, setPoints]);

  // The output view grows with what A can reach, in steps.
  const reach = outputReach(A, INPUT_LIMIT_2 + 1.5);
  const zoom = drawingScale(reach, 3);
  const outView: View = { xMin: -3.5 / zoom, xMax: 3.5 / zoom, yMin: -3 / zoom, yMax: 3 / zoom };
  const step = 1 / zoom;

  const outRef = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, outView);
      b.grid(step, INK.gridBefore);
      b.axes(step, INK.axis);
      const o = { x: 0, y: 0 };
      drawSubspace(b, pic.column, INK.column, INK.columnSoft, o);
      const c1 = { x: A[0][0], y: A[1][0] };
      const c2 = { x: A[0][1], y: A[1][1] };
      b.arrow(o, c1, INK.e1, 2);
      b.arrow(o, c2, INK.e2, 2);
      if (Math.hypot(c1.x, c1.y) > 1e-9) b.text(c1, 'Ae_1', { colour: INK.e1, dx: 8, dy: 12 });
      if (Math.hypot(c2.x, c2.y) > 1e-9) b.text(c2, 'Ae_2', { colour: INK.e2, dx: 8, dy: -10 });
      b.arrow(o, pt(ax), INK.image, 3);
      b.point(pt(ax), INK.image, 5);
      b.text(pt(ax), 'Ax', { colour: INK.image, dx: 10, dy: -10 });
      if (pic.column.length === 1) {
        const d = pic.column[0];
        const s = d[1] < 0 ? -1 : 1;
        b.text({ x: 2.4 * d[0] * s / zoom, y: 2.4 * d[1] * s / zoom }, 'C(A)', { colour: INK.column, dx: 8, dy: 0 });
      }
      b.text({ x: outView.xMin, y: outView.yMax }, zoom < 1 ? `outputs, ℝ² (grid every ${step})` : 'outputs, ℝ²', {
        colour: INK.muted,
        align: 'left',
        dx: 6,
        dy: 10,
      });
    },
    [A, pic, shown, zoom],
  );

  return (
    <div className="grid gap-px bg-slate-800 md:grid-cols-2">
      <canvas
        ref={inRef}
        {...bind}
        className="h-[300px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="Inputs: the plane with the null space in rose. Drag the white handle x."
      />
      <canvas ref={outRef} className="h-[300px] w-full bg-[#0a0a1a]" aria-label="Outputs: the column space in teal and the output A x in lime" />
    </div>
  );
}
