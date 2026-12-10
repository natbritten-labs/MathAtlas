'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import type { Point } from '@/lib/kakeya/geometry';
import { DELTOID_AREA, DISC_AREA, type Needle, SweepRaster } from '@/lib/kakeya/needle';
import { INK, disc, makeView, pointerPos, segment, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed, percent } from '../shared/format';
import { drawRaster } from './raster';

/**
 * A unit needle the reader drags about: grab an end to swing it about the other end, or the middle
 * to slide it. Every motion is fed into a sweep raster, which measures the area covered so far and
 * the directions the needle has pointed in.
 */

const BOX = { x0: -1.25, y0: -1.25, size: 2.5 };
const START: Needle = [
  [-0.5, 0],
  [0.5, 0],
];

type Grab = { kind: 'head' | 'tail' | 'body'; offset: Point } | null;

const clampBox = (v: number) => Math.max(BOX.x0 + 0.02, Math.min(BOX.x0 + BOX.size - 0.02, v));
// The sweep raster only measures inside the box, so every position of the needle must stay in it.
const inBox = ([x, y]: Point) => x >= BOX.x0 && x <= BOX.x0 + BOX.size && y >= BOX.y0 && y <= BOX.y0 + BOX.size;

function distToSegment(p: Point, [a, b]: Needle): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

