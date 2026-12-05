'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { bestBidOnGrid, secondPriceProfitAgainst, type RivalBehaviour } from '@/lib/auctions-and-market-design/auctions';
import { INK, SERIES, dollars, niceTicks, tickDollars } from '../shared/ink';
import { curve, dot, legend, vMark, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * Expected second-price profit as a function of your bid, against rivals
 * who bid their values, overbid by 30% or shade to 60%. The three curves
 * have different heights, because the competition differs, but every one
 * peaks at your value: the best bid does not depend on what the rivals do.
 */

const HEIGHT = 300;
const BEHAVIOURS: { value: RivalBehaviour; label: string; color: string }[] = [
  { value: 'truthful', label: 'Rivals bid their values', color: SERIES[0] },
  { value: 'overbid', label: 'Rivals overbid 30%', color: SERIES[3] },
  { value: 'shade', label: 'Rivals shade to 60%', color: SERIES[4] },
];

export function ProfitCurve() {
  const [value, setValue] = useState(0.55);
  const [bid, setBid] = useState(0.35);
  const [n, setN] = useState(3);
  const [behaviour, setBehaviour] = useState<RivalBehaviour>('truthful');

  const profit = (b: number, beh = behaviour) => secondPriceProfitAgainst(value, b, n, beh, 300);
  const mine = profit(bid);
  const best = profit(value);
  const argmax = bestBidOnGrid((b) => profit(b), 0, 1.3, 260);
  const maxY = Math.max(0.05, ...BEHAVIOURS.map((x) => profit(value, x.value))) * 1.7;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Expected profit of each bid', { padLeft: 46, padBottom: 34 });
      // the lowest point of any of the three curves is at the highest bid
      const ylo = Math.min(-0.02, ...BEHAVIOURS.map((x) => profit(1.3, x.value) * 1.1));
      const a: Axes = { b, xlo: 0, xhi: 1.3, ylo, yhi: maxY };
      const ticks = niceTicks(ylo, maxY * 0.8, 6);
      yTicks(ctx, b, ticks, a.ylo, a.yhi, tickDollars(ticks));
      xTicks(ctx, a, [0, 0.25, 0.5, 0.75, 1, 1.25], (v) => dollars(v));
      drawScreenText(ctx, 'your bid →', b.x + b.w, b.y + b.h + 16, { color: INK.muted, align: 'right', font: TINY });
      for (const x of BEHAVIOURS) {
        const sel = x.value === behaviour;
        curve(ctx, a, (bb) => profit(bb, x.value), { color: x.color, width: sel ? 3 : 1.25, dash: sel ? undefined : [4, 4], steps: 130 });
        const peak = profit(value, x.value);
        dot(ctx, a, value, peak, x.color, sel ? 5 : 3);
      }
      vMark(ctx, a, value, INK.good, 'your value', { align: value > 0.9 ? 'right' : 'left' });
      dot(ctx, a, bid, mine, INK.you, 6);
      legend(ctx, b.x + 8, b.y + 14, BEHAVIOURS.map((x) => [x.color, x.label] as [string, string]), b.w - 16);
    },
    [value, bid, n, behaviour]
  );

  const gap = best - mine;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label="Expected profit against bid in a second-price auction, for three kinds of rival." />
      <DemoControls>
        <OptionGroup aria-label="How rivals bid" options={BEHAVIOURS.map(({ value: v, label }) => ({ value: v, label }))} value={behaviour} onValueChange={setBehaviour} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={dollars(mine, 1)} label="expected profit of your bid" tone="amber" />
          <DemoStat value={dollars(best, 1)} label="expected profit of bidding your value" tone="emerald" />
          <DemoStat value={dollars(argmax)} label="best bid found by search" />
        </div>
        <DemoCallout>
          {Math.abs(bid - value) < 0.006 ? (
            <>Your bid sits on the peak. Switch how the rivals bid: the curve rises or falls, but the peak stays over your value.</>
          ) : (
            <>
              Your bid of {dollars(bid)} gives up {dollars(gap, 1)} of expected profit per auction. {bid > value ? 'Overbidding' : 'Underbidding'} is
              worse against every kind of rival; the search over all bids lands on {dollars(argmax)}, your value, whichever rivals you pick.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Your value" value={value} displayValue={dollars(value)} min={0.05} max={1} step={0.01} onValueChange={setValue} tone="emerald" />
          <LabeledSlider label="Your bid" value={bid} displayValue={dollars(bid)} min={0} max={1.3} step={0.01} onValueChange={setBid} />
          <LabeledSlider label="Bidders, including you" value={n} min={2} max={10} step={1} onValueChange={setN} />
        </div>
        <DemoNote>
          Rival values are uniform on $0–$100. Expected profit is ∫₀ᵇ (v − y) dG(y), where G is the distribution of the highest rival bid, computed
          numerically for each bid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
