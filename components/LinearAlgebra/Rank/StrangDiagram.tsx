'use client';

import React from 'react';
import { INK, label, useCanvas } from '../shared/canvas';

/**
 * Strang's picture of the four fundamental subspaces, drawn live for the reader's matrix. On the input
 * side ℝⁿ, the row space and the null space meet at a right angle at the origin; on the output side ℝᵐ,
 * the column space and the left null space do the same. Each block's length grows with its dimension
 * (a dimension of 0 is a single dot). A carries the row-space part x_r of the input to b = A x, one to
 * one, and the null-space part x_n to 0; the input x = x_r + x_n is the corner of their parallelogram.
 */

type Pt = [number, number];
const R2 = Math.SQRT1_2;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

const add = (a: Pt, b: Pt, s = 1): Pt => [a[0] + b[0] * s, a[1] + b[1] * s];

function block(ctx: CanvasRenderingContext2D, origin: Pt, along: Pt, across: Pt, len: number, wid: number, colour: string, fill: string) {
  const c = [origin, add(origin, along, len), add(add(origin, along, len), across, wid), add(origin, across, wid)];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...c[0]);
  for (const p of c.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, p: Pt, colour: string, r = 4) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

/** A curved arrow from a to b bending through the control point c (quadratic Bézier). */
function curveArrow(ctx: CanvasRenderingContext2D, a: Pt, c: Pt, b: Pt, colour: string, dashed = false) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 1.8;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  ctx.stroke();
  ctx.setLineDash([]);
  const tx = b[0] - c[0];
  const ty = b[1] - c[1];
  const len = Math.hypot(tx, ty) || 1;
  const ux = tx / len;
  const uy = ty / len;
  ctx.beginPath();
  ctx.moveTo(b[0], b[1]);
  ctx.lineTo(b[0] - 9 * ux - 4 * uy, b[1] - 9 * uy + 4 * ux);
  ctx.lineTo(b[0] - 9 * ux + 4 * uy, b[1] - 9 * uy - 4 * ux);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function rightAngle(ctx: CanvasRenderingContext2D, o: Pt, u: Pt, v: Pt, size: number) {
  ctx.save();
  ctx.strokeStyle = INK.text;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(...add(o, u, size));
  ctx.lineTo(...add(add(o, u, size), v, size));
  ctx.lineTo(...add(o, v, size));
  ctx.stroke();
  ctx.restore();
}

