'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type GridFurstenberg, MAX_GRID_M, gridFurstenberg, renWangBound, renWangBranch } from '@/lib/kakeya/cousins';
import { FONT, INK, disc, drawAxes, heat, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { fixed, grouped } from '../shared/format';

/**
 * The Ren–Wang bound min(s + t, (3s + t)/2, s + 1) over the (s, t) rectangle, with the reader's point;
 * and the grid example, lines y = (a/m)x + b/m² each meeting a grid in many points, counted exactly
 * and placed on the same chart by its dimension estimates at scale δ = 1/m².
 */

export function FurstenbergSets() {
  const [s, setS] = useState(0.5);
  const [t, setT] = useState(1.5);
  const [m, setM] = useState(8);
  const [k, setK] = useState(8);
  const [A, setA] = useState(8);
  const [B, setB] = useState(64);
  const g = useMemo(() => gridFurstenberg(m, k, A, B), [m, k, A, B]);
  const bound = renWangBound(s, t);
  const branch = renWangBranch(s, t);

  const refMap = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 1], [0, 2], { left: 40, right: 14, top: 12, bottom: 36 });
      const cols = Math.max(20, Math.floor(plot.width / 4));
      const rows = Math.max(20, Math.floor(plot.height / 4));
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const ss = (i + 0.5) / cols;
          const tt = (2 * (j + 0.5)) / rows;
          ctx.fillStyle = heat(renWangBound(ss, tt) / 2);
          ctx.fillRect(plot.x(i / cols), plot.y((2 * (j + 1)) / rows), plot.width / cols + 0.5, plot.height / rows + 0.5);
        }
      }
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1, 1.5, 2], { xLabel: 's (dimension along each line)', yLabel: 't (lines)' });
      ctx.save();
      ctx.strokeStyle = INK.text;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(plot.x(0), plot.y(0));
      ctx.lineTo(plot.x(1), plot.y(1));
      ctx.moveTo(plot.x(0), plot.y(2));
      ctx.lineTo(plot.x(1), plot.y(1));
      ctx.stroke();
      ctx.restore();
      // Plain text on the heat map: light on the dark regions, dark on the pale corner.
      ctx.save();
      ctx.font = FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = INK.text;
      ctx.fillText('s + t', plot.x(0.78), plot.y(0.35));
      ctx.fillText('(3s + t)/2', plot.x(0.42), plot.y(1.05));
      ctx.fillStyle = INK.background;
      ctx.fillText('s + 1', plot.x(0.75), plot.y(1.75));
      ctx.restore();
      if (Number.isFinite(g.sEst) && Number.isFinite(g.tEst)) {
        ctx.strokeStyle = INK.area;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(g.sEst), plot.y(Math.min(2, g.tEst)), 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
      disc(ctx, plot.x(s), plot.y(t), 6, INK.needle);
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(plot.x(s), plot.y(t), 6, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [s, t, g]
  );

  const onMap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const plot = makePlot(el.clientWidth, el.clientHeight, [0, 1], [0, 2], { left: 40, right: 14, top: 12, bottom: 36 });
    const ss = (px - plot.left) / plot.width;
    const tt = 2 * (1 - (py - plot.top) / plot.height);
    if (ss >= 0 && ss <= 1 && tt >= 0 && tt <= 2) {
      setS(Math.max(0.01, Math.round(ss * 100) / 100));
      setT(Math.round(tt * 100) / 100);
    }
  };

  const refGrid = useCanvas(
    (ctx, width, height) => {
      const height_ = (A - 1) * (k - 1) + B;
      const plot = makePlot(width, height, [-0.3, Math.max(1, k - 1) + 0.3], [-1, height_], { left: 12, right: 12, top: 12, bottom: 12 });
      ctx.save();
      ctx.globalAlpha = Math.max(0.04, Math.min(0.5, 30 / Math.max(1, g.lines)));
      ctx.strokeStyle = INK.needle;
      ctx.lineWidth = 1;
      for (let a = 0; a < A; a++) {
        for (let b = 0; b < B; b++) {
          ctx.beginPath();
          ctx.moveTo(plot.x(0), plot.y(b));
          ctx.lineTo(plot.x(k - 1), plot.y(a * (k - 1) + b));
          ctx.stroke();
        }
      }
      ctx.restore();
      const r = Math.max(1.2, Math.min(3, plot.height / height_ / 2.2));
      for (const [i, j] of g.pointList) disc(ctx, plot.x(i), plot.y(j), r, INK.area);
    },
    [g, A, B, k]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <canvas
            ref={refMap}
            onClick={onMap}
            className="h-[320px] w-full cursor-crosshair rounded"
            role="img"
            aria-label="Heat map of the Ren–Wang lower bound over s from 0 to 1 and t from 0 to 2, with the three regions marked, the chosen point in fuchsia and the grid example's estimate circled in sky blue"
          />
          <canvas
            ref={refGrid}
            className="h-[320px] w-full rounded"
            role="img"
            aria-label="The grid example: fuchsia lines, each passing through several of the sky-blue grid points, with the vertical axis compressed"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(bound, 3)} label={`bound at (${fixed(s, 2)}, ${fixed(t, 2)}): ${branch}`} tone="fuchsia" />
          <DemoStat value={grouped(g.lines)} label={`lines, ${g.perLine} points on each`} tone="fuchsia" />
          <DemoStat value={grouped(g.points)} label={`points in all (not ${grouped(g.lines * g.perLine)})`} tone="cyan" />
          <DemoStat value={grouped(g.richest)} label="most lines through one point" />
          <DemoStat value={fixed(g.sEst, 3)} label="s ≈ log(points per line) / log(1/δ)" tone="cyan" />
          <DemoStat value={fixed(g.tEst, 3)} label="t ≈ log(lines) / log(1/δ)" tone="cyan" />
          <DemoStat value={fixed(g.dimEst, 3)} label="dimension ≈ log(points) / log(1/δ)" tone="cyan" />
          <DemoStat value={fixed(renWangBound(g.sEst, g.tEst), 3)} label="Ren–Wang bound there" tone="fuchsia" />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="s" min={0.01} max={1} step={0.01} value={s} displayValue={fixed(s, 2)} onValueChange={setS} />
          <LabeledSlider label="t" min={0} max={2} step={0.01} value={t} displayValue={fixed(t, 2)} onValueChange={setT} />
          <LabeledSlider
            label="Grid scale m (δ = 1/m²)"
            min={3}
            max={MAX_GRID_M}
            value={m}
            onValueChange={(v) => {
              setM(v);
              setK(Math.min(k, v));
              setA(Math.min(A, v));
              setB(Math.min(B, v * v));
            }}
          />
          <LabeledSlider label="Points per line" min={2} max={m} value={Math.min(k, m)} onValueChange={setK} />
          <LabeledSlider label="Slopes a/m, a < A" min={1} max={m} value={Math.min(A, m)} displayValue={`A = ${Math.min(A, m)}`} onValueChange={setA} />
          <LabeledSlider label="Intercepts b/m², b < B" min={1} max={m * m} value={Math.min(B, m * m)} displayValue={`B = ${Math.min(B, m * m)}`} onValueChange={setB} />
        </div>
        <Legend>
          <Key colour={INK.needle}>your (s, t), and the lines</Key>
          <Key colour={INK.area}>the grid example: its points, and its estimated (s, t)</Key>
        </Legend>
        <FurstenbergCallout g={g} m={m} />
        <DemoNote>
          The lines are y = (a/m)x + b/m² for 0 ≤ a &lt; A and 0 ≤ b &lt; B, and on each we keep the points with x = i/m for i below the chosen count. All of these
          lie on the grid (i/m, j/m²), whose points are δ-separated at δ = 1/m², so counts at that scale give dimension estimates. The point set is formed exactly
          and every line is checked against it. The map&rsquo;s heat scale runs from 0 (dark) to 2 (pale).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FurstenbergCallout({ g, m }: { g: GridFurstenberg; m: number }) {
  const b = renWangBound(g.sEst, g.tEst);
  const sharp = g.perLine === m && g.lines === m ** 3;
  if (sharp) {
    return (
      <DemoCallout tone="fuchsia">
        {grouped(g.lines)} lines, each through {g.perLine} points, use only {grouped(g.points)} points between them, not {grouped(g.lines * g.perLine)}: on average
        each point lies on {grouped(Math.round(g.incidences / g.points))} of the lines. At scale δ = 1/{m * m} this is s ≈ {fixed(g.sEst, 2)} and t ≈{' '}
        {fixed(g.tEst, 2)}, and the set has dimension about {fixed(g.dimEst, 2)}, just above the Ren–Wang bound {fixed(b, 2)} (the excess is the factor 2 in the
        point count, which fades as m grows). In the limit the dimension meets the bound, so grids like this one show it cannot be improved at (1/2, 3/2).
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      With these choices the {grouped(g.lines)} lines use {grouped(g.points)} points; estimated s ≈ {fixed(g.sEst, 2)}, t ≈ {fixed(g.tEst, 2)}, dimension ≈{' '}
      {fixed(g.dimEst, 2)}, against the bound {fixed(b, 2)}. The configuration always satisfies the bound, as the theorem says it must; it is tightest with every
      slope, every intercept and m points per line.
    </DemoCallout>
  );
}
