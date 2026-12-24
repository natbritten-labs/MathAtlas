'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ATTRACTORS_2D } from '@/lib/fractals/attractors';
import { boxDimension } from '@/lib/fractals/dimension';
import { kaplanYorke, planeExponents } from '@/lib/fractals/flows';
import { CanvasBox, DemoCallout, INK, disc, drawAxes, drawCurve, makePlot, tick, useCanvas } from '../shared/kit';

const MAPS = [ATTRACTORS_2D[0], ATTRACTORS_2D[4]];
const POINTS = 400000;
const LEVELS = 9;
/** A saddle point of Hénon's map, on the attractor: the strips there look alike at every size. */
const SADDLE = (() => {
  const { a, b } = MAPS[0].params;
  const x = (b - 1 + Math.sqrt((1 - b) ** 2 + 4 * a)) / (2 * a);
  return [x, b * x] as const;
})();

/** Zoom into the strips, and measure the dimension in two ways that share nothing. */
export function AttractorDimension() {
  const [which, setWhich] = useState(0);
  const [zoom, setZoom] = useState(0);
  const map = MAPS[which];
  const data = useMemo(() => {
    const f = (x: number, y: number) => map.iterate(x, y, map.params);
    let [x, y] = [0.1, 0.1];
    for (let k = 0; k < 1000; k++) [x, y] = f(x, y);
    const points = new Float64Array(2 * POINTS);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let k = 0; k < POINTS; k++) {
      [x, y] = f(x, y);
      points[2 * k] = x;
      points[2 * k + 1] = y;
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    }
    const side = Math.max(x1 - x0, y1 - y0) * 1.0001;
    const counts = Array.from({ length: LEVELS }, (_, k) => {
      const n = 2 ** (k + 1);
      const seen = new Uint8Array(n * n);
      let count = 0;
      for (let i = 0; i < POINTS; i++) {
        const at = Math.floor(((points[2 * i + 1] - y0) / side) * n) * n + Math.floor(((points[2 * i] - x0) / side) * n);
        if (!seen[at]) {
          seen[at] = 1;
          count++;
        }
      }
      return { size: 1 / n, count };
    });
    const rates = planeExponents(f, [0.1, 0.1], 40000);
    return { points, counts, rates, box: [x0, x1, y0, y1], fit: boxDimension(counts.slice(2)) };
  }, [map]);

  // For the zoomed pictures of Hénon's map many more points are needed; they are gathered per view.
  const view = useMemo(() => {
    const half = (which === 0 ? 1.4 : 2.2) / 6 ** zoom;
    const centre = zoom === 0 ? [(data.box[0] + data.box[1]) / 2, (data.box[2] + data.box[3]) / 2] : which === 0 ? SADDLE : [data.points[2000], data.points[2001]];
    const out: number[] = [];
    let [x, y] = [0.1, 0.1];
    const most = zoom ? 3000000 : 60000;
    for (let k = -100; k < most && out.length < 24000; k++) {
      [x, y] = map.iterate(x, y, map.params);
      if (k >= 0 && Math.abs(x - centre[0]) < half * 1.6 && Math.abs(y - centre[1]) < half) out.push(x, y);
    }
    return { half, centre, points: out };
  }, [which, zoom, data, map]);

  const picture = useCanvas((ctx, w, h) => {
    const unit = Math.min(w / 3.2, h / 2) / view.half;
    ctx.fillStyle = INK.shape;
    const s = zoom ? 1.4 : 1;
    for (let k = 0; k < view.points.length; k += 2) ctx.fillRect(w / 2 + (view.points[k] - view.centre[0]) * unit, h / 2 - (view.points[k + 1] - view.centre[1]) * unit, s, s);
    if (zoom < 4) {
      const next = (which === 0 ? 1.4 : 2.2) / 6 ** (zoom + 1);
      const at = zoom === 0 && which === 0 ? SADDLE : zoom === 0 ? [data.points[2000], data.points[2001]] : view.centre;
      ctx.strokeStyle = INK.point;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w / 2 + (at[0] - 1.6 * next - view.centre[0]) * unit, h / 2 - (at[1] + next - view.centre[1]) * unit, 3.2 * next * unit, 2 * next * unit);
    }
  }, [view, zoom, which, data]);

  const chart = useCanvas((ctx, w, h) => {
    const pts = data.counts.map(({ size, count }): [number, number] => [-Math.log2(size), Math.log2(count)]);
    const plot = makePlot(w, h, [0.5, LEVELS + 0.5], [0, 14], { left: 40, right: 12, top: 26, bottom: 40 });
    drawAxes(ctx, plot, [1, 3, 5, 7, 9], [0, 4, 8, 12], { fmtX: (v) => String(2 ** v), fmtY: (v) => String(2 ** v), xLabel: 'boxes along one side' });
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('boxes that the attractor touches', 8, 15);
    if (data.fit) {
      const mid = pts.slice(2).reduce((s, p) => [s[0] + p[0] / (LEVELS - 2), s[1] + p[1] / (LEVELS - 2)], [0, 0]);
      drawCurve(ctx, plot, [3, LEVELS].map((x): [number, number] => [x, mid[1] + data.fit!.slope * (x - mid[0])]), INK.point, 2);
    }
    pts.forEach(([x, y], k) => disc(ctx, plot.x(x), plot.y(y), 4, k < 2 ? INK.muted : INK.shape));
  }, [data]);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[1.5fr_1fr]">
        <CanvasBox><canvas ref={picture} className="block h-64 w-full sm:h-80" role="img" aria-label={`Part of the ${map.name} attractor`} /></CanvasBox>
        <CanvasBox className="border-t md:border-l md:border-t-0"><canvas ref={chart} className="block h-60 w-full sm:h-80" role="img" aria-label="Box counts of the attractor" /></CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Map" value={which} onValueChange={(v) => (setWhich(v), setZoom(0))} options={MAPS.map((m, i) => ({ value: i, label: m.name }))} />
        <LabeledSlider label="Magnification" displayValue={`×${(6 ** zoom).toLocaleString('en-US')}`} value={zoom} min={0} max={4} onValueChange={setZoom} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={data.fit?.slope.toFixed(2) ?? '—'} label="box-count estimate, slope of the amber line" tone="amber" />
          <DemoStat value={data.rates ? kaplanYorke(data.rates).toFixed(2) : '—'} label="from the Lyapunov exponents" />
        </div>
        <DemoCallout>
          {zoom === 0
            ? 'The two numbers come from different facts. One counts boxes in the picture. The other uses only the rates of stretching and squeezing and never looks at the shape.'
            : which === 0
              ? `What looked like one line is a bundle of strips, and each strip is a bundle again. ${zoom > 2 ? `This view is ${(2 * view.half).toPrecision(1)} of a unit high, and the pattern still looks the same.` : 'The amber frame marks the next view.'}`
              : 'Ikeda’s attractor has the same bundles of strips, though they do not repeat as regularly.'}
          {view.points.length < 6000 && zoom ? ' Few points of the orbit fall in so small a window, so the picture is thin.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
