'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import type { Point } from '@/lib/kakeya/geometry';
import { PAL_AREA } from '@/lib/kakeya/needle';
import { ConvexSearch, centroid, scaledToFit, shapeCatalogue } from '@/lib/kakeya/convex';
import { INK, disc, drawAxes, drawCurve, makePlot, niceTicks, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, grouped, percent } from '../shared/format';

/**
 * Classic shapes scaled until each has a unit chord in every direction, ranked by area; then a
 * random search over convex polygons that tries to beat them all and runs into Pál's bound.
 */

function ShapeIcon({ poly, colour, size = 72 }: { poly: readonly Point[]; colour: string; size?: number }) {
  // Every shape has least width 1; a box of ±0.85 holds them all (the square's diagonal is the widest).
  const s = size / 1.7;
  const d = poly.map(([x, y], i) => `${i ? 'L' : 'M'}${(size / 2 + s * x).toFixed(2)},${(size / 2 - s * y).toFixed(2)}`).join(' ') + 'Z';
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-16 w-16 shrink-0" aria-hidden>
      <rect width={size} height={size} rx={6} fill={INK.background} />
      <path d={d} fill={colour} fillOpacity={0.3} stroke={colour} strokeWidth={1.5} />
    </svg>
  );
}

const centred = (poly: readonly Point[]): Point[] => {
  const s = scaledToFit(poly);
  if (!s) return [...poly];
  const c = centroid(s);
  return s.map(([x, y]) => [x - c[0], y - c[1]] as Point);
};

