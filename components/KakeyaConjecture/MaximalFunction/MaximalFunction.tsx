'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { tubePolygon } from '@/lib/kakeya/geometry';
import {
  type TestSet,
  MaximalJob,
  boundingBox,
  cordobaRate,
  directionNorm,
  maximalTube,
  pixelSet,
  testSetPolygons,
} from '@/lib/kakeya/maximal';
import { INK, disc, drawAxes, drawCurve, label, makePlot, makeView, niceTicks, tracePolygon, useCanvas, useChunkedLoop } from '../shared/canvas';
import { degrees, fixed } from '../shared/format';

/**
 * The Kakeya maximal function f*_δ(e): the best average of f over a δ-tube pointing in direction
 * e, for f the indicator of a set. Computed on a raster for 180 directions, with its L² norm over
 * directions against ‖f‖₂, and the same ratio at every depth for the chosen set.
 */

const SETS: { value: TestSet; label: string }[] = [
  { value: 'disc', label: 'Disc (a full bush)' },
  { value: 'perron', label: 'Two Perron trees' },
  { value: 'bundle', label: 'Parallel bundle' },
  { value: 'blobs', label: 'Random blobs' },
];

const DEPTHS = [3, 4, 5, 6, 7, 8];
const CURVE_DIRECTIONS = 180;
const SERIES_DIRECTIONS = 90;

interface Runner {
  key: string;
  curve: MaximalJob;
  series: Map<number, number>;
  seriesJob: { k: number; job: MaximalJob; area: number } | null;
}

const setAt = (set: TestSet, k: number) => {
  const delta = 2 ** -k;
  return { delta, pixels: pixelSet(testSetPolygons(set, k), delta / 3) };
};

