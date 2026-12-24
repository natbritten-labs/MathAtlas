'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SITE_THRESHOLD, percolate, percolationField, thresholdOf } from '@/lib/fractals/random';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, line, makePlot, percent, pixels, rgb, useCanvas } from '../shared/kit';

const SIDE = 160;
const [TEAL, AMBER, GREY] = [rgb(INK.shape), rgb(INK.point), [62, 74, 104]];

/** Open cells at random: when does water get from top to bottom? */
export function Percolation() {
  const [p, setP] = useState(0.56);
  const [seed, setSeed] = useState(1);
  const field = useMemo(() => percolationField(SIDE, seed), [seed]);
  const state = useMemo(() => percolate(field, SIDE, p), [field, p]);
  const own = useMemo(() => thresholdOf(field, SIDE), [field]);
  const curve = useMemo(() => Array.from({ length: 41 }, (_, k): [number, number] => {
    const q = 0.4 + k / 100;
    const s = percolate(field, SIDE, q);
    return [q, (s.sizes[s.largest] ?? 0) / SIDE ** 2];
  }), [field]);
  const spans = state.spanning.size > 0;
  const share = (state.sizes[state.largest] ?? 0) / SIDE ** 2;

  const ref = useCanvas((ctx, w, h) => {
    const picture = pixels(SIDE, SIDE, (i, j, data, at) => {
      const l = state.labels[j * SIDE + i];
      if (!l) return;
      const c = state.spanning.has(l) ? TEAL : l === state.largest ? AMBER : GREY;
      for (let q = 0; q < 3; q++) data[at + q] = c[q];
      data[at + 3] = 255;
    });
    const side = Math.min(w, h) - 8;
    ctx.imageSmoothingEnabled = false;
    if (picture) ctx.drawImage(picture, (w - side) / 2, (h - side) / 2, side, side);
  }, [state]);
  const chart = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [0.4, 0.8], [0, 0.8], { left: 44, right: 12, top: 26, bottom: 40 });
    drawAxes(ctx, plot, [0.4, 0.5, 0.6, 0.7, 0.8], [0, 0.2, 0.4, 0.6, 0.8], { fmtX: (v) => `${Math.round(100 * v)}%`, fmtY: (v) => `${Math.round(100 * v)}%`, xLabel: 'cells open' });
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('cells in the largest cluster', 8, 15);
    line(ctx, plot.x(SITE_THRESHOLD), plot.top, plot.x(SITE_THRESHOLD), plot.top + plot.height, INK.exact, 1.5, [5, 4]);
    drawCurve(ctx, plot, curve, INK.shape, 2);
    if (p >= 0.4 && p <= 0.8) disc(ctx, plot.x(p), plot.y(share), 5, INK.point);
  }, [curve, p, share]);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[1.5fr_1fr]">
        <CanvasBox><canvas ref={ref} className="block h-80 w-full sm:h-96" role="img" aria-label={`A sheet with ${Math.round(100 * p)} percent of its cells open`} /></CanvasBox>
        <CanvasBox className="border-t md:border-l md:border-t-0"><canvas ref={chart} className="block h-56 w-full md:h-96" role="img" aria-label="Size of the largest cluster against the share of open cells" /></CanvasBox>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.shape} dot>joins top to bottom</Key>
          <Key colour={INK.point} dot>largest cluster, if it does not</Key>
          <Key colour="#3e4a68" dot>other open cells</Key>
          <Key colour={INK.exact} dashed>threshold of an endless sheet</Key>
        </Legend>
        <LabeledSlider label="Cells open" displayValue={percent(p)} value={p} min={0.3} max={0.9} step={0.002} onValueChange={setP} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setP(own + 0.0002)}>To the moment it gets through</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New sheet</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(own, 1)} label="at which this sheet first lets water through" tone="amber" />
          <DemoStat value={percent(share)} label="of all cells are in the largest cluster" />
        </div>
        <DemoCallout>
          {Math.abs(p - own) < 0.004
            ? `${spans ? 'The water has only just got through.' : 'A few more open cells and the water is through.'} The cluster that carries it is full of holes of every size, and most of it is dead ends.`
            : spans
              ? p < 0.65
                ? 'Water gets through. The connecting cluster is still ragged. A few percent more and it covers nearly everything.'
                : 'Now it is a solid sheet with small holes, and nothing about it is fractal any more.'
              : p < 0.5
                ? 'Only small puddles. Water poured on the top edge gets no further than a few cells.'
                : 'The puddles are joining up. The largest one grows by leaps as it swallows others, but it does not reach across yet.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
