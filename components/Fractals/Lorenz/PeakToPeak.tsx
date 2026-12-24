'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ATTRACTORS_3D } from '@/lib/fractals/attractors';
import { fieldOf, peaks, rk4, type Vec3 } from '@/lib/fractals/flows';
import { CanvasBox, DemoCallout, INK, Key, Legend, count, disc, drawAxes, drawCurve, line, makePlot, polyline, tick, useCanvas } from '../shared/kit';

const F = fieldOf(ATTRACTORS_3D[0]);
const H = 0.005;
const MOST = 1200;

/** Lorenz's own reduction: each greatest height of z decides the next. */
export function PeakToPeak() {
  const [n, setN] = useState(300);
  const [k, setK] = useState(4);
  const all = useMemo(() => peaks(F, [1, 1, 20], MOST + 1, H), []);
  const wave = useMemo(() => {
    // The stretch of z(t) that holds the first dozen peaks, from the same moment as the list.
    let p: Vec3 = [1, 1, 20];
    for (let i = 0; i < 20 / H; i++) p = rk4(F, p, H);
    const out: [number, number][] = [];
    for (let i = 0; i < 9 / H; i++) {
      if (i % 4 === 0) out.push([i * H, p[2]]);
      p = rk4(F, p, H);
    }
    return out;
  }, []);
  const tops = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 1; i + 1 < wave.length; i++) if (wave[i][1] > wave[i - 1][1] && wave[i][1] >= wave[i + 1][1]) out.push(wave[i]);
    return out;
  }, [wave]);

  const ref = useCanvas((ctx, w, h) => {
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    const upper = h * 0.32;
    const a = makePlot(w, upper, [0, 9], [0, 50], { left: 40, right: 12, top: 24, bottom: 12 });
    drawAxes(ctx, a, [], [0, 25, 50], { fmtY: tick });
    ctx.fillStyle = INK.dim;
    ctx.fillText('z as time passes', 8, 15);
    drawCurve(ctx, a, wave, INK.shape, 1.75);
    tops.forEach(([t, z], i) => disc(ctx, a.x(t), a.y(z), i === k || i === k + 1 ? 5 : 2.5, i === k ? INK.point : i === k + 1 ? INK.warn : INK.exact));
    ctx.save();
    ctx.translate(0, upper);
    const b = makePlot(w, h - upper, [29, 48], [29, 48], { left: 40, right: 12, top: 26, bottom: 40 });
    drawAxes(ctx, b, [30, 35, 40, 45], [30, 35, 40, 45], { fmtX: tick, fmtY: tick, xLabel: 'height of one peak' });
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('height of the next peak', 8, 15);
    line(ctx, b.x(29), b.y(29), b.x(48), b.y(48), INK.muted, 1.5, [5, 4]);
    for (let i = 0; i < n; i++) disc(ctx, b.x(all[i]), b.y(all[i + 1]), 1.7, INK.shape);
    polyline(ctx, [[b.x(all[k]), b.top + b.height], [b.x(all[k]), b.y(all[k + 1])], [b.left, b.y(all[k + 1])]], INK.point, 1.5);
    disc(ctx, b.x(all[k]), b.y(all[k + 1]), 5, INK.point);
    ctx.restore();
  }, [all, wave, tops, n, k]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-[34rem] w-full" role="img" aria-label="Peaks of z, and each peak plotted against the next" />
      </CanvasBox>
      <DemoControls>
        <Legend>
          <Key colour={INK.point} dot>the chosen peak</Key>
          <Key colour={INK.warn} dot>the one after it</Key>
          <Key colour={INK.shape} dot>all pairs so far</Key>
        </Legend>
        <LabeledSlider label="Chosen peak" value={k + 1} min={1} max={Math.max(1, tops.length - 1)} onValueChange={(v) => setK(v - 1)} />
        <LabeledSlider label="Peaks plotted" displayValue={count(n)} value={n} min={10} max={MOST} step={10} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={all[k].toFixed(2)} label="height of the chosen peak" tone="amber" />
          <DemoStat value={all[k + 1].toFixed(2)} label="height of the next" />
        </div>
        <DemoCallout>
          {n < 60
            ? 'The peaks seem to come in no order. Plot more pairs.'
            : 'The pairs fall on what looks like a single curve, a tent with a sharp top. Knowing one peak, you can read off the next. The curve is steeper than the diagonal everywhere, so small errors in the height always grow. Looked at closely it is a very thin band and not quite a curve.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
