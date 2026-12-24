'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fitLine } from '@/lib/fractals/dimension';
import { randomDiscs } from '@/lib/fractals/random';
import { CanvasBox, DemoCallout, INK, Key, Legend, clamp, disc, drawAxes, drawCurve, makePlot, useCanvas } from '../shared/kit';

const FINE = 1024;

/** Which cells of a fine grid touch a disc, then how many boxes of 1, 2, 4, … cells hold one. */
export function boxCounts(discs: ReturnType<typeof randomDiscs>): { size: number; count: number }[] {
  let cells = new Uint8Array(FINE * FINE);
  for (const { x, y, r } of discs) {
    const at = (v: number) => clamp(Math.floor(v * FINE), 0, FINE - 1);
    for (let j = at(y - r); j <= at(y + r); j++) for (let i = at(x - r); i <= at(x + r); i++) {
      // Distance from the disc's centre to the nearest point of the cell.
      const dx = Math.max(0, Math.abs((i + 0.5) / FINE - x) - 0.5 / FINE);
      const dy = Math.max(0, Math.abs((j + 0.5) / FINE - y) - 0.5 / FINE);
      if (dx * dx + dy * dy <= r * r) cells[j * FINE + i] = 1;
    }
  }
  const out: { size: number; count: number }[] = [];
  for (let n = FINE; n >= 4; n /= 2) {
    out.push({ size: 1 / n, count: cells.reduce((s, v) => s + v, 0) });
    const half = new Uint8Array((n * n) / 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (cells[j * n + i]) half[(j >> 1) * (n / 2) + (i >> 1)] = 1;
    cells = half;
  }
  return out;
}

/** Discs thrown down at random have no fractal structure, and a careless fit finds a dimension all the same. */
export function NarrowRange() {
  const [cover, setCover] = useState(8);
  const [seed, setSeed] = useState(1);
  const [from, setFrom] = useState(3);
  const [to, setTo] = useState(6);
  const discs = useMemo(() => randomDiscs(400, cover / 100, seed), [cover, seed]);
  const counts = useMemo(() => boxCounts(discs), [discs]);
  const pts = counts.map(({ size, count }): [number, number] => [Math.log10(size), Math.log10(count)]);
  const [a, b] = [Math.min(from, to - 1), to];
  const used = pts.slice(a, b + 1);
  const fit = fitLine(used.map((p) => p[0]), used.map((p) => p[1]));
  const decades = used[used.length - 1][0] - used[0][0];
  const whole = a === 0 && b === counts.length - 1;

  const picture = useCanvas((ctx, w, h) => {
    const side = Math.min(w, h) - 12;
    const [x0, y0] = [(w - side) / 2, (h - side) / 2];
    ctx.strokeStyle = INK.axis;
    ctx.strokeRect(x0, y0, side, side);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, side, side);
    ctx.clip();
    for (const d of discs) disc(ctx, x0 + d.x * side, y0 + d.y * side, Math.max(0.7, d.r * side), INK.shape);
    ctx.restore();
  }, [discs]);
  const chart = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [-3.2, -0.4], [0.5, 5.6], { left: 48, right: 12, top: 26, bottom: 40 });
    drawAxes(ctx, plot, [-3, -2, -1], [1, 2, 3, 4, 5], { fmtX: (v) => `10^{−${-v}}`, fmtY: (v) => `10^{${v}}`, xLabel: 'side of a box' });
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('boxes that touch a disc', 8, 15);
    if (fit) drawCurve(ctx, plot, [used[0][0] - 0.15, used[used.length - 1][0] + 0.15].map((x): [number, number] => [x, fit.intercept + fit.slope * x]), INK.point, 2.5);
    pts.forEach(([x, y], k) => disc(ctx, plot.x(x), plot.y(y), k >= a && k <= b ? 5 : 3.5, k >= a && k <= b ? INK.shape : INK.muted));
  }, [counts, a, b]);

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <CanvasBox><canvas ref={picture} className="block h-72 w-full" role="img" aria-label="400 discs at random places" /></CanvasBox>
        <CanvasBox className="border-t sm:border-l sm:border-t-0"><canvas ref={chart} className="block h-72 w-full" role="img" aria-label="Box counts of the discs" /></CanvasBox>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.shape} dot>sizes used for the fit</Key>
          <Key colour={INK.muted} dot>sizes left out</Key>
          <Key colour={INK.point}>fitted line</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Smallest box used" displayValue={`1/${1 / counts[a].size}`} value={a} min={0} max={counts.length - 2} onValueChange={(v) => (setFrom(v), setTo(Math.max(to, v + 1)))} />
          <LabeledSlider label="Largest box used" displayValue={`1/${1 / counts[b].size}`} value={b} min={1} max={counts.length - 1} onValueChange={(v) => (setTo(v), setFrom(Math.min(from, v - 1)))} />
          <LabeledSlider label="Area of all the discs together" displayValue={`${cover}%`} value={cover} min={1} max={20} onValueChange={setCover} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setCover(8), setFrom(3), setTo(6))}>A tempting range</ActionButton>
          <ActionButton onClick={() => (setFrom(0), setTo(counts.length - 1))}>All sizes</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New discs</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fit ? Math.abs(fit.slope).toFixed(2) : '—'} label="“dimension” fitted" tone="amber" />
          <DemoStat value={fit ? fit.r2.toFixed(3) : '—'} label="R², 1 is a perfect line" />
          <DemoStat value={decades.toFixed(1)} label="powers of ten covered" />
        </div>
        <DemoCallout>
          {whole
            ? 'Over all sizes the dots bend. Small boxes see solid discs and large boxes see a full square, so the slope climbs towards 2 at both ends. It sags in between, where the size of a box is near the gap between discs. R² hardly notices: judge a fit by looking at the dots.'
            : decades < 1 && fit && fit.r2 > 0.995
              ? `Over ${decades.toFixed(1)} powers of ten the fit looks excellent, and the answer is not a whole number. It would pass for a fractal. These are discs of one size at random places, with no structure at any scale.`
              : 'Look at how the dots lie about the line: above it at the ends, below it in the middle. That bend is how a false fractal shows itself. In a real power law, extra sizes keep falling on the line.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