export function ShapeRanking() {
  const [sides, setSides] = useState(5);
  const [vertices, setVertices] = useState(8);
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const search = useRef<ConvexSearch | null>(null);
  if (!search.current || search.current.vertices !== vertices) search.current = new ConvexSearch(seed, vertices);

  const shapes = useMemo(
    () =>
      shapeCatalogue(sides, 720)
        // The fixed hexagon would duplicate the adjustable polygon at six sides.
        .filter((sh) => !(sides === 6 && sh.id === 'hexagon'))
        .sort((a, b) => a.area - b.area),
    [sides]
  );

  useChunkedLoop(
    (budget) => {
      const s = search.current;
      if (!s) return false;
      const t0 = performance.now();
      while (performance.now() - t0 < budget) s.run(100);
      setTick((t) => (t + 1) % 1_000_000);
      if (s.tried >= 400_000) {
        setRunning(false);
        return false;
      }
      return true;
    },
    running,
    { budgetMs: 10 }
  );

  const s = search.current;
  const best = s.best;
  const bestShape = useMemo(() => centred(best), [best]);
  const angles = triangleAngles(bestShape);

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const hist = s.history;
      // Before the first batch, plot the starting polygon so the chart is never empty.
      const pts: [number, number][] = hist.length ? hist.map((v, i) => [i + 1, v]) : [[0, s.bestArea]];
      const hi = Math.max(0.7, ...pts.slice(0, 3).map(([, v]) => v));
      const plot = makePlot(w, h, [0, Math.max(10, hist.length)], [0.55, Math.min(1.2, hi)], { left: 48, right: 10, top: 10, bottom: 34 });
      drawAxes(ctx, plot, niceTicks(0, Math.max(10, hist.length), 4), niceTicks(0.55, Math.min(1.2, hi), 4), {
        xLabel: 'batches of 100 trials',
        fmtY: (v) => v.toFixed(2),
      });
      drawCurve(
        ctx,
        plot,
        [
          [0, PAL_AREA],
          [Math.max(10, hist.length), PAL_AREA],
        ],
        INK.proved,
        1.5,
        [6, 4]
      );
      drawCurve(ctx, plot, pts, INK.area, 2);
      const [lx, ly] = pts[pts.length - 1];
      disc(ctx, plot.x(lx), plot.y(Math.min(ly, Math.min(1.2, hi))), 3, INK.area);
    },
    [s.history.length, s.bestArea, seed, vertices]
  );

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {shapes.map((shape, i) => (
            <li key={shape.id} className="flex items-center gap-3 rounded-lg border p-2">
              <ShapeIcon poly={shape.polygon} colour={shape.id === 'pal' ? INK.proved : INK.area} />
              <div className="min-w-0 text-sm">
                <div className="font-medium">
                  {i + 1}. {shape.name}
                </div>
                <div className="font-mono text-xs tabular-nums text-muted-foreground">area {fixed(shape.area, 4)}</div>
                {shape.exact !== undefined && (
                  <div className="font-mono text-[10px] tabular-nums text-muted-foreground">exact {fixed(shape.exact, 4)}</div>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex items-center gap-3">
            <ShapeIcon poly={bestShape} colour={INK.needle} size={96} />
            <div className="grid grid-cols-1 gap-2">
              <DemoStat value={fixed(s.bestArea, 5)} label="best area found by the search" tone="fuchsia" />
              <DemoStat value={grouped(s.tried)} label={`trial moves (${grouped(s.restarts)} fresh starts)`} />
            </div>
          </div>
          <canvas ref={chartRef} className="h-[170px] w-full rounded" role="img" aria-label="The best area found so far, falling towards the green dashed line at 1/√3" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Sides of the regular polygon" min={3} max={12} value={sides} onValueChange={setSides} />
        <LabeledSlider
          label="Corners for the random search"
          min={3}
          max={16}
          value={vertices}
          onValueChange={(v) => {
            setRunning(false);
            setVertices(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={s.tried >= 400_000}>
            {running ? 'Pause' : s.tried ? 'Resume search' : 'Search'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              const next = seed + 1;
              setSeed(next);
              search.current = new ConvexSearch(next, vertices);
              setTick((t) => t + 1);
            }}
          >
            New start
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.area}>shapes scaled to least width 1</Key>
          <Key colour={INK.proved}>Pál’s triangle, and 1/√3 on the chart</Key>
          <Key colour={INK.needle}>the search’s best polygon</Key>
        </Legend>
        <RankingCallout tried={s.tried} best={s.bestArea} angles={angles} sides={sides} ngonArea={shapes.find((sh) => sh.id === 'ngon')?.area ?? NaN} />
        <DemoNote>
          Each shape is scaled about its centroid until its least width, which for a convex region equals its shortest longest chord, is exactly 1; the area is then
          computed from the polygon. Curved shapes are traced with 720 chords, which is why the disc and the Reuleaux triangle sit a hair below their exact values.
          The search moves one corner at a time by a random step that shrinks while nothing improves, keeps a move when the scaled area falls, and starts afresh
          after 400 failures. It stops at 400,000 moves.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** The interior angles at the real corners of a polygon (ignoring nearly straight ones), in degrees. */
function triangleAngles(poly: readonly Point[]): number[] {
  const out: number[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const p = poly[(i + n - 1) % n];
    const q = poly[i];
    const r = poly[(i + 1) % n];
    const a = Math.atan2(p[1] - q[1], p[0] - q[0]);
    const b = Math.atan2(r[1] - q[1], r[0] - q[0]);
    let d = Math.abs(a - b);
    if (d > Math.PI) d = 2 * Math.PI - d;
    const deg = (d * 180) / Math.PI;
    if (deg < 175) out.push(deg);
  }
  return out;
}

function RankingCallout({ tried, best, angles, sides, ngonArea }: { tried: number; best: number; angles: number[]; sides: number; ngonArea: number }) {
  const gap = best / PAL_AREA - 1;
  if (tried === 0) {
    return (
      <DemoCallout>
        Scaled to fit, the disc needs {fixed(Math.PI / 4, 3)}, the Reuleaux triangle {fixed((Math.PI - Math.sqrt(3)) / 2, 3)} and the regular {sides}-gon {fixed(ngonArea, 3)},
        but the equilateral triangle needs only {fixed(PAL_AREA, 4)}. Press Search to let random convex polygons try to do better.
      </DemoCallout>
    );
  }
  if (gap < 0.002 && angles.length === 3) {
    return (
      <DemoCallout tone="emerald">
        The search has found a triangle with angles {angles.map((a) => a.toFixed(1) + '°').join(', ')} and area {fixed(best, 5)}, within {percent(gap, 2)} of 1/√3.
        Started from random polygons, it ends where Pál’s theorem says it must: at the equilateral triangle, and never below it.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Best so far {fixed(best, 5)}, {percent(gap, 2)} above 1/√3, after {grouped(tried)} moves
      {angles.length > 3 ? `; the best polygon still has ${angles.length} real corners, and the search is shaving them off.` : '.'}
    </DemoCallout>
  );
}
