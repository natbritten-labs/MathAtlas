'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import type { Point } from '@/lib/kakeya/geometry';
import { countCoveredDirections, coverSegment, defaultAlpha, hullArea, twoTreeCover } from '@/lib/kakeya/besicovitch';
import { INK, disc, label, makeView, pointerPos, segment, tracePolygon, useCanvas } from '../shared/canvas';
import { degrees, fixed, percent } from '../shared/format';
import { useUnionArea } from './useUnionArea';

/**
 * One tree covers a 90° fan of directions. A second tree turned a quarter turn covers the other
 * 90°, and a segment does not care which way round it points, so the pair holds a unit segment in
 * every direction of the plane. Move the second tree to make the pair overlap and the exact union
 * area falls further.
 */

const CHECK = 1440;

export function FullCover() {
  const [k, setK] = useState(6);
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  const [dir, setDir] = useState(30);

  const alpha = defaultAlpha(k);
  const cover = useMemo(() => twoTreeCover(k, alpha, [dx, dy]), [k, alpha, dx, dy]);
  const single = useMemo(() => cover.copies[0], [cover]);
  const union = useUnionArea(cover.triangles);
  const one = useUnionArea(single);
  const covered = useMemo(() => countCoveredDirections(cover, CHECK), [cover]);
  const angle = (dir * Math.PI) / 180;
  const hit = coverSegment(cover, angle);

  const ref = useCanvas(
    (ctx, w, h) => {
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const t of cover.triangles)
        for (const [x, y] of t) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
      const view = makeView(w, h, [x0 - 0.05, x1 + 0.05], [y0 - 0.05, y1 + 0.05], 10);
      const alphaFill = k >= 7 ? 0.1 : 0.18;
      cover.copies.forEach((copy, c) => {
        ctx.fillStyle = c === 0 ? `rgba(56, 189, 248, ${alphaFill})` : `rgba(226, 232, 240, ${alphaFill * 0.8})`;
        for (const t of copy) {
          tracePolygon(ctx, view, t);
          ctx.fill();
        }
      });
      if (hit) segment(ctx, view, hit.segment[0], hit.segment[1], INK.needle, 3);
    },
    [cover, hit, k]
  );

  const dialRef = useCanvas(
    (ctx, w, h) => {
      const r = Math.min(w, h) / 2 - 18;
      const cx = w / 2;
      const cy = h / 2;
      // Each direction θ of a line appears twice on the dial, at θ and θ + 180°.
      const bins = 360;
      for (let i = 0; i < bins; i++) {
        const a0 = (2 * Math.PI * i) / bins;
        const a1 = (2 * Math.PI * (i + 1)) / bins;
        const mid = (a0 + a1) / 2;
        const got = coverSegment(cover, mid);
        ctx.strokeStyle = got ? (got.copy === 0 ? INK.area : INK.text) : INK.gap;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -a1, -a0);
        ctx.stroke();
      }
      const view = { x: (v: number) => cx + v * (r - 10), y: (v: number) => cy - v * (r - 10) };
      const p: Point = [Math.cos(angle), Math.sin(angle)];
      ctx.strokeStyle = INK.needle;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(view.x(-p[0]), view.y(-p[1]));
      ctx.lineTo(view.x(p[0]), view.y(p[1]));
      ctx.stroke();
      disc(ctx, view.x(p[0]), view.y(p[1]), 5, INK.needle);
      label(ctx, degrees(angle, 0), cx, cy + 14, INK.text, 'center');
    },
    [cover, angle]
  );

  const onDial = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const a = Math.atan2(rect.height / 2 - py, px - rect.width / 2);
    if (!Number.isFinite(a)) return;
    let d = Math.round((a * 180) / Math.PI);
    d = ((d % 180) + 180) % 180;
    setDir(d);
  };

  const pair = union.area;
  const sum = 2 * one.area;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label="Two Perron trees, the first in blue and the second, turned a quarter turn, in white, with the unit segment in the chosen direction in fuchsia"
        />
        <canvas
          ref={dialRef}
          className="mx-auto h-[200px] w-[200px] max-w-full touch-none rounded"
          role="img"
          aria-label="A direction dial: blue where the first tree holds the direction, white where the second does; drag to choose a direction"
          onPointerDown={onDial}
          onPointerMove={onDial}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
        <DemoStat value={union.done ? fixed(pair, 4) : `${percent(union.progress, 0)}…`} label="exact area of the pair" tone="cyan" />
        <DemoStat value={one.done ? fixed(sum, 4) : '…'} label="two trees counted separately" />
        <DemoStat value={fixed(hullArea(cover.triangles), 3)} label="convex hull of the pair" />
        <DemoStat value={`${covered}/${CHECK}`} label="directions of the plane with a unit segment" tone={covered === CHECK ? 'emerald' : 'rose'} />
      </div>
      <DemoControls>
        <LabeledSlider label="Depth of each tree" min={0} max={8} value={k} onValueChange={setK} />
        <LabeledSlider label="Move the second tree across" min={-1.2} max={1.2} step={0.02} value={dx} displayValue={fixed(dx, 2)} onValueChange={setDx} />
        <LabeledSlider label="Move the second tree up" min={-1.2} max={1.2} step={0.02} value={dy} displayValue={fixed(dy, 2)} onValueChange={setDy} />
        <LabeledSlider label="Direction" min={0} max={179} value={dir} displayValue={degrees(angle, 0)} onValueChange={setDir} />
        <Legend>
          <Key colour={INK.area}>first tree: 45° to 135°</Key>
          <Key colour={INK.text}>second tree: 135° to 225°</Key>
          <Key colour={INK.needle}>unit segment in the chosen direction</Key>
        </Legend>
        <CoverCallout pair={pair} sum={sum} done={union.done && one.done} covered={covered} k={k} />
        <DemoNote>
          Both trees use α = {alpha.toFixed(3)}, the value that minimises the textbook bound at this depth. The second is the first turned 90° about the middle of
          its bounding box and then moved by the sliders. The coverage check takes {CHECK} directions spread over 180° and, for each, confirms that both ends of a unit
          segment in that direction lie in one triangle. The area is the exact area of the union of all the triangles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CoverCallout({ pair, sum, done, covered, k }: { pair: number; sum: number; done: boolean; covered: number; k: number }) {
  if (!done) return <DemoCallout>Computing exact areas…</DemoCallout>;
  const saved = sum > 0 ? 1 - pair / sum : 0;
  if (covered < CHECK) return <DemoCallout tone="rose">Some directions are missing, which should not happen. Please report it.</DemoCallout>;
  if (saved < 0.02) {
    return (
      <DemoCallout>
        Every direction of the plane is held, in area {fixed(pair, 4)}. The two trees barely overlap, so the pair costs about as much as both trees. Slide the
        second tree onto the first.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Every direction of the plane is held, in area {fixed(pair, 4)}: the overlap saves {percent(saved, 0)} on the two trees counted separately. Depth {k}
      {k < 8 ? ' can go deeper, and every extra level shrinks both trees.' : ' is as deep as this demo goes; a deeper tree shrinks further, and the area has no floor above zero.'}
    </DemoCallout>
  );
}
