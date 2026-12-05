'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT } from '@/components/EmergentEconomies/shared/sim';
import { bestBidOnGrid } from '@/lib/auctions-and-market-design/auctions';
import { directMechanismProfit, naiveDirectProfit } from '@/lib/auctions-and-market-design/mechanism';
import { INK, dollars, niceTicks, tickDollars } from '../shared/ink';
import { chartFrame, plotCurve } from './frame';

/**
 * Two "tell us your value" versions of a first-price auction. In one, the
 * mechanism takes your report and bids the equilibrium amount for you; in
 * the other, you pay what you report. Your expected profit from each
 * possible report, against rivals who play their equilibrium.
 */

const HEIGHT = 320;
const DIRECT = INK.good;
const NAIVE = INK.bad;

export function RevelationPrinciple() {
  const [value, setValue] = useState(0.7);
  const [n, setN] = useState(3);
  const [report, setReport] = useState(0.7);

  const direct = (r: number) => directMechanismProfit(value, r, n);
  const naive = (r: number) => naiveDirectProfit(value, r, n);
  const bestDirect = bestBidOnGrid(direct, 0, 1, 1000);
  const bestNaive = bestBidOnGrid(naive, 0, 1, 1000);
  const yMax = Math.max(0.05, direct(value) * 1.25, naive(bestNaive) * 1.25);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // round joins keep the text halo from growing spikes on small digits
      ctx.lineJoin = 'round';
      const f = chartFrame(
        ctx,
        { x: 8, y: 8, w: width - 16, h: height - 16 },
        'Your expected profit from each report',
        { lo: 0, hi: 1, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (v) => dollars(v), label: 'the value you report' },
        { lo: -0.6 * yMax, hi: yMax, ticks: niceTicks(-0.55 * yMax, 0.9 * yMax, 3), fmt: tickDollars(niceTicks(-0.55 * yMax, 0.9 * yMax, 3)) }
      );
      // the true value
      ctx.strokeStyle = INK.value;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(f.sx(value), f.b.y);
      ctx.lineTo(f.sx(value), f.b.y + f.b.h);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'your true value', f.sx(value) + (value > 0.7 ? -4 : 4), f.b.y + f.b.h - 16, { color: INK.value, font: FONT, align: value > 0.7 ? 'right' : 'left' });
      plotCurve(ctx, f, naive, 0, 1, NAIVE, 2);
      plotCurve(ctx, f, direct, 0, 1, DIRECT, 2.5);
      // optima and the reader's report
      for (const [x, fn, c] of [
        [bestDirect, direct, DIRECT],
        [bestNaive, naive, NAIVE],
      ] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(f.sx(x), f.sy(fn(x)), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = INK.you;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.sx(report), f.b.y);
      ctx.lineTo(f.sx(report), f.b.y + f.b.h);
      ctx.stroke();
      drawScreenText(ctx, 'bids for you', f.b.x + 8, f.b.y + 4, { color: DIRECT, font: FONT });
      drawScreenText(ctx, 'you pay your report', f.b.x + 8, f.b.y + 19, { color: NAIVE, font: FONT });
    },
    [value, n, report, yMax, bestDirect, bestNaive]
  );

  const lieGain = direct(report) - direct(value);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Expected profit against reported value: the bidding-for-you mechanism peaks at the true value ${dollars(value)}`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(direct(report), 1)} label="your report, mechanism bids for you" tone="emerald" />
          <DemoStat value={dollars(naive(report), 1)} label="your report, you pay it" tone="rose" />
          <DemoStat value={dollars(bestDirect)} label="best report when it bids for you" />
          <DemoStat value={dollars(bestNaive)} label="best report when you pay it" />
        </div>
        <DemoCallout>
          {Math.abs(report - value) < 0.006 ? (
            <>
              You are telling the truth. In the green mechanism that is the best you can do: it takes your report and bids{' '}
              {Math.round(((n - 1) / n) * 100)}% of it, exactly what you would have bid yourself. In the rose one, paying what you
              report, honesty earns nothing; the best report there is {dollars(bestNaive)}, which is just the shading moved from
              your bid into your report.
            </>
          ) : lieGain < 0 ? (
            <>
              Reporting {dollars(report)} instead of {dollars(value)} costs you {dollars(-lieGain, 1)} of expected profit in the
              green mechanism. It already shades on your behalf, so any further lie {report < value ? 'loses auctions you should win' : 'wins auctions at prices above your value'}.
              That is the revelation principle: build the equilibrium into the rules, and truth becomes the equilibrium.
            </>
          ) : (
            <>Move the report slider and watch the green profit: it never rises above its peak at your true value.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Your true value" value={value} displayValue={dollars(value)} min={0.05} max={1} step={0.01} onValueChange={setValue} />
          <LabeledSlider label="The value you report" value={report} displayValue={dollars(report)} min={0} max={1} step={0.01} onValueChange={setReport} tone="amber" />
          <LabeledSlider label="Bidders" value={n} min={2} max={10} onValueChange={setN} />
        </div>
        <DemoNote>
          Rival values are uniform from $0 to $100 and rivals play the first-price equilibrium. Green: you report r and the
          mechanism bids (n − 1)/n · r; profit (v − bid) · rⁿ⁻¹. Rose: rivals report their values honestly and you pay r if your report is highest; profit (v − r) · rⁿ⁻¹.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
