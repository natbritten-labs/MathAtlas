'use client';

/**
 * Drawing a 2 × 2 matrix's effect on the plane, shared by the composition and inverse demos: the
 * transformed grid (grid lines mapped through the matrix, since lines stay lines), the images of e₁
 * and e₂ in the basis colours, and an asymmetric "F" so a reflection is visible at a glance.
 */
import type { Board, View } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import type { Matrix } from '@/lib/linear-algebra/dense';
import { INK } from '../shared/canvas';

/** The letter F, about one unit tall, standing just right of the origin. Asymmetric in every direction. */
export const F_SHAPE: Vec[] = [
  { x: 0.2, y: 0 },
  { x: 0.5, y: 0 },
  { x: 0.5, y: 0.55 },
  { x: 0.95, y: 0.55 },
  { x: 0.95, y: 0.8 },
  { x: 0.5, y: 0.8 },
  { x: 0.5, y: 1.15 },
  { x: 1.15, y: 1.15 },
  { x: 1.15, y: 1.4 },
  { x: 0.2, y: 1.4 },
];

export const I2: Matrix = [
  [1, 0],
  [0, 1],
];

export const apply = (m: Matrix, p: Vec): Vec => ({ x: m[0][0] * p.x + m[0][1] * p.y, y: m[1][0] * p.x + m[1][1] * p.y });

/** (1 − t)·P + t·Q, entry by entry: the straight-line path from one matrix to another. */
export const lerpMatrix = (p: Matrix, q: Matrix, t: number): Matrix => p.map((row, i) => row.map((x, j) => x + (q[i][j] - x) * t));

/** Smooth start and stop for an animation parameter in [0, 1]. */
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** A square view big enough to show the F and the basis arrows under every matrix given. */
export function viewFor(matrices: readonly Matrix[], minHalf = 2.4): View {
  let reach = 0;
  for (const m of matrices) {
    for (const p of [...F_SHAPE, { x: 1, y: 0 }, { x: 0, y: 1 }]) {
      const q = apply(m, p);
      if (Number.isFinite(q.x) && Number.isFinite(q.y)) reach = Math.max(reach, Math.abs(q.x), Math.abs(q.y));
    }
  }
  const half = Math.min(12, Math.max(minHalf, reach * 1.2 + 0.3));
  return { xMin: -half, xMax: half, yMin: -half, yMax: half };
}

/** The grid lines x = k and y = k (|k| ≤ reach) mapped through m. */
function transformedGrid(b: Board, m: Matrix, colour: string, reach = 12, width = 1) {
  for (let k = -reach; k <= reach; k++) {
    b.line(apply(m, { x: k, y: -1 }), apply(m, { x: k, y: 1 }), { colour, width });
    b.line(apply(m, { x: -1, y: k }), apply(m, { x: 1, y: k }), { colour, width });
  }
}

/**
 * The whole picture of a matrix acting on the plane: faint original grid, transformed grid, the F
 * (a dashed ghost of where it was, under `ghost`; the image filled), and the images of e₁ and e₂ as arrows.
 */
export function drawMatrixScene(
  b: Board,
  m: Matrix,
  options: { ghost?: Matrix | null; shapeColour?: string; shapeFill?: string; arrows?: boolean; grid?: boolean } = {},
) {
  const { ghost = I2, shapeColour = INK.image, shapeFill = 'rgba(163, 230, 53, 0.22)', arrows = true, grid = true } = options;
  b.grid(1, INK.gridBefore);
  if (grid) transformedGrid(b, m, INK.gridAfter);
  b.axes(undefined, INK.axis);
  if (ghost) b.polygon(F_SHAPE.map((p) => apply(ghost, p)), { colour: 'rgba(226, 232, 240, 0.45)', width: 1.25, dash: [4, 3] });
  b.polygon(F_SHAPE.map((p) => apply(m, p)), { colour: shapeColour, width: 2, fill: shapeFill });
  if (arrows) {
    const o = { x: 0, y: 0 };
    b.arrow(o, apply(m, { x: 1, y: 0 }), INK.e1, 2.5);
    b.arrow(o, apply(m, { x: 0, y: 1 }), INK.e2, 2.5);
  }
}
