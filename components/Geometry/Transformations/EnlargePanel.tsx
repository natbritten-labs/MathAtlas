'use client';

import React, { useEffect, useState } from 'react';
import { type Vec, dilation, dist, perimeter, polygonArea, vec } from '@/lib/geometry/core';
import { mapPoints } from '@/lib/geometry/isometries';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { clampTo, fmt, inset } from './shared';

/** Enlarge a triangle by a factor k from a centre you drag; k may be negative, a fraction, or zero. */

type Id = 'O' | 'A' | 'B' | 'C';
const NAMES: Exclude<Id, 'O'>[] = ['A', 'B', 'C'];
const BASE: View = { xMin: -5, xMax: 5, yMin: -3.5, yMax: 3.5 };
const SAFE = inset(BASE);
const INITIAL: Record<Id, Vec> = { O: vec(-2.6, -1.6), A: vec(-1.6, -1.1), B: vec(-0.2, -1.2), C: vec(-1.0, 0.4) };

/** The smallest view, at least BASE in size, holding every point with a margin. */
function fit(points: readonly Vec[]): View {
  const xs = points.map((p) => p.x).filter(Number.isFinite);
  const ys = points.map((p) => p.y).filter(Number.isFinite);
  const m = 0.9;
  let v: View = { xMin: Math.min(...xs) - m, xMax: Math.max(...xs) + m, yMin: Math.min(...ys) - m, yMax: Math.max(...ys) + m };
  const cx = (v.xMin + v.xMax) / 2;
  const cy = (v.yMin + v.yMax) / 2;
  const w = Math.max(v.xMax - v.xMin, BASE.xMax - BASE.xMin);
  const h = Math.max(v.yMax - v.yMin, BASE.yMax - BASE.yMin);
  v = { xMin: cx - w / 2, xMax: cx + w / 2, yMin: cy - h / 2, yMax: cy + h / 2 };
  return v;
}

export function EnlargePanel() {
  const [k, setKRaw] = useState(2);
  const setK = (v: number) => setKRaw(Math.round(v * 100) / 100);
  const [view, setView] = useState<View>(BASE);

  const { ref, points, active, bind } = useBoard<Id>({
    view,
    initial: INITIAL,
    constrain: (_id, p) => clampTo(p, SAFE),
    draw: (b, pts) => {
      const tri = NAMES.map((n) => pts[n]);
      const image = mapPoints(dilation(k, pts.O), tri);
      b.grid(1);
      tri.forEach((p) => b.line(pts.O, p, { colour: INK.construct, width: 1, dash: [3, 5] }));
      if (Math.abs(k) > 1e-9) b.polygon(image, { colour: INK.other, width: 2.25, fill: INK.otherSoft });
      b.polygon(tri, { colour: INK.measured, width: 2, fill: 'rgba(203, 213, 225, 0.14)' });
      image.forEach((p, i) => {
        b.point(p, INK.other, 4);
        if (Math.abs(k) > 1e-9) b.text(p, `${NAMES[i]}′`, { colour: INK.other, dx: 8, dy: 14 });
      });
      NAMES.forEach((n) => b.handle(pts[n], n));
      b.handle(pts.O, 'O', INK.result);
    },
    deps: [k, view],
  });

  // The view zooms to fit the figure and its image between drags, and holds still during one.
  useEffect(() => {
    if (active) return;
    const tri = NAMES.map((n) => points[n]);
    const next = fit([points.O, ...tri, ...mapPoints(dilation(k, points.O), tri)]);
    setView((old) =>
      Math.abs(old.xMin - next.xMin) + Math.abs(old.xMax - next.xMax) + Math.abs(old.yMin - next.yMin) + Math.abs(old.yMax - next.yMax) > 1e-6 ? next : old,
    );
  }, [points, k, active]);

  const tri = NAMES.map((n) => points[n]);
  const image = mapPoints(dilation(k, points.O), tri);
  const ab = dist(tri[0], tri[1]);
  const ab2 = dist(image[0], image[1]);
  const area = Math.abs(polygonArea(tri));
  const area2 = Math.abs(polygonArea(image));
  const p0 = perimeter(tri);
  const p1 = perimeter(image);
  const hasArea = area > 1e-6;

  let story: React.ReactNode;
  if (Math.abs(k) < 1e-9) story = <>k = 0 crushes the whole triangle onto the centre O: every length becomes 0 and so does the area.</>;
  else if (Math.abs(k - 1) < 1e-9) story = <>k = 1 leaves every point where it is.</>;
  else if (k > 1) story = <>k &gt; 1 enlarges: each point moves k times as far from O, along its own line.</>;
  else if (k > 0) story = <>0 &lt; k &lt; 1 shrinks the triangle towards O.</>;
  else if (Math.abs(k + 1) < 1e-9) story = <>k = −1 sends each point to the same distance on the other side of O: a half-turn, with the triangle the same size.</>;
  else story = <>A negative k sends each point through O to the other side, so the image is upside down: a half-turn and an enlargement by |k| = {fmt(Math.abs(k))}.</>;

  return (
    <>
      <ViewCanvas canvasRef={ref} bind={bind} k={k} />
      <DemoControls>
        <LabeledSlider label="Scale factor, k" value={k} displayValue={fmt(k)} min={-3} max={3} step={0.05} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${fmt(ab)} → ${fmt(ab2)}`} label="side AB → A′B′, units" />
          <DemoStat value={ab > 1e-9 ? `× ${fmt(ab2 / ab)}` : '—'} label="length ratio (measured)" />
          <DemoStat value={`× ${fmt(Math.abs(k))}`} label="|k| (predicted)" tone="teal" />
          <DemoStat value={hasArea ? `× ${fmt(area2 / area)}` : '—'} label="area ratio (measured)" tone="amber" />
          <DemoStat value={`× ${fmt(k * k)}`} label="k^2 (predicted)" tone="teal" />
        </div>
        <DemoCallout>
          {story}{' '}
          {hasArea
            ? `Perimeter ${fmt(p0)} → ${fmt(p1)} units; area ${fmt(area)} → ${fmt(area2)} square units.`
            : 'The corners are in a line, so the triangle has no area to compare: drag one away.'}
          {k < 0 && hasArea && ' The area ratio is k², which is positive: squaring a negative number makes it positive.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.result}>centre O</Key>
          <Key colour={INK.handle}>corners you drag</Key>
          <Key colour={INK.measured}>the triangle</Key>
          <Key colour={INK.other}>its image</Key>
          <Key colour={INK.construct} dashed>
            lines from O
          </Key>
        </Legend>
        <DemoNote>
          Each image point P′ lies on the line OP with OP′ = k × OP, measured on the far side of O when k is negative. Lengths and areas are measured from the corners (areas by the shoelace formula); the teal values are the predictions. The picture zooms out to fit when the image grows.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** The canvas, kept separate so its aria-label can follow k. */
function ViewCanvas({ canvasRef, bind, k }: { canvasRef: React.Ref<HTMLCanvasElement>; bind: object; k: number }) {
  return (
    <canvas
      ref={canvasRef}
      {...bind}
      className="h-[380px] w-full touch-none"
      aria-label={`A triangle and its enlargement by a factor of ${fmt(k)} from a centre O. Drag O or the corners, or focus the picture and use the arrow keys, with Space to pick the next point.`}
    />
  );
}
