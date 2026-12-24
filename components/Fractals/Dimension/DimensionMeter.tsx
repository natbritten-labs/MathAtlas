'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { flatten } from '@/lib/fractals/coast';
import { KOCH, dragonPoints, growCurve } from '@/lib/fractals/curves';
import { coast } from '@/lib/fractals/data/coasts';
import { boxDimension, countCurveBoxes, curveBoxes, type BoxCount } from '@/lib/fractals/dimension';
import { IFS_PRESETS, attractorPoints } from '@/lib/fractals/ifs';
import { brownianPath } from '@/lib/fractals/random';
import { CanvasBox, DemoCallout, INK, count, disc, drawAxes, line, makePlot, polyline, useCanvas } from '../shared/kit';
import { useDrawing } from '../shared/useDrawing';

const HIGH = 0.72;
const SIZES = Array.from({ length: 13 }, (_, k) => 0.25 * 2 ** (-k / 2));

/** Fit runs of x, y (y up) into a picture one wide and HIGH tall, y down. */
function place(runs: readonly ArrayLike<number>[]): number[][] {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const r of runs) for (let k = 0; k < r.length; k += 2) [x0, x1, y0, y1] = [Math.min(x0, r[k]), Math.max(x1, r[k]), Math.min(y0, r[k + 1]), Math.max(y1, r[k + 1])];
  const s = Math.min(0.92 / (x1 - x0 || 1), (HIGH - 0.06) / (y1 - y0 || 1));
  return runs.map((r) => Array.from(r, (v, k) => (k % 2 ? HIGH / 2 - (v - (y0 + y1) / 2) * s : 0.5 + (v - (x0 + x1) / 2) * s)));
}

const SHAPES = [
  { value: 'draw', label: 'Your drawing', known: null, make: () => [] as number[][] },
  { value: 'britain', label: 'Great Britain', known: null, make: () => place([flatten(coast('great-britain').points)]) },
  { value: 'norway', label: 'Norway', known: null, make: () => place([flatten(coast('norway').points)]) },
  { value: 'circle', label: 'Circle', known: 1, make: () => place([Array.from({ length: 721 }, (_, k) => [Math.cos((k * Math.PI) / 360), Math.sin((k * Math.PI) / 360)]).flat()]) },
  { value: 'koch', label: 'Koch curve', known: Math.log(4) / Math.log(3), make: () => place([growCurve(KOCH, [0, 0, 1, 0], 6).points]) },
  { value: 'gasket', label: 'Sierpiński', known: Math.log2(3), make: () => place(dots(attractorPoints(IFS_PRESETS[0].maps, 0.0032).points)) },
  { value: 'dragon', label: 'Dragon', known: 2, make: () => place([dragonPoints(13, Math.PI / 2)]) },
  { value: 'walk', label: 'Random path', known: 2, make: () => place([brownianPath(30000, 7)]) },
] as const;
type Name = (typeof SHAPES)[number]['value'];

const dots = (p: Float64Array) => {
  const out: number[][] = [];
  for (let k = 0; k < p.length; k += 2) out.push([p[k], p[k + 1]]);
  return out;
};
const FIRST = [Array.from({ length: 90 }, (_, k) => {
  const t = k / 89;
  return [0.1 + 0.8 * t, 0.36 + 0.13 * Math.sin(9 * t) + 0.05 * Math.sin(31 * t)];
}).flat()];

