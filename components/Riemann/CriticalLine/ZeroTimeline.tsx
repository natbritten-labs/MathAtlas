'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { HIGH_ZERO_COMPUTATIONS, ZERO_COMPUTATIONS, type ZeroComputation } from '@/lib/rh/riemann-siegel';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, powerOfTen } from './shared';

/**
 * The record number of zeros computed, against the year, on a logarithmic
 * axis: from Riemann's handful to ten trillion. Tap a point for the details.
 */

const ENTRIES: ZeroComputation[] = [...ZERO_COMPUTATIONS, ...HIGH_ZERO_COMPUTATIONS];
const YEARS: [number, number] = [1850, 2030];
const LOGS: [number, number] = [0, 14];
const MARGIN = { left: 46, right: 14, top: 18, bottom: 36 };

const KIND_COLOUR: Record<ZeroComputation['kind'], string> = {
  early: INK.dim,
  verified: INK.smooth,
  rigorous: INK.proved,
  unpublished: INK.open,
  high: INK.zero,
};

const KIND_WORDS: Record<ZeroComputation['kind'], string> = {
  early: 'Unpublished hand calculation',
  verified: 'Published verification: every zero up to a height, with the count checked',
  rigorous: 'Rigorous verification with interval arithmetic',
  unpublished: 'Announced, not published in a journal',
  high: 'Zeros far up the line, not a verification from the bottom',
};

export function ZeroTimeline() {
  const [selected, setSelected] = useState(ENTRIES.findIndex((entry) => entry.year === 1953));
  const entry = ENTRIES[selected];

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, YEARS, LOGS, MARGIN);
      drawAxes(ctx, plot, width < 420 ? [1850, 1900, 1950, 2000] : [1850, 1875, 1900, 1925, 1950, 1975, 2000, 2025], [0, 2, 4, 6, 8, 10, 12, 14], {
        xLabel: 'year',
        fmtX: (v) => String(v),
        fmtY: (v) => (v === 0 ? '1' : powerOfTen(v)),
      });
      // The record from the bottom, as a staircase.
      const stairs: [number, number][] = [];
      for (const e of ZERO_COMPUTATIONS) {
        const y = Math.log10(e.count);
        if (stairs.length) stairs.push([e.year, stairs[stairs.length - 1][1]]);
        stairs.push([e.year, y]);
      }
      stairs.push([2026, stairs[stairs.length - 1][1]]);
      drawCurve(ctx, plot, stairs, INK.smoothSoft, 1.5);
      // Electronic computers arrive.
      drawCurve(ctx, plot, [[1950, 0], [1950, 14]], INK.grid, 1.5, [3, 4]);
      label(ctx, 'by hand', plot.x(1950) - 6, plot.top + plot.height - 10, INK.dim, 'right');
      label(ctx, 'by machine', plot.x(1950) + 6, plot.top + plot.height - 10, INK.dim);

      ENTRIES.forEach((e, i) => {
        const x = plot.x(e.year);
        const y = plot.y(Math.log10(e.count));
        const colour = KIND_COLOUR[e.kind];
        if (i === selected) disc(ctx, x, y, 10, INK.accentSoft);
        if (e.kind === 'high') {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.moveTo(x, y - 6);
          ctx.lineTo(x + 6, y);
          ctx.lineTo(x, y + 6);
          ctx.lineTo(x - 6, y);
          ctx.closePath();
          ctx.fill();
        } else if (e.kind === 'unpublished' || e.kind === 'early') {
          disc(ctx, x, y, 5, INK.background);
          ctx.strokeStyle = colour;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, 2 * Math.PI);
          ctx.stroke();
        } else {
          disc(ctx, x, y, e.kind === 'rigorous' ? 6 : 4.5, colour);
        }
      });
      const sx = plot.x(entry.year);
      const sy = plot.y(Math.log10(entry.count));
      const left = sx > plot.left + plot.width * 0.6;
      label(ctx, `${entry.year}: ${entry.countLabel}`, sx + (left ? -13 : 13), sy - 13, INK.text, left ? 'right' : 'left');
      label(ctx, 'zeros computed', plot.left + 4, 9, INK.dim);
    },
    [selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, YEARS, LOGS, MARGIN);
    let best = selected;
    let bestDistance = Infinity;
    ENTRIES.forEach((item, i) => {
      const d = Math.hypot(plot.x(item.year) - px, plot.y(Math.log10(item.count)) - py);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    });
    setSelected(best);
  };

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[300px] w-full cursor-pointer"
          role="img"
          aria-label={`Number of zeros of zeta computed against the year, on a logarithmic axis, from Riemann in 1859 to Platt and Trudgian in 2021. Selected: ${entry.who}, ${entry.year}, ${entry.countLabel} zeros.`}
          onPointerDown={pick}
        />
      </div>
      <div className="space-y-3 border-t p-4">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSelected((i) => (i + ENTRIES.length - 1) % ENTRIES.length)} aria-label="Previous computation">
            ← Earlier
          </ActionButton>
          <ActionButton onClick={() => setSelected((i) => (i + 1) % ENTRIES.length)} aria-label="Next computation">
            Later →
          </ActionButton>
          <span className="text-xs text-muted-foreground">or tap a point on the chart</span>
        </div>
        <div className="rounded-lg border p-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="font-semibold text-foreground">
              {entry.year} · {entry.who}
            </span>
            <span className="font-mono text-foreground">{entry.countLabel} zeros</span>
          </div>
          <div className="mt-1 text-xs" style={{ color: KIND_COLOUR[entry.kind] }}>
            {KIND_WORDS[entry.kind]}
          </div>
          <p className="mt-2 text-muted-foreground">
            {entry.how}. {entry.note}{' '}
            <a href={entry.source} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
              Source
            </a>
          </p>
        </div>
        <Legend>
          <Key colour={INK.smooth}>published verification from the bottom</Key>
          <Key colour={INK.proved}>rigorous, with interval arithmetic</Key>
          <Key colour={INK.open} dashed>
            announced but unpublished (open circles)
          </Key>
          <Key colour={INK.zero}>zeros far up the line (diamonds)</Key>
        </Legend>
      </div>
    </div>
  );
}
