'use client';

import React from 'react';
import type { CatalogueEntry } from '@/lib/bsd/catalogue';
import { logPosition, powerOfTen, type FormulaBreakdown } from '@/lib/bsd/formula-display';
import { INK, disc, label, useCanvas } from '../shared/canvas';

/**
 * Two views of the computed orders of Sha over the catalogue: the values on a
 * log scale with lines at the perfect squares 1, 4, 9, 16, and the distance of
 * each from its nearest square on a log scale with the 10⁻⁶ tolerance marked.
 * Each is its own component so its canvas redraws when the view switches.
 */

export interface PlotRow {
  label: string;
  b: FormulaBreakdown;
}

const SHA_LO = 0.6;
const SHA_HI = 26;
const SQUARES = [1, 4, 9, 16];

const MARGIN = { left: 50, right: 14, top: 18, bottom: 62 };

function columnX(i: number, n: number, width: number): number {
  const w = width - MARGIN.left - MARGIN.right;
  return MARGIN.left + (w * (i + 0.5)) / n;
}

function drawLabels(ctx: CanvasRenderingContext2D, curves: readonly CatalogueEntry[], width: number, height: number, selected: string | null, highlight: Set<string>) {
  curves.forEach((c, i) => {
    const x = columnX(i, curves.length, width);
    ctx.save();
    ctx.translate(x, height - MARGIN.bottom + 8);
    ctx.rotate(-Math.PI / 3);
    ctx.font = c.label === selected ? 'bold 10px ui-monospace, monospace' : '10px ui-monospace, monospace';
    ctx.fillStyle = highlight.has(c.label) ? INK.sha : c.label === selected ? INK.accent : INK.muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.label, 0, 0);
    ctx.restore();
  });
}

export function ShaOnSquares({
  curves,
  rows,
  selected,
  highlight,
}: {
  curves: readonly CatalogueEntry[];
  rows: PlotRow[];
  selected: string | null;
  highlight: Set<string>;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const top = MARGIN.top;
      const bottom = height - MARGIN.bottom;
      const Y = (v: number) => bottom - logPosition(v, SHA_LO, SHA_HI) * (bottom - top);
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, top);
      ctx.lineTo(MARGIN.left, bottom);
      ctx.lineTo(width - MARGIN.right, bottom);
      ctx.stroke();
      for (const s of SQUARES) {
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(MARGIN.left, Y(s));
        ctx.lineTo(width - MARGIN.right, Y(s));
        ctx.stroke();
        label(ctx, `${s} = ${Math.sqrt(s)}²`, MARGIN.left - 6, Y(s), INK.sha, 'right');
      }
      ctx.restore();
      label(ctx, 'computed #Sha (log scale)', MARGIN.left + 6, top - 6, INK.dim);

      const byLabel = new Map(rows.map((r) => [r.label, r.b]));
      curves.forEach((c, i) => {
        const x = columnX(i, curves.length, width);
        const b = byLabel.get(c.label);
        if (c.label === selected) {
          ctx.save();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
          ctx.fillRect(x - 9, top, 18, bottom - top);
          ctx.restore();
        }
        if (!b || b.shaAnalytic === null) {
          ctx.save();
          ctx.strokeStyle = INK.grid;
          ctx.beginPath();
          ctx.arc(x, bottom - 8, 3, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
          return;
        }
        const y = Y(b.shaAnalytic);
        const big = highlight.has(c.label);
        if (big) disc(ctx, x, y, 9, INK.shaSoft);
        disc(ctx, x, y, big ? 5.5 : 4, big ? INK.sha : INK.point);
      });
      drawLabels(ctx, curves, width, height, selected, highlight);
    },
    [curves, rows, selected, highlight],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full rounded-lg"
      aria-label="The computed order of Sha for each catalogue curve on a log scale, with dashed lines at the squares 1, 4, 9 and 16; every dot lands on a line."
    />
  );
}

const D_LO = -16.5;
const D_HI = -4;

export function DistanceFromSquare({
  curves,
  rows,
  selected,
  highlight,
}: {
  curves: readonly CatalogueEntry[];
  rows: PlotRow[];
  selected: string | null;
  highlight: Set<string>;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const top = MARGIN.top;
      const bottom = height - MARGIN.bottom;
      const Y = (lg: number) => bottom - ((Math.max(D_LO, Math.min(D_HI, lg)) - D_LO) / (D_HI - D_LO)) * (bottom - top);
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, top);
      ctx.lineTo(MARGIN.left, bottom);
      ctx.lineTo(width - MARGIN.right, bottom);
      ctx.stroke();
      for (let k = -16; k <= -4; k += 2) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(MARGIN.left, Y(k));
        ctx.lineTo(width - MARGIN.right, Y(k));
        ctx.stroke();
        label(ctx, powerOfTen(k), MARGIN.left - 6, Y(k), INK.dim, 'right');
      }
      ctx.strokeStyle = INK.sha;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, Y(-6));
      ctx.lineTo(width - MARGIN.right, Y(-6));
      ctx.stroke();
      ctx.restore();
      label(ctx, 'tolerance 10⁻⁶', width - MARGIN.right - 4, Y(-6) - 9, INK.sha, 'right');
      label(ctx, 'distance from the nearest square (log scale)', MARGIN.left + 6, top - 6, INK.dim);

      const byLabel = new Map(rows.map((r) => [r.label, r.b]));
      curves.forEach((c, i) => {
        const x = columnX(i, curves.length, width);
        if (c.label === selected) {
          ctx.save();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
          ctx.fillRect(x - 9, top, 18, bottom - top);
          ctx.restore();
        }
        const b = byLabel.get(c.label);
        if (!b || !b.nearest) return;
        const lg = Math.log10(Math.max(1e-16, b.nearest.error));
        ctx.save();
        ctx.strokeStyle = INK.measured;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(x, bottom);
        ctx.lineTo(x, Y(lg));
        ctx.stroke();
        ctx.restore();
        disc(ctx, x, Y(lg), highlight.has(c.label) ? 5.5 : 4, highlight.has(c.label) ? INK.sha : INK.point);
      });
      label(ctx, 'rounding level', width - MARGIN.right - 4, Y(-16) - 8, INK.dim, 'right');
      drawLabels(ctx, curves, width, height, selected, highlight);
    },
    [curves, rows, selected, highlight],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full rounded-lg"
      aria-label="How far each computed order of Sha lies from the nearest perfect square, on a log scale: every curve is far below the tolerance of one in a million."
    />
  );
}
