'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { firstPriceBid, firstPriceExpectedProfit, firstPriceWinChance } from '@/lib/auctions-and-market-design/auctions';
import { INK, dollars, niceTicks, tickDollars } from '../shared/ink';
import { band, curve, dot, legend, vMark, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * The trade-off in a first-price auction. Bid b with value v against n − 1
 * equilibrium rivals: you win with probability P(b) and keep v − b. The
 * expected profit (v − b)·P(b) is a hill whose top is at (n−1)/n · v. The
 * chance of winning (sky) and the margin (violet) pull in opposite
 * directions; the hill (amber) is their product.
 */

const HEIGHT = 300;

export function ProfitHill() {
  const [value, setValue] = useState(0.8);
  const [bid, setBid] = useState(0.7);
  const [n, setN] = useState(3);

  const star = firstPriceBid(value, n);
  const mine = firstPriceExpectedProfit(value, bid, n);
  const best = firstPriceExpectedProfit(value, star, n);
  const p = firstPriceWinChance(bid, n);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Expected profit of each bid', { padLeft: 46, padBottom: 34 });
      // more headroom on narrow screens, where the legend wraps onto two lines
      const yMax = Math.max(0.05, best) * (width < 560 ? 1.8 : 1.4);
      const a: Axes = { b, xlo: 0, xhi: 1, ylo: Math.min(-0.03, firstPriceExpectedProfit(value, 1, n) * 1.1), yhi: yMax };
      const ticks = niceTicks(a.ylo, best * 1.05, 3);
      yTicks(ctx, b, ticks, a.ylo, a.yhi, tickDollars(ticks));
      xTicks(ctx, a, [0, 0.25, 0.5, 0.75, 1], (v) => dollars(v));
      drawScreenText(ctx, 'your bid →', b.x + b.w, b.y + b.h + 16, { color: INK.muted, align: 'right', font: TINY });
      // win chance and margin, rescaled to the profit axis for shape
      const scale = yMax * 0.9;
      curve(ctx, a, (x) => firstPriceWinChance(x, n) * scale, { color: INK.rival, width: 1.25, dash: [4, 4] });
      curve(ctx, a, (x) => Math.max(0, value - x) * (scale / Math.max(value, 0.05)), { color: INK.seller, width: 1.25, dash: [4, 4], to: value });
      band(ctx, a, () => 0, (x) => Math.max(0, firstPriceExpectedProfit(value, x, n)), 0, value, INK.youSoft);
      curve(ctx, a, (x) => firstPriceExpectedProfit(value, x, n), { color: INK.you, width: 3, steps: 300 });
      vMark(ctx, a, star, INK.good, `best bid ${dollars(star)}`, { align: star > 0.7 ? 'right' : 'left' });
      vMark(ctx, a, value, INK.value, 'value', { align: value > 0.85 ? 'right' : 'left', dash: [2, 3] });
      dot(ctx, a, star, best, INK.good, 5);
      dot(ctx, a, bid, mine, INK.you, 6);
      legend(ctx, b.x + 8, b.y + 14, [
        [INK.you, 'expected profit'],
        [INK.rival, 'chance of winning (scaled)'],
        [INK.seller, 'margin if you win (scaled)'],
      ], b.w - 16);
    },
    [value, bid, n]
  );

  const off = bid - star;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Expected profit hill with peak at ${dollars(star)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${Math.round(p * 100)}%`} label="chance your bid wins" tone="cyan" />
          <DemoStat value={dollars(Math.max(0, value - bid))} label="kept if you win" tone="violet" />
          <DemoStat value={dollars(mine, 1)} label="expected profit" tone="amber" alarming={mine < 0} />
          <DemoStat value={dollars(best, 1)} label={`at the best bid, ${dollars(star)}`} tone="emerald" />
        </div>
        <DemoCallout>
          {bid >= value ? (
            <>At or above your value every win costs at least what it is worth, so expected profit is zero or negative however often you win.</>
          ) : Math.abs(off) < 0.01 ? (
            <>
              You are on the summit: bid {dollars(star)}, which is {n - 1}/{n} of your value. Raising your bid by a dollar would add as much in extra
              wins as it costs on the wins you already had.
            </>
          ) : off > 0 ? (
            <>
              You win {Math.round(p * 100)}% of the time but keep only {dollars(value - bid)}. Shading another {dollars(off)} would give up a few wins
              and more than pay for them.
            </>
          ) : (
            <>You keep {dollars(value - bid)} when you win, but you win only {Math.round(p * 100)}% of the time. Bid {dollars(-off)} more.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Your value" value={value} displayValue={dollars(value)} min={0.05} max={1} step={0.01} onValueChange={setValue} />
          <LabeledSlider label="Your bid" value={bid} displayValue={dollars(bid)} min={0} max={1} step={0.01} onValueChange={setBid} />
          <LabeledSlider label="Bidders, including you" value={n} min={2} max={12} step={1} onValueChange={setN} />
        </div>
        <DemoNote>
          Rivals’ values are uniform on $0–$100 and they bid (n−1)/n of them, so a bid b beats one rival with probability min(1, nb/(n−1)) and
          beats them all with that to the power n − 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
