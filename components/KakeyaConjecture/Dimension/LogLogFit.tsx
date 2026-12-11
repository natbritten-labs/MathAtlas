'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { BoxCounter, SETS, dimensionEstimate, finestScale, setPieces } from '@/lib/kakeya/dimension';
import { INK, disc, drawAxes, drawCurve, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, percent } from '../shared/format';

/**
 * N(δ) at many scales on log–log axes, and the least-squares slope over a range you choose. The
 * counts for every set are computed in the background, so the table compares them all.
 */

const J_MIN = 1;
const J_MAX = 11;
const J_STEP = 0.25;
const JS = Array.from({ length: Math.round((J_MAX - J_MIN) / J_STEP) + 1 }, (_, i) => J_MIN + i * J_STEP);

export function LogLogFit() {
  const [id, setId] = useState('koch');
  const [from, setFrom] = useState(3);
  const [to, setTo] = useState(8);
  const counts = useRef<Map<string, number[]>>(new Map());
  const counters = useRef<Map<string, BoxCounter>>(new Map());
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  // Work through the chosen set first, then the rest, one scale at a time.
  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      const order = [id, ...SETS.map((s) => s.id).filter((s) => s !== id)];
      while (performance.now() - t0 < budget) {
        const next = order.find((s) => (counts.current.get(s)?.length ?? 0) < JS.length);
        if (!next) {
          setRunning(false);
          setTick((t) => t + 1);
          return false;
        }
        let counter = counters.current.get(next);
        if (!counter) {
          counter = new BoxCounter(setPieces(next));
          counters.current.set(next, counter);
        }
        const list = counts.current.get(next) ?? [];
        list.push(counter.count(2 ** -JS[list.length]));
        counts.current.set(next, list);
      }
      setTick((t) => (t + 1) % 1_000_000);
      return true;
    },
    running,
    { budgetMs: 12 }
  );

  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const fitFor = (setId: string) => {
    const list = counts.current.get(setId) ?? [];
    const pts = list.map((count, i) => ({ delta: 2 ** -JS[i], count })).filter((_, i) => JS[i] >= lo - 1e-9 && JS[i] <= hi + 1e-9);
    return pts.length >= 2 ? dimensionEstimate(pts) : null;
  };
  const list = counts.current.get(id) ?? [];
  const fit = fitFor(id);
  const info = SETS.find((s) => s.id === id)!;
  const finestJ = -Math.log2(finestScale(id));
  const allDone = !running;

  const ref = useCanvas(
    (ctx, w, h) => {
      const xs = JS.map((j) => j * Math.LN2);
      const ys = list.map((c) => Math.log(Math.max(1, c)));
      const yMax = Math.max(4, ...ys) + 0.5;
      const plot = makePlot(w, h, [xs[0] - 0.2, xs[xs.length - 1] + 0.2], [0, yMax], { left: 44, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], [0, 4, 8, 12, 16].filter((v) => v <= yMax), {
        xLabel: 'log(1/δ)',
        yLabel: 'log N(δ)',
        fmtY: (v) => String(v),
      });
      // The fit range.
      ctx.fillStyle = 'rgba(232, 121, 249, 0.08)';
      ctx.fillRect(plot.x(lo * Math.LN2), plot.top, plot.x(hi * Math.LN2) - plot.x(lo * Math.LN2), plot.height);
      if (fit && Number.isFinite(fit.slope)) {
        drawCurve(
          ctx,
          plot,
          [
            [xs[0], fit.intercept + fit.slope * xs[0]],
            [xs[xs.length - 1], fit.intercept + fit.slope * xs[xs.length - 1]],
          ],
          INK.needle,
          1.5,
          [6, 4]
        );
      }
      list.forEach((c, i) => {
        const inside = JS[i] >= lo - 1e-9 && JS[i] <= hi + 1e-9;
        const beyond = JS[i] > finestJ + 1e-9;
        disc(ctx, plot.x(xs[i]), plot.y(ys[i]), inside ? 3.5 : 2.5, beyond ? INK.muted : inside ? INK.proved : INK.area);
      });
    },
    [list.length, id, lo, hi, fit?.slope]
  );

  const off = fit && info.dimension !== null ? fit.slope - info.dimension : NaN;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label={`log N(δ) against log(1/δ) for ${info.phrase}, with the least-squares line over the shaded range`} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fit ? fixed(fit.slope, 3) : '–'} label="fitted slope" tone="fuchsia" />
          <DemoStat value={info.dimension === null ? '–' : fixed(info.dimension, 3)} label={`known value: ${info.dimensionText}`} tone="emerald" />
          <DemoStat value={fit ? fixed(fit.r2, 4) : '–'} label="r² of the fit" />
          <DemoStat value={`${list.length}/${JS.length}`} label="scales counted" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-muted-foreground">
                <th className="px-1 text-left font-normal">set</th>
                <th className="px-1 text-right font-normal">slope over 2<sup>−{fixed(lo, 2)}</sup> … 2<sup>−{fixed(hi, 2)}</sup></th>
                <th className="px-1 text-right font-normal">known</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {SETS.map((s) => {
                const f = (counts.current.get(s.id)?.length ?? 0) === JS.length ? fitFor(s.id) : null;
                return (
                  <tr key={s.id} className={s.id === id ? 'text-module' : undefined}>
                    <td className="px-1 font-sans">{s.name}</td>
                    <td className="px-1 text-right">{f ? fixed(f.slope, 3) : '…'}</td>
                    <td className="px-1 text-right">{s.dimension === null ? '–' : fixed(s.dimension, 3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Set" value={id} onValueChange={setId} options={SETS.map((s) => ({ value: s.id, label: s.name }))} />
        <LabeledSlider label="Fit from δ = 2^−j, j" min={J_MIN} max={J_MAX} step={J_STEP} value={from} displayValue={fixed(from, 2)} onValueChange={setFrom} />
        <LabeledSlider label="Fit to δ = 2^−j, j" min={J_MIN} max={J_MAX} step={J_STEP} value={to} displayValue={fixed(to, 2)} onValueChange={setTo} />
        <Legend>
          <Key colour={INK.proved}>scales in the fit</Key>
          <Key colour={INK.area}>other scales</Key>
          <Key colour={INK.muted}>finer than the set’s pieces</Key>
          <Key colour={INK.needle} dashed>
            least-squares line
          </Key>
        </Legend>
        <FitCallout id={id} slope={fit?.slope ?? NaN} off={off} theory={info.dimensionText} hi={hi} finestJ={finestJ} lo={lo} allDone={allDone} progress={list.length / JS.length} />
        <DemoNote>
          Scales run from δ = 1/2 to 2⁻¹¹ in steps of a quarter of a power of two, and every count is exact. The slope is the least-squares fit of log N(δ) against
          log(1/δ) over the shaded range. Grey points are finer than the depth at which the fractal was built, so they measure its pieces, not the fractal.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FitCallout({
  id,
  slope,
  off,
  theory,
  lo,
  hi,
  finestJ,
  allDone,
  progress,
}: {
  id: string;
  slope: number;
  off: number;
  theory: string;
  lo: number;
  hi: number;
  finestJ: number;
  allDone: boolean;
  progress: number;
}) {
  if (!Number.isFinite(slope)) {
    return <DemoCallout>{progress < 1 ? `Counting boxes… ${percent(progress, 0)}` : 'Widen the fit range to at least two scales.'}</DemoCallout>;
  }
  if (id === 'random') {
    return (
      <DemoCallout tone="amber">
        Slope {fixed(slope, 2)}. For random points the answer depends entirely on the range: near 2 at coarse scales, where the points fill the grid, and near 0 at
        fine ones, where each point sits alone. Box-counting dimension is about the limit δ → 0, and in the limit a finite set has dimension 0.
      </DemoCallout>
    );
  }
  if (hi > finestJ + 0.5) {
    return (
      <DemoCallout tone="amber">
        The range runs past 2<sup>−{fixed(finestJ, 1)}</sup>, finer than the pieces this set is built from, so the slope ({fixed(slope, 3)}) mixes in the pieces’ own dimension.
        Pull the right end of the range back.
      </DemoCallout>
    );
  }
  if (Math.abs(off) < 0.05) {
    return (
      <DemoCallout tone="emerald">
        Slope {fixed(slope, 3)} against the known {theory}: within {fixed(Math.abs(off), 3)}.{' '}
        {allDone ? 'The table fits every set over the same range.' : 'The other sets are still being counted for the table.'}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Slope {fixed(slope, 3)} against the known {theory}, off by {fixed(off, 3)}. Coarse scales (j near {fixed(lo, 1)}) are dominated by the edges of the unit
      square; start the fit a little finer and the slope settles.
    </DemoCallout>
  );
}