export function FreeNeedle() {
  const raster = useRef<SweepRaster>(null as unknown as SweepRaster);
  if (!raster.current) {
    raster.current = new SweepRaster(320, BOX);
    raster.current.moveTo(START);
  }
  const needle = useRef<Needle>(START);
  const grab = useRef<Grab>(null);
  const spin = useRef<{ left: number } | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [, setTick] = useState(0);
  const redraw = () => setTick((t) => (t + 1) % 1_000_000);
  const viewRef = useRef<ReturnType<typeof makeView> | null>(null);

  const move = (next: Needle): boolean => {
    if (!next.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))) return false;
    if (!next.every(inBox)) return false;
    raster.current.moveTo(next);
    needle.current = next;
    redraw();
    return true;
  };

  useAnimationLoop((dt) => {
    const s = spin.current;
    if (!s) return;
    const step = Math.min(s.left, dt * 1.6);
    const [a, b] = needle.current;
    const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const c = Math.cos(step);
    const sn = Math.sin(step);
    const rot = ([x, y]: Point): Point => [m[0] + c * (x - m[0]) - sn * (y - m[1]), m[1] + sn * (x - m[0]) + c * (y - m[1])];
    const moved = move([rot(a), rot(b)]);
    s.left -= step;
    // A spin that would carry an end out of the box stops where it is rather than leaving the raster.
    if (!moved || s.left <= 1e-9) {
      spin.current = null;
      setSpinning(false);
    }
  }, spinning);

  const ref = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height, [BOX.x0, BOX.x0 + BOX.size], [BOX.y0, BOX.y0 + BOX.size], 8);
      viewRef.current = view;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(view.x(BOX.x0), view.y(BOX.y0 + BOX.size), BOX.size * view.scale, BOX.size * view.scale);
      drawRaster(ctx, view, raster.current, [56, 189, 248, 120]);
      const [a, b] = needle.current;
      segment(ctx, view, a, b, INK.needle, 4);
      disc(ctx, view.x(a[0]), view.y(a[1]), 6, INK.accent);
      disc(ctx, view.x(b[0]), view.y(b[1]), 7, '#f8fafc');
      // A ring marks the middle, where the needle can be grabbed to slide it.
      const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(view.x(m[0]), view.y(m[1]), 5, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [raster.current.count, needle.current]
  );

  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>): Point | null => {
    const v = viewRef.current;
    if (!v) return null;
    const [px, py] = pointerPos(e);
    return v.inv(px, py);
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toWorld(e);
    if (!p || spinning) return;
    const [a, b] = needle.current;
    const tol = 14 / (viewRef.current?.scale ?? 100);
    const dHead = Math.hypot(p[0] - b[0], p[1] - b[1]);
    const dTail = Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (dHead < Math.max(tol, 0.08) && dHead <= dTail) grab.current = { kind: 'head', offset: [0, 0] };
    else if (dTail < Math.max(tol, 0.08)) grab.current = { kind: 'tail', offset: [0, 0] };
    else if (distToSegment(p, needle.current) < Math.max(tol, 0.06)) {
      const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      grab.current = { kind: 'body', offset: [p[0] - m[0], p[1] - m[1]] };
    } else return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = grab.current;
    const p = toWorld(e);
    if (!g || !p) return;
    const [a, b] = needle.current;
    if (g.kind === 'body') {
      const half: Point = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
      const m: Point = [
        Math.max(BOX.x0 + Math.abs(half[0]), Math.min(BOX.x0 + BOX.size - Math.abs(half[0]), clampBox(p[0] - g.offset[0]))),
        Math.max(BOX.y0 + Math.abs(half[1]), Math.min(BOX.y0 + BOX.size - Math.abs(half[1]), clampBox(p[1] - g.offset[1]))),
      ];
      move([
        [m[0] - half[0], m[1] - half[1]],
        [m[0] + half[0], m[1] + half[1]],
      ]);
      return;
    }
    // Swing about the other end, keeping the length 1.
    const pivot = g.kind === 'head' ? a : b;
    const dx = p[0] - pivot[0];
    const dy = p[1] - pivot[1];
    const L = Math.hypot(dx, dy);
    if (L < 1e-6) return;
    const end: Point = [pivot[0] + dx / L, pivot[1] + dy / L];
    move(g.kind === 'head' ? [pivot, end] : [end, pivot]);
  };

  const onUp = () => {
    grab.current = null;
  };

  const r = raster.current;
  const turnedDeg = (Math.abs(r.turned) * 180) / Math.PI;

  return (
    <DemoFrame>
      <div className="p-4">
        <canvas
          ref={ref}
          className="h-[340px] w-full touch-none rounded sm:h-[420px]"
          role="img"
          aria-label="A unit needle in a square box. Drag an end to swing it about the other end, or the middle to slide it; the area it sweeps is shaded"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <div className="mt-3 grid grid-cols-3 gap-3">
          <DemoStat value={fixed(r.area, 3)} label="area swept" tone="cyan" />
          <DemoStat value={`${turnedDeg.toFixed(0)}°`} label="total turning" />
          <DemoStat value={percent(r.directionCoverage, 0)} label="of directions visited" tone="emerald" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            disabled={spinning}
            onClick={() => {
              spin.current = { left: Math.PI };
              setSpinning(true);
            }}
          >
            Spin half a turn about the middle
          </ActionButton>
          <ActionButton
            onClick={() => {
              r.reset();
              r.moveTo(needle.current);
              redraw();
            }}
          >
            Clear the shading
          </ActionButton>
          <ActionButton
            onClick={() => {
              spin.current = null;
              setSpinning(false);
              needle.current = START;
              r.reset();
              r.moveTo(START);
              redraw();
            }}
          >
            Reset
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.needle}>the needle (length 1)</Key>
          <Key colour="#f8fafc">its head, to tell the ends apart</Key>
          <Key colour={INK.area}>area swept so far</Key>
        </Legend>
        <FreeCallout area={r.area} turned={Math.abs(r.turned)} coverage={r.directionCoverage} />
        <DemoNote>
          The shading is measured on a 320 × 320 grid over the box (cells of side 1/128): a cell counts once the needle has passed over its centre. Between frames
          the needle is moved as a rigid motion in steps of at most 1°, so swings and slides are followed closely. Sliding the needle along its own line sweeps no
          area at all.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FreeCallout({ area, turned, coverage }: { area: number; turned: number; coverage: number }) {
  if (turned < 0.05 && area < 0.01) {
    return (
      <DemoCallout>
        Grab the white head and swing the needle about its other end, or grab the middle and slide it. The task is to turn it completely around, so the white
        dot ends where the pink one started, while shading as little as you can.
      </DemoCallout>
    );
  }
  if (turned < Math.PI - 0.02) {
    return (
      <DemoCallout>
        You have turned the needle through {((turned * 180) / Math.PI).toFixed(0)}° and swept {fixed(area, 3)}. A slide along the needle’s own line costs
        nothing; a slide sideways costs its distance times 1; a swing about an end costs a sector of radius 1, twice what the same swing about the middle costs.
        {coverage > 0.99 ? ' It has already pointed in every direction.' : ''}
      </DemoCallout>
    );
  }
  if (area > DISC_AREA + 0.02) {
    return (
      <DemoCallout tone="rose">
        Turned around, at a cost of {fixed(area, 3)}. Spinning about the middle does it in a disc of area π/4 ≈ {fixed(DISC_AREA, 3)}. Try combining short
        swings with slides along the needle’s length.
      </DemoCallout>
    );
  }
  if (area > DELTOID_AREA + 0.01) {
    return (
      <DemoCallout tone="emerald">
        Turned around, sweeping {fixed(area, 3)}{area < DISC_AREA ? ', less than the disc’s π/4' : ''}. Kakeya’s deltoid does it in π/8 ≈ {fixed(DELTOID_AREA, 3)},
        half the disc, by keeping the needle tangent to a three-cornered curve.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Turned around in {fixed(area, 3)}, below Kakeya’s deltoid at π/8 ≈ {fixed(DELTOID_AREA, 3)}. Kakeya suspected the deltoid was best. Besicovitch showed in 1928
      that there is no best: the area can be made as small as you like.
    </DemoCallout>
  );
}
