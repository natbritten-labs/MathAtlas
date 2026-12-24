'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fitLine } from '@/lib/fractals/dimension';
import { brownianPath, meanSquareMoves, refineBrownian } from '@/lib/fractals/random';
import { CanvasBox, DemoCallout, INK, count, disc, drawAxes, drawCurve, fitBox, makePlot, polyline, useCanvas } from '../shared/kit';

const LAGS = [1, 2, 4, 8, 16, 32, 64, 128, 256];
const DEEPEST = 6;

/** The path at one zoom, scaled so that it again lasts one unit of time: the middle quarter of the one before, with points added between the old ones. */
function nested(zoom: number, seed: number): { path: Float64Array; rough: Float64Array } {
  let path = brownianPath(256, 1000 * seed + 1);
  for (let z = 0; ; z++) {
    const once = refineBrownian(path, 1000 * seed + 10 * z + 2);
    const twice = refineBrownian(once, 1000 * seed + 10 * z + 3);
    if (z === zoom) return { rough: path, path: refineBrownian(refineBrownian(twice, 1000 * seed + 10 * z + 4), 1000 * seed + 10 * z + 5) };
    const n = twice.length / 2 - 1;
    const from = (3 * n) / 8;
    path = twice.slice(2 * from, 2 * (from + n / 4) + 2).map((v) => 2 * v);
  }
}

/** Brownian motion magnified: twice the size, four times the detail in time, and it looks the same. */
export function BrownianZoom() {
  const [zoom, setZoom] = useState(0);
  const [seed, setSeed] = useState(4);
  const { path, rough } = useMemo(() => nested(zoom, seed), [zoom, seed]);
  const n = path.length / 2 - 1;
  const spread = useMemo(() => meanSquareMoves(path, LAGS), [path]);
  const slope = fitLine(LAGS.map(Math.log), spread.map(Math.log))?.slope ?? NaN;

  const ref = useCanvas((ctx, w, h) => {
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let k = 0; k <= n; k++) [x0, x1, y0, y1] = [Math.min(x0, path[2 * k]), Math.max(x1, path[2 * k]), Math.min(y0, path[2 * k + 1]), Math.max(y1, path[2 * k + 1])];
    const f = fitBox({ x0, x1, y0, y1 }, w, h, 16);
    const pts = Array.from({ length: n + 1 }, (_, k): [number, number] => [f.x(path[2 * k]), f.y(path[2 * k + 1])]);
    polyline(ctx, pts, INK.shape, 0.9);
    if (zoom < DEEPEST) polyline(ctx, pts.slice((3 * n) / 8, (5 * n) / 8 + 1), INK.point, 1.1);
    disc(ctx, ...pts[0], 4, INK.exact);
    disc(ctx, ...pts[n], 4, INK.warn);
  }, [path, n, zoom]);
  const chart = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [-0.4, 8.4], [-13, -2], { left: 44, right: 12, top: 26, bottom: 40 });
    drawAxes(ctx, plot, [0, 2, 4, 6, 8], [-12, -9, -6, -3], { fmtX: (v) => String(2 ** v), fmtY: (v) => `2^{−${-v}}`, xLabel: 'steps' });
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('mean squared distance', 8, 15);
    drawCurve(ctx, plot, [0, 8].map((v): [number, number] => [v, 1 - Math.log2(n) + v]), INK.exact, 1.5, [5, 4]);
    LAGS.forEach((lag, k) => disc(ctx, plot.x(Math.log2(lag)), plot.y(Math.log2(spread[k])), 4, INK.other));
  }, [spread, n]);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[1.6fr_1fr]">
        <CanvasBox><canvas ref={ref} className="block h-80 w-full" role="img" aria-label="A Brownian path in the plane" /></CanvasBox>
        <CanvasBox className="border-t md:border-l md:border-t-0"><canvas ref={chart} className="block h-56 w-full md:h-80" role="img" aria-label="Mean squared distance against the number of steps" /></CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Magnified" displayValue={`×${2 ** zoom} in space, ×${count(4 ** zoom)} in time`} value={zoom} min={0} max={DEEPEST} onValueChange={setZoom} />
        <ActionButton onClick={() => (setZoom(0), setSeed((s) => s + 1))}>New path</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(n)} label={`steps drawn, ${count(rough.length / 2 - 1)} of them kept from the last picture`} />
          <DemoStat value={slope.toFixed(2)} label="slope of the sky dots (1 in theory)" tone="amber" />
        </div>
        <DemoCallout>
          {zoom === 0
            ? 'The amber stretch is the middle quarter of the time. The next picture shows it alone, twice as large, with new points put in between.'
            : zoom < DEEPEST
              ? 'A quarter of the time, magnified twofold, and nothing in the picture says so. The new detail was not there before: it is drawn by chance as you go in, in agreement with the points already fixed.'
              : 'This is as deep as the demo goes. The mathematical path goes on without end. A real grain of pollen does not: between two knocks from the water it flies straight.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
