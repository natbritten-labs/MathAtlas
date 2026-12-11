'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { dimensionEstimate, hausdorffCoverSum, inverseSequenceBoxes } from '@/lib/kakeya/dimension';
import { INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas } from '../shared/canvas';
import { fixed, grouped, num } from '../shared/format';

/**
 * The set {1, 1/2, 1/3, …}: countable, so its Hausdorff dimension is 0, yet its box-counting
 * dimension is 1/2. Boxes all have the same size, and near 0 the points are packed so densely that
 * equal boxes cannot tell them from an interval; Hausdorff's covers may use smaller and smaller
 * sets for the later points.
 */

const SCALES = Array.from({ length: 33 }, (_, i) => 2 + i * 0.5); // j: δ = 2^−j

export function InverseSequence() {
  const [logN, setLogN] = useState(6);
  const [j, setJ] = useState(6);
  const [s, setS] = useState(0.3);
  const [logEta, setLogEta] = useState(-20);

  const N = Math.round(10 ** logN);
  const delta = 2 ** -j;
  const series = useMemo(() => SCALES.map((jj) => ({ j: jj, delta: 2 ** -jj, count: inverseSequenceBoxes(N, 2 ** -jj) })), [N]);
  // Fit only at scales coarse enough that the first N points behave like the whole set: δ ≥ 1/N².
  const usable = series.filter((p) => p.delta >= 4 / (N * N));
  const fit = usable.length >= 2 ? dimensionEstimate(usable) : null;
  const count = inverseSequenceBoxes(N, delta);
  const cover = hausdorffCoverSum(s, 10 ** logEta);

  const lineRef = useCanvas(
    (ctx, w, h) => {
      // The number line from 0 to 1 on a square-root scale, so the crowd near 0 is visible.
      const left = 16;
      const right = w - 16;
      const y = h / 2 + 6;
      const X = (x: number) => left + Math.sqrt(Math.max(0, x)) * (right - left);
      const cells = Math.ceil(1 / delta);
      // Boxes holding at least one point, drawn as green ticks.
      const shown = Math.min(N, 20000);
      const seen = new Set<number>();
      for (let n = 1; n <= shown; n++) seen.add(Math.floor(1 / n / delta));
      ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
      for (const c of seen) {
        if (c >= cells + 1) continue;
        const x0 = X(c * delta);
        const x1 = X(Math.min(1, (c + 1) * delta));
        ctx.fillRect(x0, y - 14, Math.max(1, x1 - x0), 28);
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      for (let n = 1; n <= Math.min(N, 4000); n++) disc(ctx, X(1 / n), y, n < 30 ? 2.5 : 1.2, INK.area);
      label(ctx, '0', left, y + 24, INK.dim, 'center');
      label(ctx, '1/4', X(0.25), y + 24, INK.dim, 'center');
      label(ctx, '1', right, y + 24, INK.dim, 'center');
      label(ctx, 'square-root scale', 8, 12, INK.dim);
    },
    [N, delta]
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const xs = series.map((p) => p.j * Math.LN2);
      const ys = series.map((p) => Math.log(Math.max(1, p.count)));
      const plot = makePlot(w, h, [xs[0] - 0.2, xs[xs.length - 1] + 0.2], [0, Math.max(...ys) + 0.5], { left: 40, right: 10, top: 10, bottom: 36 });
      drawAxes(ctx, plot, [2, 4, 6, 8, 10, 12], [0, 2, 4, 6, 8, 10].filter((v) => v <= Math.max(...ys) + 0.5), { xLabel: 'log(1/δ)', yLabel: 'log N(δ)' });
      if (fit) {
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
      series.forEach((p, i) => disc(ctx, plot.x(xs[i]), plot.y(ys[i]), 3, p.delta >= 4 / (N * N) ? INK.proved : INK.muted));
    },
    [series, fit?.slope, N]
  );

  const coverRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-300, 0], [0, 2], { left: 40, right: 10, top: 10, bottom: 36 });
      drawAxes(ctx, plot, [-300, -200, -100, 0], [0, 0.5, 1, 1.5, 2], {
        xLabel: 'size of the small intervals, η (log₁₀)',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => v.toFixed(1),
      });
      const curve: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const le = -300 + i;
        curve.push([le, Math.min(2, hausdorffCoverSum(s, 10 ** le).sum)]);
      }
      drawCurve(ctx, plot, curve, INK.area, 2);
      disc(ctx, plot.x(logEta), plot.y(Math.min(2, cover.sum)), 5, INK.needle);
    },
    [s, logEta, cover.sum]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={lineRef} className="h-[90px] w-full rounded" role="img" aria-label="The points 1, 1/2, 1/3 and so on in blue on a number line, with the boxes they touch in green" />
        <div className="grid gap-3 sm:grid-cols-2">
          <canvas ref={chartRef} className="h-[220px] w-full rounded" role="img" aria-label="log N(δ) against log(1/δ) for the set of reciprocals, with a fitted line of slope about one half" />
          <canvas ref={coverRef} className="h-[220px] w-full rounded" role="img" aria-label="The cheapest s-dimensional cover sum against the size of the small intervals: it falls to zero" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(count)} label={`boxes of size 2^−${fixed(j, 1)} touched`} tone="emerald" />
          <DemoStat value={fit ? fixed(fit.slope, 3) : '–'} label="box-counting slope (expect 1/2)" tone="fuchsia" />
          <DemoStat value={Number.isFinite(cover.sum) ? num(cover.sum, 3) : '–'} label={`cheapest cover sum Σ|Uᵢ|^${fixed(s, 2)}`} tone="cyan" />
          <DemoStat value={Number.isFinite(cover.m) ? num(cover.m, 3) : '–'} label="points given their own interval" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="How many points, N" min={1} max={7} step={0.1} value={logN} displayValue={grouped(N)} onValueChange={setLogN} />
        <LabeledSlider label="Box size δ = 2^−j, j" min={2} max={14} step={0.25} value={j} displayValue={fixed(j, 2)} onValueChange={setJ} />
        <LabeledSlider label="Hausdorff exponent s" min={0.05} max={1} step={0.01} value={s} displayValue={fixed(s, 2)} onValueChange={setS} />
        <LabeledSlider
          label="Small interval size η = 10^x, x"
          min={-300}
          max={-1}
          step={1}
          value={logEta}
          displayValue={String(logEta).replace('-', '−')}
          onValueChange={setLogEta}
        />
        <Legend>
          <Key colour={INK.area}>the points 1/n</Key>
          <Key colour={INK.proved}>boxes touched, and scales used in the fit</Key>
          <Key colour={INK.needle} dashed>
            fitted line, and the current cover
          </Key>
        </Legend>
        <SequenceCallout slope={fit?.slope ?? NaN} sum={cover.sum} s={s} m={cover.m} N={N} />
        <DemoNote>
          Box counts are exact: once consecutive points are closer than δ, the rest of them hit every box down to 1/N, so the count needs only about √(1/δ) steps
          and N can run to ten million. Only scales with δ at least 4/N² are fitted, since finer boxes see the gap below 1/N. The cover gives each of 1, 1/2, …,
          1/(m − 1) its own interval of length η and covers [0, 1/m] with one interval; the sum (m − 1)η<sup>s</sup> + m<sup>−s</sup> is minimised over m.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SequenceCallout({ slope, sum, s, m, N }: { slope: number; sum: number; s: number; m: number; N: number }) {
  if (N < 100) {
    return <DemoCallout>With only {N} points the boxes soon see every point separately. Raise N to see the crowd near 0 take over.</DemoCallout>;
  }
  const small = sum < 0.05;
  return (
    <DemoCallout tone={small ? 'emerald' : undefined}>
      Equal boxes give a slope of {fixed(slope, 3)}, about 1/2: at scale δ, the points 1/n with n beyond about 1/√δ are closer together than δ and fill the interval
      [0, √δ], which takes about 1/√δ boxes, while the first 1/√δ points take one box each. Hausdorff’s covers are not bound to equal sizes.{' '}
      {small
        ? `With exponent ${fixed(s, 2)} the cover above costs only ${num(sum, 3)}, using ${num(m, 3)} tiny intervals and one larger one. Shrink η further and the cost goes to 0, for every s above 0: the Hausdorff dimension is 0.`
        : `With exponent ${fixed(s, 2)} the cheapest cover found still costs ${num(sum, 3)}. Shrink η (slide it left): the smaller s is, the smaller η must be, but the cost always falls to 0 in the end.`}
    </DemoCallout>
  );
}