/** Grids of finer and finer boxes laid over a drawing, a coast or a shape of known dimension. */
export function DimensionMeter() {
  const [name, setName] = useState<Name>('britain');
  const [shown, setShown] = useState(5);
  const [from, setFrom] = useState(3);
  const [to, setTo] = useState(10);
  const { strokes, drag, clear, undo } = useDrawing(FIRST);
  const s = SHAPES.find((q) => q.value === name)!;
  const fixed = useMemo(() => s.make(), [s]);
  const runs = name === 'draw' ? strokes : fixed;
  const [lo, hi] = [Math.min(from, to - 2), to];

  const counts = useMemo<BoxCount[]>(() => {
    // Runs are counted together, so that a box two strokes pass through counts once.
    const joined = SIZES.map((size) => {
      if (runs.length === 1) return countCurveBoxes(runs[0], size);
      let best = Infinity;
      for (let t = 0; t < 3; t++) {
        const seen = new Set<number>();
        for (const r of runs) {
          const b = curveBoxes(r, size, (size * t) / 3, (size * ((2 * t) % 3)) / 3);
          for (let k = 0; k < b.length; k += 2) seen.add(b[k] * 100003 + b[k + 1]);
        }
        best = Math.min(best, seen.size);
      }
      return best;
    });
    return SIZES.map((size, k) => ({ size, count: joined[k] }));
  }, [runs]);
  const fit = useMemo(() => boxDimension(counts.slice(lo, hi + 1)), [counts, lo, hi]);
  const empty = !counts[0].count;

  const picture = useCanvas((ctx, w) => {
    const size = SIZES[shown];
    ctx.fillStyle = INK.pointSoft;
    const seen = new Set<number>();
    for (const r of runs) {
      const b = curveBoxes(r, size);
      for (let k = 0; k < b.length; k += 2) {
        const key = b[k] * 100003 + b[k + 1];
        if (seen.has(key)) continue;
        seen.add(key);
        ctx.fillRect(b[k] * size * w + 0.5, b[k + 1] * size * w + 0.5, size * w - 1, size * w - 1);
      }
    }
    if (runs.length > 500) {
      ctx.fillStyle = INK.shape;
      for (const [x, y] of runs) ctx.fillRect(x * w - 0.6, y * w - 0.6, 1.2, 1.2);
    } else for (const r of runs) polyline(ctx, Array.from({ length: r.length / 2 }, (_, k) => [r[2 * k] * w, r[2 * k + 1] * w]), INK.shape, r.length > 8000 ? 1 : 1.75);
  }, [runs, shown]);

  const chart = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [1.5, 8.5], [0, 16], { left: 38, right: 12, top: 26, bottom: 38 });
    drawAxes(ctx, plot, [2, 3, 4, 5, 6, 7, 8], [0, 4, 8, 12, 16], { xLabel: 'log₂ of 1/size', fmtX: String });
    ctx.fillStyle = INK.text;
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('log₂ of the number of boxes', 8, 15);
    if (empty) return;
    if (fit) line(ctx, plot.x(1.6), plot.y(fit.intercept + 1.6 * fit.slope), plot.x(8.4), plot.y(fit.intercept + 8.4 * fit.slope), INK.shape, 1.5, [6, 4]);
    counts.forEach((c, k) => {
      const used = k >= lo && k <= hi;
      disc(ctx, plot.x(-Math.log2(c.size)), plot.y(Math.log2(c.count)), k === shown ? 6 : 4, k === shown ? INK.point : used ? INK.shape : 'rgba(148, 163, 184, 0.45)');
    });
  }, [counts, fit, lo, hi, shown, empty]);

  return (
    <DemoFrame>
      <CanvasBox className="grid gap-px md:grid-cols-[3fr_2fr]">
        <canvas
          ref={picture}
          className={`block w-full ${name === 'draw' ? 'cursor-crosshair' : ''}`}
          style={{ aspectRatio: String(1 / HIGH), touchAction: name === 'draw' ? 'pinch-zoom' : 'auto' }}
          role="img"
          aria-label={name === 'draw' ? 'Drawing area' : s.label}
          {...(name === 'draw' ? drag : {})}
        />
        <canvas ref={chart} className="block h-72 w-full md:h-full" role="img" aria-label="Number of boxes against their size, on logarithmic scales" />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="What to measure" value={name} onValueChange={setName} options={SHAPES.map(({ value, label }) => ({ value, label }))} />
        {name === 'draw' && (
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton onClick={undo} disabled={!strokes.length}>Undo a stroke</ActionButton>
            <ActionButton onClick={clear} disabled={!strokes.length}>Clear</ActionButton>
            <span className="text-xs text-muted-foreground">Draw on the picture with a finger or the mouse.</span>
          </div>
        )}
        <LabeledSlider label="Grid shown" displayValue={`boxes 1/${Math.round(1 / SIZES[shown])} of the width`} value={shown} min={0} max={SIZES.length - 1} onValueChange={setShown} />
        <div className="grid grid-cols-2 gap-4">
          <LabeledSlider label="Fit from grid" value={lo + 1} min={1} max={11} onValueChange={(v) => setFrom(v - 1)} />
          <LabeledSlider label="to grid" value={hi + 1} min={3} max={13} onValueChange={(v) => setTo(Math.max(v - 1, 2))} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={empty ? '—' : count(counts[shown].count)} label="boxes touched, best of a few positions of the grid" tone="amber" />
          <DemoStat value={fit && !empty ? `${fit.slope.toFixed(2)} ± ${Math.max(0.01, 2 * fit.error).toFixed(2)}` : '—'} label="slope: the box-count estimate" />
          <DemoStat value={s.known === null ? 'not known' : s.known.toFixed(3)} label="exact dimension of the ideal shape" />
        </div>
        <DemoCallout>
          {empty
            ? 'Draw something, and the boxes it touches will light up. A neat line should come out near 1, and a dense scribble nearer 2.'
            : name === 'draw'
              ? `Your drawing measures about ${fit!.slope.toFixed(2)} over a ${span(lo, hi)}-fold range of sizes. Fill in a patch with scribble and watch the coarse end of the chart steepen while the fine end stays near 1: a pen line is only a line when you look closely.`
              : name === 'walk'
                ? 'The ideal random path has dimension 2, but the estimate falls well short. A path of 30,000 steps has not had time to fill in its gaps. Box counts from finite pictures are usually too low for shapes like this one.'
                : s.known !== null
                  ? `The estimate is off by ${Math.abs(fit!.slope - s.known).toFixed(2)}. The ± only measures scatter about the line. Move the ends of the fit to see how much the answer depends on the range you choose.`
                  : `Between grids ${lo + 1} and ${hi + 1} the points lie close to a line. That range covers only a factor of ${span(lo, hi)} in size, which is what “fractal” means for a real coast: a power law over a stated range.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

const span = (lo: number, hi: number) => Math.round(2 ** ((hi - lo) / 2));
