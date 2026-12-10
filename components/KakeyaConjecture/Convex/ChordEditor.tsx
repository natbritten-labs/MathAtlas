'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Point, convexHull, longestChord, polygonArea } from '@/lib/kakeya/geometry';
import { PAL_AREA, palTriangle } from '@/lib/kakeya/needle';
import { chordProfile, minWidth, randomConvex, scaledToFit, seeded } from '@/lib/kakeya/convex';
import { INK, disc, label, makeView, pointerPos, segment, tracePolygon, useCanvas, type View } from '../shared/canvas';
import { degrees, fixed, percent } from '../shared/format';

/**
 * A convex polygon to edit, with the longest chord in every direction drawn as a polar plot. The
 * directions with no unit chord show in rose; "Scale to fit" enlarges the shape until the shortest
 * of those longest chords is exactly 1, and then its area can be set against Pál's 1/√3.
 */

const START: Point[] = [
  [-0.55, -0.35],
  [0.45, -0.45],
  [0.6, 0.15],
  [0.05, 0.55],
  [-0.5, 0.3],
];
const SAMPLES = 360;
/** The editing area is at least ±1.15 and grows to hold a large shape after scaling. */
const MIN_EXTENT = 1.15;
const MAX_EXTENT = 3;

const clampCoord = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

