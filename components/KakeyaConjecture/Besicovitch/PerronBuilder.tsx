'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { insideConvex, countFanDirections, defaultAlpha, slidTriangles } from '@/lib/kakeya/besicovitch';
import { perronBound, piecesArea, segmentInDirection } from '@/lib/kakeya/perron';
import { INK, label, makeView, segment, tracePolygon, useAnimationLoop, useCanvas } from '../shared/canvas';
import { degrees, fixed, percent } from '../shared/format';
import { useUnionArea } from './useUnionArea';

/**
 * The Perron tree built live. Cut a triangle of height 1 into 2ᵏ slivers and slide them sideways
 * (never turning them) into Schoenberg's arrangement. The area of the union is computed exactly
 * at every stage; the slivers' total area never changes, and neither does the set of directions.
 */

const CHECK_DIRECTIONS = 720;

export function PerronBuilder() {
  const [k, setK] = useState(5);
  const [alpha, setAlpha] = useState(() => Number(defaultAlpha(5).toFixed(2)));
  const [slide, setSlide] = useState(1);
  const [dir, setDir] = useState(100);
  const [playing, setPlaying] = useState(false);

  const slideRef = useRef(slide);
  slideRef.current = slide;
  useAnimationLoop((dt) => {
    const next = Math.min(1, slideRef.current + dt * 0.35);
    setSlide(next);
    if (next >= 1) setPlaying(false);
  }, playing);

  const tris = useMemo(() => slidTriangles(k, alpha, slide), [k, alpha, slide]);
  const union = useUnionArea(tris);
  const angle = (dir * Math.PI) / 180;
  const seg = segmentInDirection(tris, angle);
  const host = seg ? tris.findIndex((t) => insideConvex(t, seg[0]) && insideConvex(t, seg[1])) : -1;
  const covered = useMemo(() => countFanDirections(tris, CHECK_DIRECTIONS), [tris]);
  const bound = perronBound(k, alpha);
  const pieces = piecesArea(tris);

  const ref = useCanvas(
    (ctx, w, h) => {
      let x0 = Infinity;
      let x1 = -Infinity;
      for (const t of tris) for (const [x] of t) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
      const view = makeView(w, h, [Math.min(0, x0) - 0.05, Math.max(2, x1) + 0.05], [-0.08, 1.08], 10);
      segment(ctx, view, [Math.min(0, x0) - 0.05, 0], [Math.max(2, x1) + 0.05, 0], INK.grid, 1);
      // Translucent fills: overlaps show darker blue where several slivers pile up.
      ctx.fillStyle = k >= 7 ? 'rgba(56, 189, 248, 0.10)' : 'rgba(56, 189, 248, 0.2)';
      for (const t of tris) {
        tracePolygon(ctx, view, t);
        ctx.fill();
      }
      if (k <= 6) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1;
        for (const t of tris) {
          tracePolygon(ctx, view, t);
          ctx.stroke();
        }
      }
      if (host >= 0) {
        tracePolygon(ctx, view, tris[host]);
        ctx.fillStyle = INK.accentSoft;
        ctx.fill();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      if (seg) segment(ctx, view, seg[0], seg[1], INK.needle, 3);
      label(ctx, `${tris.length} slivers`, 8, 12, INK.dim);
    },
    [tris, seg, host, k]
  );

  const done = union.done;
  const area = union.area;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label="A Perron tree: translucent blue slivers slid together, with the sliver holding the chosen direction highlighted and its unit segment in fuchsia"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={done ? fixed(area, 4) : `${percent(union.progress, 0)}…`} label="exact area of the union" tone="cyan" />
          <DemoStat value={fixed(pieces, 4)} label="total area of the slivers" />
          <DemoStat value={fixed(bound, 4)} label="bound α²ᵏ + 2(1 − α) (at full slide)" />
          <DemoStat
            value={`${covered}/${CHECK_DIRECTIONS}`}
            label="directions in the 90° fan with a unit segment"
            tone={covered === CHECK_DIRECTIONS ? 'emerald' : 'rose'}
          />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Depth k (2ᵏ slivers)"
          min={0}
          max={9}
          value={k}
          onValueChange={(v) => {
            setK(v);
            setAlpha(Number(defaultAlpha(v).toFixed(2)));
          }}
        />
        <LabeledSlider label="Overlap factor α" min={0.5} max={0.99} step={0.01} value={alpha} displayValue={alpha.toFixed(2)} onValueChange={setAlpha} />
        <LabeledSlider label="Slide" min={0} max={1} step={0.01} value={slide} displayValue={percent(slide, 0)} onValueChange={setSlide} />
        <LabeledSlider label="Direction to check" min={45} max={135} step={0.5} value={dir} displayValue={degrees(angle, 1)} onValueChange={setDir} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setSlide(0);
              setPlaying(true);
            }}
          >
            Slide the slivers together
          </ActionButton>
          <ActionButton onClick={() => setPlaying(false)} disabled={!playing}>
            Stop
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.area}>slivers (darker where they overlap)</Key>
          <Key colour={INK.accent}>the sliver holding the chosen direction</Key>
          <Key colour={INK.needle}>its unit segment, from the apex</Key>
        </Legend>
        <BuilderCallout k={k} alpha={alpha} slide={slide} area={area} done={done} bound={bound} covered={covered} />
        <DemoNote>
          Base 2 and height 1, so the original triangle has area 1 and holds a unit segment in every direction from 45° to 135°. Each sliver keeps the segment
          from its apex to every point of its base, and sliding moves those segments without turning them. The area is the exact area of the union of the
          triangles (horizontal slabs, no pixels), computed in chunks: at depth 9 that is 512 triangles and takes a second or so. The bound is the textbook one,
          relative to the original area.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BuilderCallout({
  k,
  alpha,
  slide,
  area,
  done,
  bound,
  covered,
}: {
  k: number;
  alpha: number;
  slide: number;
  area: number;
  done: boolean;
  bound: number;
  covered: number;
}) {
  if (!done) return <DemoCallout>Computing the exact area of {2 ** k} triangles…</DemoCallout>;
  const all = covered === CHECK_DIRECTIONS;
  if (k === 0) {
    return <DemoCallout>One triangle of area 1. Raise the depth to cut it into slivers, then slide them together.</DemoCallout>;
  }
  if (slide < 0.999) {
    return (
      <DemoCallout>
        Part-way through the slide the slivers already overlap: area {fixed(area, 4)} out of 1, and {all ? 'still every' : 'not every'} direction of the fan has a
        unit segment. Slide all the way to finish the tree.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone={all ? 'emerald' : 'rose'}>
      The finished tree of depth {k} covers {fixed(area, 4)}, {percent(1 - area, 0)} less than the triangle it came from, and all {CHECK_DIRECTIONS} directions checked
      still have a unit segment. {area <= bound ? `The bound gives ${fixed(bound, 3)} at α = ${alpha.toFixed(2)}; the exact area is well under it.` : ''}{' '}
      {k < 9 ? 'Go deeper and the area keeps falling.' : 'Deeper trees go on shrinking, slowly: the area tends to zero as k grows, if α is chosen well.'}
    </DemoCallout>
  );
}