export function MaximalFunction() {
  const [set, setSet] = useState<TestSet>('perron');
  const [k, setK] = useState(6);
  const [dirDeg, setDirDeg] = useState(100);
  const [, setTick] = useState(0);
  const polys = useMemo(() => testSetPolygons(set, k), [set, k]);
  const current = useMemo(() => setAt(set, k), [set, k]);
  const runner = useRef<Runner | null>(null);
  const key = `${set}:${k}`;
  if (!runner.current || runner.current.key !== key) {
    const old = runner.current;
    runner.current = {
      key,
      curve: new MaximalJob(current.pixels, current.delta, CURVE_DIRECTIONS),
      series: old && old.key.startsWith(`${set}:`) ? old.series : new Map(),
      seriesJob: null,
    };
  }
  const r = runner.current;
  const busy = !r.curve.done || r.series.size < DEPTHS.length;

  useChunkedLoop(
    (budget) => {
      const run = runner.current;
      if (!run) return false;
      if (!run.curve.done) {
        run.curve.step(budget);
        setTick((t) => (t + 1) % 1_000_000);
        return true;
      }
      if (!run.seriesJob) {
        const next = DEPTHS.find((d) => !run.series.has(d));
        if (next === undefined) {
          setTick((t) => (t + 1) % 1_000_000);
          return false;
        }
        const s = setAt(set, next);
        run.seriesJob = { k: next, job: new MaximalJob(s.pixels, s.delta, SERIES_DIRECTIONS), area: s.pixels.area };
        return true;
      }
      const sj = run.seriesJob;
      sj.job.step(budget);
      if (sj.job.done) {
        run.series.set(sj.k, directionNorm(sj.job.values) / Math.sqrt(Math.max(1e-12, sj.area)));
        run.seriesJob = null;
        setTick((t) => (t + 1) % 1_000_000);
      }
      return true;
    },
    busy,
    { budgetMs: 12 }
  );

  const angle = (dirDeg * Math.PI) / 180;
  const best = useMemo(() => maximalTube(current.pixels, angle, current.delta), [current, angle]);
  const values = r.curve.values;
  const normStar = r.curve.done ? directionNorm(values) : Number.NaN;
  const normF = Math.sqrt(current.pixels.area);
  const ratio = normStar / normF;

  const ref = useCanvas(
    (ctx, width, height) => {
      const box = boundingBox(polys, 0.05);
      const view = makeView(width, height, [Math.min(box[0], 0), Math.max(box[1], 2)], [Math.min(box[2], -0.05), Math.max(box[3], 1.05)], 10);
      ctx.fillStyle = INK.area;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      for (const p of polys) {
        p.forEach(([x, y], i) => (i ? ctx.lineTo(view.x(x), view.y(y)) : ctx.moveTo(view.x(x), view.y(y))));
        ctx.closePath();
      }
      ctx.fill('nonzero');
      ctx.globalAlpha = 1;
      if (best.centre) {
        const [cx, cy] = best.centre;
        const dx = 0.5 * Math.cos(angle);
        const dy = 0.5 * Math.sin(angle);
        const tube = tubePolygon([cx - dx, cy - dy], [cx + dx, cy + dy], current.delta);
        tracePolygon(ctx, view, tube);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.fill();
        ctx.strokeStyle = INK.tube;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      label(ctx, `best tube at ${degrees(angle, 0)}: average ${fixed(best.value, 2)}`, 8, 14, INK.tube);
    },
    [polys, best, angle, current]
  );

  const refCurve = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 180], [0, 1.05], { left: 40, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, [0, 45, 90, 135, 180], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'direction e (degrees)', fmtX: (v) => `${v}°` });
      const pts: [number, number][] = values.map((v, i) => [(180 * (i + 0.5)) / CURVE_DIRECTIONS, v]);
      drawCurve(ctx, plot, pts, INK.tube, 2);
      if (Number.isFinite(normF)) {
        drawCurve(ctx, plot, [[0, normF], [180, normF]], INK.area, 1.5, [5, 4]);
        label(ctx, '‖f‖₂', plot.x(178), plot.y(normF) - 8, INK.area, 'right');
      }
      ctx.strokeStyle = INK.dim;
      ctx.beginPath();
      ctx.moveTo(plot.x(dirDeg), plot.top);
      ctx.lineTo(plot.x(dirDeg), plot.y(0));
      ctx.stroke();
      disc(ctx, plot.x(dirDeg), plot.y(best.value), 4, INK.tube);
    },
    [values.length, normF, dirDeg, best]
  );

  const refSeries = useCanvas(
    (ctx, width, height) => {
      const pts: [number, number][] = DEPTHS.filter((d) => r.series.has(d)).map((d) => [d, r.series.get(d) as number]);
      const ys = pts.map((p) => p[1]).filter(Number.isFinite);
      const top = Math.max(1.6, ...ys) * 1.1;
      const plot = makePlot(width, height, [2.6, 8.4], [0, top], { left: 40, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, DEPTHS, niceTicks(0, top, 4), { xLabel: 'δ = 2⁻ᵏ: k', fmtX: (v) => String(v) });
      if (pts.length) {
        const first = pts[0];
        const scale = first[1] / cordobaRate(2 ** -first[0]);
        const guide: [number, number][] = [];
        for (let x = 3; x <= 8.001; x += 0.1) guide.push([x, scale * cordobaRate(2 ** -x)]);
        drawCurve(ctx, plot, guide, INK.dim, 1.5, [5, 4]);
      }
      drawCurve(ctx, plot, pts, INK.accent, 2);
      for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3.5, x === k ? INK.needle : INK.accent);
    },
    [r.series.size, key, k]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="The chosen set in sky blue, with the δ-tube in the chosen direction that captures most of it, in amber" />
          <canvas
            ref={refCurve}
            className="h-[260px] w-full rounded"
            role="img"
            aria-label="The maximal function: the best average of the set over a tube, plotted against the tube's direction from 0 to 180 degrees"
          />
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
          <canvas
            ref={refSeries}
            className="h-[180px] w-full rounded"
            role="img"
            aria-label="The ratio of the norm of the maximal function to the norm of f, for the chosen set at each depth k, with Córdoba's square-root-of-log rate dashed"
          />
          <div className="grid grid-cols-2 content-start gap-3">
            <DemoStat value={fixed(current.pixels.area, 3)} label="area |S| = ‖f‖₁ = ‖f‖₂²" tone="cyan" />
            <DemoStat value={Number.isFinite(normStar) ? fixed(normStar, 3) : '…'} label="‖f*‖₂ over directions" tone="amber" />
            <DemoStat value={Number.isFinite(ratio) ? fixed(ratio, 3) : '…'} label="ratio ‖f*‖₂ / ‖f‖₂" tone="fuchsia" />
            <DemoStat value={fixed(cordobaRate(current.delta), 3)} label="√log(1/δ)" />
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={SETS} value={set} onValueChange={setSet} aria-label="The set S, with f its indicator" />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Tube width δ = 2⁻ᵏ" min={3} max={8} value={k} displayValue={`1/${2 ** k}`} onValueChange={setK} />
          <LabeledSlider label="Direction e" min={0} max={179} value={dirDeg} displayValue={`${dirDeg}°`} onValueChange={setDirDeg} />
        </div>
        <Legend>
          <Key colour={INK.area}>the set S (f = 1 on it)</Key>
          <Key colour={INK.tube}>f*(e), and the best tube</Key>
          <Key colour={INK.accent}>‖f*‖₂ / ‖f‖₂ by depth</Key>
          <Key colour={INK.dim} dashed>
            √log(1/δ), scaled to the first point
          </Key>
        </Legend>
        <MaximalCallout set={set} ratio={ratio} values={values} done={r.curve.done} series={r.series} />
        <DemoNote>
          The set is rastered with pixels of side δ/3. For each direction, pixels are binned in the tube&rsquo;s own coordinates (cells 1/40 long and δ/2 wide) and
          the best window of 40 × 2 cells is found, which slightly underestimates the true supremum. Norms over directions weight every direction equally, so the
          constant function 1 has norm 1. The two Perron trees are the tube families of the first demo, one turned by 90°.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function MaximalCallout({
  set,
  ratio,
  values,
  done,
  series,
}: {
  set: TestSet;
  ratio: number;
  values: number[];
  done: boolean;
  series: Map<number, number>;
}) {
  if (!done) return <DemoCallout>Computing f* in {CURVE_DIRECTIONS} directions…</DemoCallout>;
  const low = values.length ? Math.min(...values) : 0;
  const r3 = series.get(3);
  const r8 = series.get(8);
  if (set === 'perron') {
    return (
      <DemoCallout tone="fuchsia">
        In every direction some tube lies almost entirely inside the set (the smallest value of f* is {fixed(low, 2)}), yet the set&rsquo;s area is well below
        the disc&rsquo;s. So ‖f*‖₂ stays near 1 while ‖f‖₂ shrinks, and the ratio is {fixed(ratio, 2)}.{' '}
        {r3 !== undefined && r8 !== undefined
          ? `From δ = 1/8 to δ = 1/256 it climbs from ${fixed(r3, 2)} to ${fixed(r8, 2)}.`
          : 'The chart below fills in the ratio at every depth.'}{' '}
        Perron trees push the area to zero as δ → 0, so no bound ‖f*‖₂ ≤ C‖f‖₂ with C independent of δ can hold. Córdoba showed the loss is only √log(1/δ).
      </DemoCallout>
    );
  }
  if (set === 'disc') {
    return (
      <DemoCallout>
        The disc of diameter 1 is the union of a full bush: every diameter is a unit segment, so f* ≈ 1 in every direction and the ratio is{' '}
        {fixed(ratio, 2)}. It does not grow as δ shrinks, because the disc keeps its area. Switch to the Perron trees, which keep a tube in every direction
        while giving up area.
      </DemoCallout>
    );
  }
  if (set === 'bundle') {
    return (
      <DemoCallout tone="amber">
        Parallel tubes give f* = 1 only near the vertical; turn the direction away and the best tube catches only slivers. A set this thin has tiny ‖f‖₂, but
        f* is small in almost every direction too, so the ratio, {fixed(ratio, 2)}, stays moderate.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Small blobs fill only a short stretch of any unit tube, so f* stays well below 1 everywhere and ‖f*‖₂ is smaller than ‖f‖₂ (ratio {fixed(ratio, 2)}). The
      maximal function is large only for sets that contain long thin pieces in many directions.
    </DemoCallout>
  );
}