export function ChordEditor() {
  const [points, setPoints] = useState<Point[]>(START);
  const [angle, setAngle] = useState<number | null>(null);
  const drag = useRef<number | null>(null);
  const viewRef = useRef<View | null>(null);
  const seed = useRef(1);

  const hull = useMemo(() => convexHull(points), [points]);
  const extent = useMemo(
    () => Math.min(MAX_EXTENT, Math.max(MIN_EXTENT, ...points.map(([x, y]) => 1.08 * Math.max(Math.abs(x), Math.abs(y))))),
    [points]
  );
  const BOX: [number, number] = [-extent, extent];
  const ok = hull.length >= 3;
  const profile = useMemo(() => chordProfile(hull, SAMPLES), [hull]);
  const width = useMemo(() => minWidth(hull), [hull]);
  const area = ok ? polygonArea(hull) : 0;
  const covered = profile.filter((d) => d.chord >= 1 - 1e-9).length / SAMPLES;
  const fitted = ok && width.width > 1e-9 ? area / (width.width * width.width) : NaN;
  // The direction of the shortest longest chord is perpendicular to the narrowest supporting edge.
  const weakest = width.angle + Math.PI / 2;
  const shown = angle ?? weakest;
  const chord = ok ? longestChord(hull, shown) : 0;

  const fitsAll = covered === 1;
  const isFitted = ok && Math.abs(width.width - 1) < 1e-6;

  const ref = useCanvas(
    (ctx, w, h) => {
      const view = makeView(w, h, BOX, BOX, 10);
      viewRef.current = view;
      // A grid at spacing 0.5 for scale.
      for (let g = -2.5; g <= 2.5; g += 0.5) {
        if (Math.abs(g) > extent) continue;
        segment(ctx, view, [g, BOX[0]], [g, BOX[1]], INK.grid, 1);
        segment(ctx, view, [BOX[0], g], [BOX[1], g], INK.grid, 1);
      }
      if (ok) {
        tracePolygon(ctx, view, hull);
        ctx.fillStyle = INK.areaSoft;
        ctx.fill();
        ctx.strokeStyle = INK.area;
        ctx.lineWidth = 2;
        ctx.stroke();
        // The longest chord in the chosen direction, centred where it lies.
        const seg = chordSegment(hull, shown);
        if (seg) segment(ctx, view, seg[0], seg[1], chord >= 1 - 1e-9 ? INK.needle : INK.gap, 3);
      }
      points.forEach((p) => {
        const onHull = hull.some((q) => q[0] === p[0] && q[1] === p[1]);
        disc(ctx, view.x(p[0]), view.y(p[1]), 6, onHull ? INK.text : INK.muted);
      });
      label(ctx, 'grid: 0.5', 8, h - 10, INK.dim);
    },
    [points, hull, shown, chord, extent]
  );

  const polarRef = useCanvas(
    (ctx, w, h) => {
      const rMax = Math.max(1.2, ...profile.map((d) => d.chord)) * 1.05;
      const view = makeView(w, h, [-rMax, rMax], [-rMax, rMax], 10);
      const cx = view.x(0);
      const cy = view.y(0);
      // The unit circle: a chord of length 1.
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.dim;
      ctx.beginPath();
      ctx.arc(cx, cy, view.scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      segment(ctx, view, [-rMax, 0], [rMax, 0], INK.grid, 1);
      segment(ctx, view, [0, -rMax], [0, rMax], INK.grid, 1);
      // Both θ and θ + 180° get the same chord.
      for (const flip of [0, Math.PI]) {
        for (let i = 0; i < profile.length; i++) {
          const a = profile[i];
          const b = profile[(i + 1) % profile.length];
          const ta = a.angle + flip;
          const tb = i + 1 < profile.length ? b.angle + flip : b.angle + flip + Math.PI;
          const good = a.chord >= 1 - 1e-9 && b.chord >= 1 - 1e-9;
          segment(ctx, view, [a.chord * Math.cos(ta), a.chord * Math.sin(ta)], [b.chord * Math.cos(tb), b.chord * Math.sin(tb)], good ? INK.proved : INK.gap, 2.5);
        }
      }
      const r = chord;
      segment(ctx, view, [0, 0], [r * Math.cos(shown), r * Math.sin(shown)], INK.needle, 2);
      disc(ctx, view.x(r * Math.cos(shown)), view.y(r * Math.sin(shown)), 4, INK.needle);
      label(ctx, 'dashed circle: length 1', 8, h - 10, INK.dim);
    },
    [profile, shown, chord]
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    let best = -1;
    let bd = 22;
    points.forEach((p, i) => {
      const d = Math.hypot(view.x(p[0]) - px, view.y(p[1]) - py);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best >= 0) {
      drag.current = best;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || drag.current === null) return;
    const [px, py] = pointerPos(e);
    const [x, y] = view.inv(px, py);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const i = drag.current;
    // Dragging never pushes the editing area outwards, so the view stays put while you drag.
    const limit = Math.max(MIN_EXTENT - 0.05, ...points.map(([px0, py0]) => Math.max(Math.abs(px0), Math.abs(py0))));
    setPoints((ps) => ps.map((p, j) => (j === i ? ([clampCoord(x, limit), clampCoord(y, limit)] as Point) : p)));
  };
  const onUp = () => {
    drag.current = null;
  };

  const onPolar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const a = Math.atan2(rect.height / 2 - py, px - rect.width / 2);
    if (Number.isFinite(a)) setAngle(((a % Math.PI) + Math.PI) % Math.PI);
  };

  const fit = () => {
    const s = scaledToFit(hull);
    if (!s) return;
    // Centre the scaled shape; the editing area grows to hold it (a very long thin shape is
    // shrunk back into view rather than cut off, and then reports its true state).
    const cx = s.reduce((t, p) => t + p[0], 0) / s.length;
    const cy = s.reduce((t, p) => t + p[1], 0) / s.length;
    const reach = Math.max(...s.map(([x, y]) => Math.max(Math.abs(x - cx), Math.abs(y - cy))));
    const shrink = reach > MAX_EXTENT / 1.08 - 0.05 ? (MAX_EXTENT / 1.08 - 0.05) / reach : 1;
    setPoints(s.map(([x, y]) => [shrink * (x - cx), shrink * (y - cy)] as Point));
  };

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <canvas
          ref={ref}
          className="h-[300px] w-full touch-none rounded"
          role="img"
          aria-label="An editable convex polygon in blue with draggable white corners, and its longest chord in the chosen direction"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <canvas
          ref={polarRef}
          className="h-[300px] w-full touch-none rounded"
          role="img"
          aria-label="Polar plot of the longest chord in every direction: green where it reaches length 1, rose where it falls short"
          onPointerDown={onPolar}
          onPointerMove={onPolar}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
        <DemoStat value={fixed(area, 4)} label="area" tone="cyan" />
        <DemoStat value={fixed(width.width, 4)} label="shortest longest chord (= least width)" />
        <DemoStat value={percent(covered, 1)} label="directions with a unit chord" tone={fitsAll ? 'emerald' : 'rose'} />
        <DemoStat value={fixed(fitted, 4)} label="area once scaled to fit (Pál: ≥ 0.5774)" tone="cyan" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={fit} disabled={!ok}>
            Scale to fit
          </ActionButton>
          <ActionButton
            onClick={() => {
              const tri = palTriangle().map(([x, y]) => [x * 0.8, y * 0.8] as Point);
              setPoints(tri);
            }}
          >
            Equilateral triangle
          </ActionButton>
          <ActionButton
            onClick={() => {
              seed.current += 1;
              setPoints(randomConvex(seeded(seed.current * 7919), 4 + (seed.current % 5)).map(([x, y]) => [0.8 * x, 0.8 * y] as Point));
            }}
          >
            Random shape
          </ActionButton>
          <ActionButton
            onClick={() => {
              if (!ok) return;
              // Split the longest edge of the hull at its midpoint.
              let bi = 0;
              let bl = -1;
              hull.forEach((p, i) => {
                const q = hull[(i + 1) % hull.length];
                const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
                if (l > bl) {
                  bl = l;
                  bi = i;
                }
              });
              const p = hull[bi];
              const q = hull[(bi + 1) % hull.length];
              setPoints([...hull, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]);
            }}
            disabled={!ok || points.length >= 12}
          >
            Add corner
          </ActionButton>
          <ActionButton onClick={() => setPoints((ps) => (ps.length > 3 ? ps.slice(0, -1) : ps))} disabled={points.length <= 3}>
            Remove corner
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPoints(START);
              setAngle(null);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.area}>the region</Key>
          <Key colour={INK.needle}><span>longest chord in the chosen direction ({degrees(shown, 0)})</span></Key>
          <Key colour={INK.proved}>directions with a unit chord</Key>
          <Key colour={INK.gap}>directions without one</Key>
        </Legend>
        <ChordCallout ok={ok} covered={covered} width={width.width} fitted={fitted} isFitted={isFitted} corners={hull.length} />
        <DemoNote>
          Drag the white corners; a corner dragged inside the shape drops out of the convex hull and is drawn grey. Click or drag on the polar plot to choose a
          direction; otherwise it shows the weakest one. The longest chord in each of {SAMPLES} directions is exact: for a convex polygon it lies on a line through a
          corner. The least width is exact too, since the narrowest gap between parallel supporting lines has one line along an edge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** The longest chord of a convex polygon in direction `angle`, as a segment. */
function chordSegment(hull: readonly Point[], angle: number): [Point, Point] | null {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  // Rotate so the direction is horizontal, find the widest slice through a corner, rotate back.
  const r = hull.map(([x, y]) => [c * x + s * y, -s * x + c * y] as Point);
  let best: [number, number, number] | null = null;
  for (const [, y] of r) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < r.length; i++) {
      const [x1, y1] = r[i];
      const [x2, y2] = r[(i + 1) % r.length];
      if ((y1 - y) * (y2 - y) > 0) continue;
      if (Math.abs(y2 - y1) < 1e-12) {
        lo = Math.min(lo, x1, x2);
        hi = Math.max(hi, x1, x2);
      } else {
        const x = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
    }
    if (hi > lo && (!best || hi - lo > best[1] - best[0])) best = [lo, hi, y];
  }
  if (!best) return null;
  const back = (x: number, y: number): Point => [c * x - s * y, s * x + c * y];
  return [back(best[0], best[2]), back(best[1], best[2])];
}

