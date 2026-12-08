'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { meanRadRatioConstant, radRatioStats, SQUAREFREE_DENSITY } from '@/lib/abc/radical';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * How rad(n)/n is spread over 1 ≤ n ≤ N. Six numbers in ten are squarefree (ratio 1); the rest
 * pile up at 1/2, 1/3, 1/4 …, the ratio being 1/(the repeated part of n).
 */

const BINS = 50;
const MEAN = meanRadRatioConstant();
const T_MIN = 2;
const T_MAX = 6;

export function RadRatio() {
  const [t, setT] = useState(5);
  const N = Math.round(10 ** t);
  const stats = useMemo(() => radRatioStats(N, BINS), [N]);
  const share = stats.squarefree / stats.count;

  const ref = useCanvas(
    (ctx, width, height) => {
      const maxFrac = Math.max(...stats.histogram) / stats.count;
      const yMax = Math.min(1, Math.ceil(maxFrac * 10) / 10 + 0.05);
      const plot = makePlot(width, height, [0, 1], [0, yMax], { left: 46, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, yMax / 2, yMax], {
        xLabel: 'rad(n)/n',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      const w = plot.width / BINS;
      stats.histogram.forEach((c, i) => {
        const frac = c / stats.count;
        const top = plot.y(frac);
        ctx.fillStyle = i === BINS - 1 ? INK.hit : INK.rad;
        ctx.fillRect(plot.left + i * w + 0.5, top, Math.max(1, w - 1), plot.y(0) - top);
      });
      // the mean
      ctx.strokeStyle = INK.c;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(stats.mean), plot.top);
      ctx.lineTo(plot.x(stats.mean), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `mean ${stats.mean.toFixed(3)}`, plot.x(stats.mean) - 4, plot.top + 10, INK.c, 'right');
      for (const k of [2, 3, 4]) label(ctx, `1/${k}`, plot.x(1 / k), plot.top + 26, INK.dim, 'center');
    },
    [stats]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="Histogram of rad(n)/n" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${(share * 100).toFixed(2)}%`} label="squarefree: rad(n) = n" tone="emerald" />
          <DemoStat value={`${(SQUAREFREE_DENSITY * 100).toFixed(2)}%`} label="6/π², the limit" />
          <DemoStat value={stats.mean.toFixed(4)} label="mean of rad(n)/n" />
          <DemoStat value={MEAN.toFixed(4)} label="∏(1 − 1/(p(p+1))), the limit" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="N (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <Legend>
          <Key colour={INK.hit}>ratio near 1 (squarefree)</Key>
          <Key colour={INK.rad}>other n, in bins of width 1/{BINS}</Key>
          <Key colour={INK.c} dashed>
            the mean
          </Key>
        </Legend>
        <RatioCallout N={N} share={share} mean={stats.mean} />
        <DemoNote>
          rad(n)/n = 1/(n/rad(n)), and n/rad(n) is a whole number, so the ratio only takes the values 1, 1/2, 1/3, … The mean converges to
          ∏ (1 − 1/(p(p + 1))) over all primes, about 0.7044, because rad(n)/n is a multiplicative function.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RatioCallout({ N, share, mean }: { N: number; share: number; mean: number }) {
  if (N < 1000) {
    return (
      <DemoCallout>
        With only {grouped(N)} numbers the bars are lumpy, but already about {Math.round(share * 100)}% are squarefree. Slide N up and watch the
        bars settle.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Of the numbers up to {grouped(N)}, {(share * 100).toFixed(2)}% are squarefree (6/π² = 60.79%), and rad(n) is on average {(mean * 100).toFixed(1)}% of
      n. A typical number’s radical is most of it. A hit needs rad(a)·rad(b)·rad(c) below c, which takes numbers from the thin left tail, with large repeated parts.
    </DemoCallout>
  );
}
