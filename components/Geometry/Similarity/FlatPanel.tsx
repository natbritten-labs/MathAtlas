'use client';

import React, { useState } from 'react';
import { type Vec, DEG, add, isSimplePolygon, perimeter, polygonArea, rotate, vec } from '@/lib/geometry/core';
import { enlarge } from '@/lib/geometry/congruence';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, makeBoard, useBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { clampTo, fmt, inset } from './shared';

/** Enlarge a flat figure by k from a centre you drag, and compare perimeters and areas. */

type Preset = 'triangle' | 'square' | 'leaf';
const PRESETS: { value: Preset; label: string }[] = [
  { value: 'triangle', label: 'Triangle' },
  { value: 'square', label: 'Square' },
  { value: 'leaf', label: 'Leaf' },
];

const VIEW: View = { xMin: -6.2, xMax: 6.2, yMin: -4, yMax: 4.2 };
const SAFE = inset(VIEW);
const CENTRE = vec(-4.6, -2.9);

/** A leaf outline: two arcs meeting at a point, length 1.7, tilted 45°, starting near the centre of enlargement. */
const LEAF: Vec[] = (() => {
  const n = 14;
  const upper = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return vec(1.7 * t, 0.42 * Math.sin(Math.PI * t) * (1 - 0.25 * t));
  });
  const lower = upper.slice(1, -1).reverse().map((p) => vec(p.x, -p.y * 0.8));
  return [...upper, ...lower].map((p) => add(rotate(p, 45 * DEG), vec(-4.05, -2.45)));
})();

const SHAPES: Record<Preset, Vec[]> = {
  triangle: [vec(-4.2, -2.5), vec(-2.8, -2.3), vec(-3.7, -1.1)],
  square: [vec(-4.1, -2.4), vec(-3.0, -2.4), vec(-3.0, -1.3), vec(-4.1, -1.3)],
  leaf: LEAF,
};

/** Fill the inside of a polygon with grid lines `step` apart, lined up on `origin`. */
function tile(b: Board, poly: readonly Vec[], origin: Vec, step: number, colour: string) {
  if (poly.length < 3 || !(step > 0)) return;
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  if ((x1 - x0) / step > 200 || (y1 - y0) / step > 200) return;
  const ctx = b.ctx;
  ctx.save();
  ctx.beginPath();
  poly.forEach((p, i) => (i === 0 ? ctx.moveTo(...b.toScreen(p)) : ctx.lineTo(...b.toScreen(p))));
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = Math.ceil((x0 - origin.x) / step); origin.x + i * step <= x1; i++) {
    const [sx] = b.toScreen(vec(origin.x + i * step, 0));
    const [, top] = b.toScreen(vec(0, y1));
    const [, bottom] = b.toScreen(vec(0, y0));
    ctx.moveTo(sx, top);
    ctx.lineTo(sx, bottom);
  }
  for (let j = Math.ceil((y0 - origin.y) / step); origin.y + j * step <= y1; j++) {
    const [, sy] = b.toScreen(vec(0, origin.y + j * step));
    const [left] = b.toScreen(vec(x0, 0));
    const [right] = b.toScreen(vec(x1, 0));
    ctx.moveTo(left, sy);
    ctx.lineTo(right, sy);
  }
  ctx.stroke();
  ctx.restore();
}

export function FlatPanel() {
  const [preset, setPreset] = useState<Preset>('square');
  const [k, setK] = useState(2);
  const [tiles, setTiles] = useState(true);
  return <FlatBoard key={preset} preset={preset} setPreset={setPreset} k={k} setK={setK} tiles={tiles} setTiles={setTiles} />;
}

