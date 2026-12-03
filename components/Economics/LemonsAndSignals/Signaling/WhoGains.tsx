'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawAxes, drawLabel, drawPoint, drawScreenText, drawSegment, makeView, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import {
  intuitiveDeviation,
  leastCostSeparating,
  poolingMax,
  poolingWage,
  separatingPayoffs,
  type SpenceModel,
} from '@/lib/economics/lemons-and-signals/signaling';
import { FONT, TINY } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_SOFT, GOOD_TYPE, MONEY } from '../shared/colors';

/**
 * Who gains from signaling? Compare each type’s payoff in the least-cost
 * separating equilibrium with pooling at no education, as the share of able
 * workers changes. Below, the intuitive criterion’s window: education levels
 * that only an able worker would ever choose, which is why the pooling
 * equilibrium does not survive.
 */

const HEIGHT = 440;

export function WhoGains() {
  const [share, setShare] = useState(0.3);
  const [costHigh, setCostHigh] = useState(20);
  const m: SpenceModel = { low: 40, high: 80, costLow: 40, costHigh, shareHigh: share };
  const eMin = leastCostSeparating(m);
  const sep = separatingPayoffs(m, eMin);
  const pool = poolingWage(m);
  const [devLo, devHi] = intuitiveDeviation(m, 0);
  // the able worker is indifferent where the pooling wage equals 80 − costHigh·eMin
  const crossing = (sep.high - m.low) / (m.high - m.low);
  const viewRef = useRef<PlotView | null>(null);
  const chartH = useRef(0);

  const drag = useCanvasDrag(
    (px) => {
      const v = viewRef.current;
      if (v) setShare(Math.round(Math.min(0.98, Math.max(0.02, v.wx(px))) * 100) / 100);
    },
    (_px, py) => py < chartH.current
  );

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const ch = height - 120;
      chartH.current = ch;
      const view = makeView({ xMin: -0.07, xMax: 1.02, yMin: 30, yMax: 88 }, width, ch);
      viewRef.current = view;
      // where pooling beats separating for everyone
      if (crossing < 1) {
        ctx.fillStyle = GOOD_SOFT;
        ctx.fillRect(view.sx(crossing), 0, view.sx(1) - view.sx(crossing), ch);
        drawLabel(ctx, view, 'pooling better for both types', (crossing + 1) / 2, 87, { color: GOOD_TYPE, align: 'center', baseline: 'top', dx: 0, dy: 4, font: TINY });
      }
      drawAxes(ctx, view, { xLabel: 'share of able workers', yLabel: 'payoff, $ thousand', xStep: 0.25, yStep: 10 });
      drawSegment(ctx, view, 0, m.low, 1, m.high, { color: '#f8fafc', width: 2 });
      drawLabel(ctx, view, 'pooling: everyone paid the average', 0.62, m.low + 0.62 * 40, { color: '#f8fafc', dx: 8, dy: 14, baseline: 'top', font: TINY });
      drawSegment(ctx, view, 0, sep.high, 1, sep.high, { color: GOOD_TYPE, width: 2, dash: [6, 4] });
      drawLabel(ctx, view, 'able, separating', 0, sep.high, { color: GOOD_TYPE, dy: -6 });
      drawSegment(ctx, view, 0, sep.low, 1, sep.low, { color: BAD_TYPE, width: 2, dash: [6, 4] });
      drawLabel(ctx, view, 'less able, separating', 0, sep.low, { color: BAD_TYPE, dy: -6 });
      drawSegment(ctx, view, share, 30, share, 88, { color: MONEY, width: 1.5 });
      drawPoint(ctx, view, share, pool, { color: '#f8fafc', r: 5 });
      drawPoint(ctx, view, share, sep.high, { color: GOOD_TYPE, r: 5 });
      drawPoint(ctx, view, share, sep.low, { color: BAD_TYPE, r: 5 });
      // the intuitive criterion strip: education from 0 to 2.5 years
      const y0 = ch + 46;
      const x0 = 40;
      const x1 = width - 20;
      const ex = (e: number) => x0 + (e / 2.5) * (x1 - x0);
      drawScreenText(ctx, 'From a pool at zero education, a worker who shows up with this much schooling must be able:', 10, ch + 12, { color: ECON.text, font: FONT });
      ctx.fillStyle = GOOD_SOFT;
      ctx.fillRect(ex(devLo), y0 - 12, ex(Math.min(2.5, devHi)) - ex(devLo), 24);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y0);
      ctx.stroke();
      for (let e = 0; e <= 2.5; e += 0.5) drawScreenText(ctx, `${e} yr`, ex(e), y0 + 16, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, `too costly to fake for the less able (> ${devLo.toFixed(2)})`, ex(devLo), y0 - 16, { color: BAD_TYPE, baseline: 'bottom', font: TINY });
      drawScreenText(ctx, `worth it to the able (< ${devHi.toFixed(2)})`, ex(Math.min(2.5, devHi)), y0 + 30, { color: GOOD_TYPE, align: 'right', font: TINY });
    },
    [share, costHigh]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`With ${Math.round(share * 100)}% able workers, pooling pays everyone $${pool.toFixed(0)}k; separating pays the able $${sep.high.toFixed(0)}k after schooling and the rest $${sep.low}k.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`$${sep.high.toFixed(0)}k`} label="able worker, after schooling" tone="cyan" />
          <DemoStat value={`$${pool.toFixed(0)}k`} label="everyone, if pooled" />
          <DemoStat value={`${Math.round(crossing * 100)}%`} label="able share above which pooling is better for all" />
        </div>
        <DemoCallout>
          {share > crossing ? (
            <>
              With {Math.round(share * 100)}% able workers the average wage, ${pool.toFixed(0)}k, beats what the able keep after
              schooling, ${sep.high.toFixed(0)}k. Everyone would be better off if nobody signaled. Yet the pool unravels: any able
              worker who gets {devLo.toFixed(2)} years of school is unmistakable, and is paid $80k.
            </>
          ) : (
            <>
              With few able workers, pooling pays only ${pool.toFixed(0)}k, so the able gain by signaling. The less able lose: they
              would get ${pool.toFixed(0)}k in a pool but only $40k once the able set themselves apart.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Share of able workers (or drag on the chart)" value={share} displayValue={`${Math.round(share * 100)}%`} min={0.02} max={0.98} step={0.01} onValueChange={setShare} />
          <LabeledSlider label="Cost of a year of school for an able worker" value={costHigh} displayValue={`$${costHigh}k`} min={10} max={38} step={1} onValueChange={setCostHigh} tone="cyan" />
        </div>
        <DemoNote>
          Same workers as above: $80k or $40k productivity, school costs $40k a year for the less able. The least-cost separating
          requirement is {eMin.toFixed(2)} years. A pooling equilibrium can sustain any common schooling up to{' '}
          {poolingMax(m).toFixed(2)} years if employers treat anyone with less as less able, but every such pool fails the intuitive
          criterion.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
