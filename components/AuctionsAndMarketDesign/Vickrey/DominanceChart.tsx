'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { secondPricePayoff } from '@/lib/auctions-and-market-design/auctions';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { band, curve, dot, legend, vMark, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * Your payoff in a second-price auction as a function of the highest rival
 * bid, for bidding your value (emerald) and for the bid you choose (amber).
 * The two agree everywhere except between your bid and your value, and
 * there the truthful bid is always the better one: overbid and you win
 * auctions at a loss; underbid and you lose auctions you would have won at
 * a profit. Drawing random rival bids keeps score.
 */

const HEIGHT = 300;

export function DominanceChart() {
  const [value, setValue] = useState(0.6);
  const [bid, setBid] = useState(0.8);
  const [draws, setDraws] = useState<number[]>([]);
  const [seed, setSeed] = useState(5);

  const worse = draws.filter((r) => secondPricePayoff(value, bid, r) < secondPricePayoff(value, value, r) - 1e-12).length;
  const better = draws.filter((r) => secondPricePayoff(value, bid, r) > secondPricePayoff(value, value, r) + 1e-12).length;
  const lost = draws.reduce((s, r) => s + secondPricePayoff(value, value, r) - secondPricePayoff(value, bid, r), 0);
  const last = draws.at(-1);

  function drawRivals(k: number) {
    const rand = mulberry32(seed);
    setSeed((s) => s + 1);
    setDraws((d) => [...d, ...Array.from({ length: k }, () => rand())].slice(-2000));
  }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Your payoff against the highest rival bid', { padLeft: 46, padBottom: 34 });
      const a: Axes = { b, xlo: 0, xhi: 1, ylo: -0.6, yhi: 0.8 };
      yTicks(ctx, b, [-0.4, 0, 0.4, 0.8], a.ylo, a.yhi, (v) => dollars(v));
      xTicks(ctx, a, [0, 0.25, 0.5, 0.75, 1], (v) => dollars(v));
      drawScreenText(ctx, 'highest rival bid →', b.x + b.w, b.y + b.h + 16, { color: INK.muted, align: 'right', font: TINY });
      // the region where your bid does worse than your value
      const lo = Math.min(bid, value);
      const hi = Math.max(bid, value);
      band(ctx, a, (r) => secondPricePayoff(value, bid, r), (r) => secondPricePayoff(value, value, r), lo, hi, INK.badSoft);
      band(ctx, a, (r) => secondPricePayoff(value, value, r), (r) => secondPricePayoff(value, bid, r), lo, hi, INK.badSoft);
      curve(ctx, a, (r) => secondPricePayoff(value, value, r), { color: INK.good, width: 3, steps: 600 });
      curve(ctx, a, (r) => secondPricePayoff(value, bid, r), { color: INK.you, width: 2, dash: [6, 4], steps: 600 });
      vMark(ctx, a, value, INK.good, 'your value', { align: value > 0.8 ? 'right' : 'left' });
      vMark(ctx, a, bid, INK.you, 'your bid', { align: bid > 0.8 ? 'right' : 'left', dash: [2, 3] });
      // recent rival draws as ticks along the zero line
      for (const r of draws.slice(-60)) dot(ctx, a, r, 0, INK.rivalSoft, 2.5);
      if (last !== undefined) dot(ctx, a, last, secondPricePayoff(value, bid, last), INK.rival, 5);
      legend(ctx, b.x + 8, b.y + 14, [
        [INK.good, 'bid your value'],
        [INK.you, 'your bid'],
        [INK.bad, 'where your bid does worse'],
      ], b.w - 16);
    },
    [value, bid, draws]
  );

  const over = bid > value + 1e-9;
  const under = bid < value - 1e-9;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Payoff of bidding ${dollars(bid)} with value ${dollars(value)} in a second-price auction.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={draws.length} label="random rival bids drawn" />
          <DemoStat value={worse} label="times your bid did worse" alarming={worse > 0} />
          <DemoStat value={better} label="times your bid did better" tone="emerald" />
        </div>
        <DemoCallout>
          {over ? (
            <>
              You are overbidding. Whenever the highest rival bid lands in the rose strip between {dollars(value)} and {dollars(bid)}, you win and pay
              more than the item is worth to you.{draws.length > 0 && ` Over ${draws.length} draws that cost you ${dollars(lost)}, and it never once helped.`}
            </>
          ) : under ? (
            <>
              You are underbidding. Whenever the highest rival bid lands between {dollars(bid)} and {dollars(value)}, you lose an auction you would
              have won at a profit.{draws.length > 0 && ` Over ${draws.length} draws that cost you ${dollars(lost)}, and it never once helped.`}
            </>
          ) : (
            <>
              Bidding exactly your value. The two lines coincide: you win precisely when winning is profitable, and your bid never sets your price.
              Move the bid either way and a rose strip opens up.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Your value" value={value} displayValue={dollars(value)} min={0.05} max={1} step={0.01} onValueChange={setValue} tone="emerald" />
          <LabeledSlider label="Your bid" value={bid} displayValue={dollars(bid)} min={0} max={1} step={0.01} onValueChange={setBid} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => drawRivals(1)}>
            Draw a rival bid
          </ActionButton>
          <ActionButton onClick={() => drawRivals(100)}>Draw 100</ActionButton>
          <ActionButton onClick={() => setDraws([])}>Clear</ActionButton>
        </div>
        <DemoNote>
          Payoff is value minus the highest rival bid if you win, zero if you lose. Rival bids here are drawn uniformly, but the comparison holds for
          any rival bid at all: that is what makes bidding your value dominant, not just optimal on average.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