function FlatBoard({
  preset,
  setPreset,
  k,
  setK,
  tiles,
  setTiles,
}: {
  preset: Preset;
  setPreset: (p: Preset) => void;
  k: number;
  setK: (k: number) => void;
  tiles: boolean;
  setTiles: (t: boolean) => void;
}) {
  const shape = SHAPES[preset];
  const movable = preset !== 'leaf';
  const initial: Record<string, Vec> = { O: CENTRE };
  if (movable) shape.forEach((p, i) => (initial[`P${i}`] = p));
  const ids = movable ? shape.map((_, i) => `P${i}`) : [];

  const { ref, points, bind } = useBoard<string>({
    view: VIEW,
    initial,
    constrain: (_id, p) => clampTo(p, SAFE),
    draw: (b, pts) => {
      const figure = movable ? ids.map((id) => pts[id]) : shape;
      const image = enlarge(figure, k, pts.O);
      b.grid(1);
      // Rays from the centre through each corner (a few, for the leaf) to its image.
      const step = Math.max(1, Math.floor(figure.length / 4));
      figure.forEach((p, i) => {
        if (i % step === 0) b.segment(pts.O, k >= 1 ? image[i] : p, { colour: INK.construct, width: 1, dash: [3, 4] });
      });
      b.polygon(image, { colour: INK.other, width: 2, fill: INK.otherSoft });
      b.polygon(figure, { colour: INK.measured, width: 2, fill: 'rgba(203, 213, 225, 0.12)' });
      if (tiles) {
        const s = 0.25;
        tile(b, figure, pts.O, s, 'rgba(203, 213, 225, 0.4)');
        tile(b, image, pts.O, s * k, 'rgba(163, 230, 53, 0.4)');
      }
      b.handle(pts.O, 'centre');
      for (const id of ids) b.handle(pts[id]);
    },
    deps: [k, tiles],
  });

  const figure = movable ? ids.map((id) => points[id]) : shape;
  const image = enlarge(figure, k, points.O);
  const p0 = perimeter(figure);
  const p1 = perimeter(image);
  const simple = isSimplePolygon(figure);
  const a0 = Math.abs(polygonArea(figure));
  const a1 = Math.abs(polygonArea(image));
  const hasArea = simple && a0 > 1e-6;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label={`A ${preset} and its enlargement by a factor of ${fmt(k)} from a centre. Drag the centre${movable ? ' or the corners of the figure' : ''}, or focus the picture and use the arrow keys, with Space to pick the next point.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup options={PRESETS} value={preset} onValueChange={setPreset} aria-label="Figure" />
          <ToggleButton pressed={tiles} onPressedChange={setTiles}>
            Cut into small squares
          </ToggleButton>
        </div>
        <LabeledSlider label="Scale factor, k" value={k} displayValue={`× ${fmt(k)}`} min={0.25} max={4} step={0.05} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fmt(k)} label="scale factor k" />
          <DemoStat value={`${fmt(p0)} → ${fmt(p1)}`} label="perimeter, units" />
          <DemoStat value={`× ${fmt(p1 / p0)}`} label="perimeter ratio (measured)" tone="emerald" />
          <DemoStat value={hasArea ? `× ${fmt(a1 / a0)}` : '—'} label="area ratio (measured)" tone="amber" />
          <DemoStat value={`× ${fmt(k * k)}`} label="k^2 (predicted)" tone="teal" />
        </div>
        <DemoCallout>
          {hasArea ? (
            <>
              Area goes from {fmt(a0)} to {fmt(a1)} square units. Every length is multiplied by {fmt(k)}, but area by {fmt(k)} × {fmt(k)} = {fmt(k * k)}:
              {tiles ? ' each small square has become a square k times as wide, which holds k² of the old ones.' : ' turn on the small squares to see why.'}
              {k > 1.99 && k < 2.01 && ' Double the lengths, and the area is four times as big.'}
            </>
          ) : (
            <>The outline crosses itself or has no area, so there is no area to compare: drag a corner back.</>
          )}
        </DemoCallout>
        <WhyKSquared k={k} />
        <Legend>
          <Key colour={INK.handle}>points you drag</Key>
          <Key colour={INK.measured}>the figure</Key>
          <Key colour={INK.other}>its enlargement</Key>
          <Key colour={INK.construct} dashed>
            lines from the centre
          </Key>
        </Legend>
        <DemoNote>
          Each point of the enlargement is k times as far from the centre as the point it came from, along the same line. The perimeters and areas are measured from the corners (areas by the shoelace formula); the teal k² is the prediction.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** A square of side 1 beside a square of side k, ruled into unit squares. */
function WhyKSquared({ k }: { k: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, { xMin: -0.3, xMax: 6.3, yMin: -0.7, yMax: 4.5 });
      b.polygon([vec(0, 0), vec(1, 0), vec(1, 1), vec(0, 1)], { colour: INK.measured, width: 1.5, fill: 'rgba(203, 213, 225, 0.25)' });
      b.text(vec(0.5, 0), '1', { colour: INK.text, align: 'center', dy: 14 });
      const x0 = 1.9;
      b.polygon([vec(x0, 0), vec(x0 + k, 0), vec(x0 + k, k), vec(x0, k)], { colour: INK.other, width: 1.5, fill: INK.otherSoft });
      for (let i = 1; i < k - 1e-9; i++) {
        b.segment(vec(x0 + i, 0), vec(x0 + i, k), { colour: 'rgba(163, 230, 53, 0.55)', width: 1 });
        b.segment(vec(x0, i), vec(x0 + k, i), { colour: 'rgba(163, 230, 53, 0.55)', width: 1 });
      }
      b.text(vec(x0 + k / 2, 0), `k = ${fmt(k)}`, { colour: INK.other, align: 'center', dy: 14 });
      b.text(vec(x0 + k / 2, k), `${fmt(k)} × ${fmt(k)} = ${fmt(k * k)} unit squares`, { colour: INK.text, align: 'center', dy: -10 });
    },
    [k],
  );
  return (
    <canvas
      ref={ref}
      className="h-[170px] w-full rounded-md"
      role="img"
      aria-label={`A unit square beside a square of side ${fmt(k)}, which holds ${fmt(k * k)} unit squares.`}
    />
  );
}