export function StrangDiagram({
  m,
  n,
  r,
  rowShare,
  nullShare,
  outputZero,
}: {
  m: number;
  n: number;
  r: number;
  /** |x_r| / |x| and |x_n| / |x| (0 when x = 0): how far along each block the parts of x sit. */
  rowShare: number;
  nullShare: number;
  /** Whether A x = 0. */
  outputZero: boolean;
}) {
  const ref = useCanvas(
    (ctx, W, H) => {
      const u = Math.min(1, W / 640);
      const font = `${u < 0.75 ? 11 : 12}px ui-sans-serif, system-ui, sans-serif`;
      const len = (d: number) => (36 + 30 * d) * u;
      const wid = (d: number) => (22 + 12 * d) * u;
      const OL: Pt = [W * 0.37, H * 0.53];
      const OR: Pt = [W * 0.63, H * 0.53];
      // Input side: row space up-left, null space down-left, meeting at a right angle at OL.
      const rowAlong: Pt = [-R2, -R2];
      const rowAcross: Pt = [R2, -R2];
      const nullAlong: Pt = [-R2, R2];
      const nullAcross: Pt = [R2, R2];
      // Output side, mirrored.
      const colAlong: Pt = [R2, -R2];
      const colAcross: Pt = [-R2, -R2];
      const leftAlong: Pt = [R2, R2];
      const leftAcross: Pt = [-R2, R2];
      const dims = { row: r, nul: n - r, col: r, left: m - r };

      label(ctx, `inputs, ℝ${sup(n)}`, 8, 14, INK.muted, 'left', font);
      label(ctx, `outputs, ℝ${sup(m)}`, W - 8, 14, INK.muted, 'right', font);

      const draw = (o: Pt, along: Pt, across: Pt, d: number, colour: string, fill: string, name: string, side: 'left' | 'right') => {
        if (d === 0) {
          dot(ctx, o, colour, 5);
          const below = along[1] > 0;
          label(ctx, `${name}: only 0`, o[0] + (side === 'left' ? -10 : 10), o[1] + (below ? 18 : -18), colour, side === 'left' ? 'right' : 'left', font);
          return;
        }
        block(ctx, o, along, across, len(d), wid(d), colour, fill);
        const far = add(o, along, len(d));
        const below = along[1] > 0;
        const tx = far[0] + (side === 'left' ? -6 : 6);
        const align: CanvasTextAlign = side === 'left' ? 'right' : 'left';
        label(ctx, name, tx, far[1] + (below ? 6 : -6), colour, align, font);
        label(ctx, `dimension ${d}`, tx, far[1] + (below ? 20 : -20), colour, align, font);
      };
      draw(OL, rowAlong, rowAcross, dims.row, INK.row, INK.rowSoft, 'row space', 'left');
      draw(OL, nullAlong, nullAcross, dims.nul, INK.nullSpace, INK.nullSoft, 'null space', 'left');
      draw(OR, colAlong, colAcross, dims.col, INK.column, INK.columnSoft, 'column space', 'right');
      draw(OR, leftAlong, leftAcross, dims.left, INK.leftNull, INK.leftNullSoft, 'left null space', 'right');
      if (dims.row > 0 && dims.nul > 0) rightAngle(ctx, OL, rowAlong, nullAlong, 10 * u + 4);
      if (dims.col > 0 && dims.left > 0) rightAngle(ctx, OR, colAlong, leftAlong, 10 * u + 4);
      dot(ctx, OL, INK.text, 3);
      dot(ctx, OR, INK.text, 3);

      // The parts of x: along each block's diagonal, as far as that part's share of |x|.
      const diag = (o: Pt, along: Pt, across: Pt, d: number, share: number): Pt =>
        d === 0 ? o : add(add(o, along, len(d) * 0.85 * share), across, wid(d) * 0.5 * share);
      const xr = diag(OL, rowAlong, rowAcross, dims.row, rowShare);
      const xn = diag(OL, nullAlong, nullAcross, dims.nul, nullShare);
      const x: Pt = [xr[0] + xn[0] - OL[0], xr[1] + xn[1] - OL[1]];
      const b = outputZero ? OR : diag(OR, colAlong, colAcross, dims.col, 0.7);

      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(...xr);
      ctx.lineTo(...x);
      ctx.lineTo(...xn);
      ctx.stroke();
      ctx.restore();

      // A x_r = b (over the top), A x_n = 0 (underneath), A x = b (dashed).
      // Quadratic arcs reach halfway from the chord's midpoint to the control point: labels sit just outside.
      const cTop = Math.max(24, Math.min(xr[1], b[1]) - 46 * u - 10);
      curveArrow(ctx, xr, [(xr[0] + b[0]) / 2, cTop], b, INK.row);
      const apexTop = (xr[1] + 2 * cTop + b[1]) / 4;
      label(ctx, 'A x_r = b', (xr[0] + b[0]) / 2, Math.max(12, apexTop - 10), INK.row, 'center', font);
      if (dims.nul > 0) {
        const cBottom = Math.min(H - 20, Math.max(xn[1], OR[1]) + 46 * u + 10);
        curveArrow(ctx, xn, [(xn[0] + OR[0]) / 2, cBottom], OR, INK.nullSpace);
        const apexBottom = (xn[1] + 2 * cBottom + OR[1]) / 4;
        label(ctx, 'A x_n = 0', (xn[0] + OR[0]) / 2, Math.min(H - 10, apexBottom + 12), INK.nullSpace, 'center', font);
      }
      curveArrow(ctx, x, [(x[0] + b[0]) / 2, (x[1] + b[1]) / 2 + 8], b, 'rgba(226, 232, 240, 0.55)', true);

      dot(ctx, xr, INK.row, 4);
      dot(ctx, xn, INK.nullSpace, 4);
      dot(ctx, x, INK.vector, 4.5);
      dot(ctx, b, INK.image, 4.5);
      label(ctx, 'x_r', xr[0] + 7, xr[1] - 2, INK.row, 'left', font);
      if (dims.nul > 0) label(ctx, 'x_n', xn[0] + 7, xn[1] + 4, INK.nullSpace, 'left', font);
      label(ctx, 'x', x[0] - 8, x[1], INK.vector, 'right', font);
      label(ctx, outputZero ? 'b = 0' : 'b = Ax', b[0] + 8, b[1] - 6, INK.image, 'left', font);
    },
    [m, n, r, rowShare, nullShare, outputZero],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full bg-[#0a0a1a]"
      aria-label={`The four fundamental subspaces: in the inputs, row space of dimension ${r} at right angles to the null space of dimension ${n - r}; in the outputs, column space of dimension ${r} at right angles to the left null space of dimension ${m - r}.`}
    />
  );
}