function ChordCallout({ ok, covered, width, fitted, isFitted, corners }: { ok: boolean; covered: number; width: number; fitted: number; isFitted: boolean; corners: number }) {
  if (!ok) return <DemoCallout tone="rose">The corners are in a line, so there is no region. Drag one away.</DemoCallout>;
  const excess = fitted / PAL_AREA - 1;
  if (covered < 1) {
    return (
      <DemoCallout tone="rose">
        {percent(1 - covered, 0)} of directions have no unit chord: the needle cannot even lie in the shape pointing that way. Its least width is {fixed(width, 3)},
        so scaling it up by {fixed(1 / width, 3)} would give every direction a chord of length at least 1, at an area of {fixed(fitted, 4)}.
      </DemoCallout>
    );
  }
  if (isFitted && excess < 0.002) {
    return (
      <DemoCallout tone="emerald">
        Every direction has a unit chord and the area is {fixed(fitted, 4)}, within {percent(excess, 2)} of 1/√3 ≈ 0.5774. That is Pál’s triangle: an equilateral
        triangle of height 1, the smallest convex region with this property.
      </DemoCallout>
    );
  }
  if (isFitted) {
    return (
      <DemoCallout tone="emerald">
        Scaled to fit: the shortest longest chord is exactly 1 and the area is {fixed(fitted, 4)}, which is {percent(excess, 1)} more than Pál’s 1/√3.
        {corners > 3 ? ' Try dragging corners to make the shape more like a triangle, then scale to fit again.' : ' Try making the triangle more equilateral.'}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Every direction already has a unit chord, with room to spare: the shortest longest chord is {fixed(width, 3)}. Press Scale to fit to shrink the shape until it
      is exactly 1; its area then becomes {fixed(fitted, 4)}.
    </DemoCallout>
  );
}
