'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { clipConvex } from '@/lib/kakeya/geometry';
import { crossingArea, crossingTubes, stripCrossing } from '@/lib/kakeya/cordoba';
import { INK, disc, drawAxes, drawCurve, makePlot, makeView, superscript, tracePolygon, useCanvas } from '../shared/canvas';
import { degrees, fixed, num } from '../shared/format';

/**
 * Two δ-tubes crossing at angle θ. Where they cross is a parallelogram of area δ²/sin θ, until θ
 * is so small that the parallelogram is longer than the tubes, and then the overlap is capped at
 * δ times the length. Tubes in different directions can only overlap a little.
 */

export function TwoTubes() {
  const [deg, setDeg] = useState(20);
  const [logDelta, setLogDelta] = useState(-1.3);

  const theta = (deg * Math.PI) / 180;
  const delta = 10 ** logDelta;
  const [a, b] = useMemo(() => crossingTubes(theta, delta), [theta, delta]);
  const overlap = useMemo(() => clipConvex(a, b), [a, b]);
  const exact = crossingArea(theta, delta);
  const estimate = stripCrossing(theta, delta);
  const capped = Math.min(estimate, delta);

  const ref = useCanvas(
    (ctx, w, h) => {
      const view = makeView(w, h, [-0.55, 0.55], [-0.4, 0.55], 10);
      for (const t of [a, b]) {
        tracePolygon(ctx, view, t);
        ctx.fillStyle = INK.tubeSoft;
        ctx.fill();
        ctx.strokeStyle = INK.tube;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (overlap.length >= 3) {
        tracePolygon(ctx, view, overlap);
        ctx.fillStyle = INK.gap;
        ctx.fill();
      }
    },
    [a, b, overlap]
  );

  const chart = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 90], [-5, 0], { left: 44, right: 12, top: 10, bottom: 36 });
      drawAxes(ctx, plot, [0, 15, 30, 45, 60, 75, 90], [-5, -4, -3, -2, -1, 0], {
        xLabel: 'angle θ (degrees)',
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      const ex: [number, number][] = [];
      const est: [number, number][] = [];
      for (let i = 1; i <= 180; i++) {
        const dd = i / 2;
        const t = (dd * Math.PI) / 180;
        ex.push([dd, Math.log10(Math.max(1e-6, crossingArea(t, delta)))]);
        est.push([dd, Math.log10(stripCrossing(t, delta))]);
      }
      drawCurve(ctx, plot, est, INK.dim, 1.5, [6, 4]);
      drawCurve(ctx, plot, ex, INK.gap, 2);
      drawCurve(
        ctx,
        plot,
        [
          [0, Math.log10(delta)],
          [90, Math.log10(delta)],
        ],
        INK.tube,
        1,
        [2, 4]
      );
      disc(ctx, plot.x(deg), plot.y(Math.log10(Math.max(1e-6, exact))), 5, INK.needle);
    },
    [delta, deg, exact]
  );

  const ratio = exact / estimate;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <canvas ref={ref} className="h-[240px] w-full rounded" role="img" aria-label="Two amber tubes of length 1 crossing at the chosen angle, their overlap in rose" />
        <canvas ref={chart} className="h-[240px] w-full rounded" role="img" aria-label="Overlap area against angle on a log scale: the exact overlap in rose and δ²/sin θ dashed" />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
        <DemoStat value={num(exact, 3)} label="exact overlap" tone="rose" />
        <DemoStat value={num(estimate, 3)} label="δ²/sin θ" />
        <DemoStat value={num(delta, 3)} label="δ × length: the most two tubes can share" tone="amber" />
        <DemoStat value={Number.isFinite(ratio) ? fixed(ratio, 4) : '–'} label="exact ÷ δ²/sin θ" />
      </div>
      <DemoControls>
        <LabeledSlider label="Angle θ between the tubes" min={0} max={90} step={0.5} value={deg} displayValue={degrees(theta, 1)} onValueChange={setDeg} />
        <LabeledSlider label="Width δ" min={-2.5} max={-0.7} step={0.05} value={logDelta} displayValue={num(delta, 3)} onValueChange={setLogDelta} />
        <Legend>
          <Key colour={INK.tube}>δ-tubes, length 1</Key>
          <Key colour={INK.gap}>their overlap</Key>
          <Key colour={INK.dim} dashed>
            δ²/sin θ
          </Key>
        </Legend>
        <TubesCallout exact={exact} estimate={estimate} capped={capped} delta={delta} theta={theta} />
        <DemoNote>
          The overlap is the exact intersection of two rectangles, clipped as convex polygons. Two infinite strips of width δ at angle θ meet in a parallelogram
          with sides δ/sin θ and area δ²/sin θ; tubes of length 1 meet in exactly that while the parallelogram fits inside both, which needs sin θ at least about δ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TubesCallout({ exact, estimate, capped, delta, theta }: { exact: number; estimate: number; capped: number; delta: number; theta: number }) {
  if (theta < 1e-9) {
    return (
      <DemoCallout tone="rose">
        Parallel tubes lying on top of each other share everything: area δ = {num(delta, 3)}. This is the only way two tubes can overlap a lot, and it needs them to
        point the same way.
      </DemoCallout>
    );
  }
  if (estimate > delta * 0.98) {
    return (
      <DemoCallout tone="amber">
        At this small angle the parallelogram would be longer than the tubes, so the overlap is capped near δ × length: exact {num(exact, 3)}, against δ²/sin θ ={' '}
        {num(estimate, 3)}. Nearly parallel tubes can share almost all of their area.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      At {degrees(theta, 1)} the tubes share {num(exact, 3)}, {Math.abs(exact / estimate - 1) < 1e-6 ? 'exactly' : 'a little under'} δ²/sin θ, which is {fixed(exact / delta, 4)} of each tube’s area. Two tubes whose directions differ
      by a fixed angle share only a δ-sized fraction of their area: halve δ and the share halves.{' '}
      {capped === estimate ? 'This one inequality is all that Córdoba’s argument below needs.' : ''}
    </DemoCallout>
  );
}
