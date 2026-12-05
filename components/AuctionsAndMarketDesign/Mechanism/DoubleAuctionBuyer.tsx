'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT } from '@/components/EmergentEconomies/shared/sim';
import { bestBidOnGrid } from '@/lib/auctions-and-market-design/auctions';
import { buyerExpectedGain, csAsk, csBid, doubleAuction } from '@/lib/auctions-and-market-design/mechanism';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars, niceTicks, tickDollars } from '../shared/ink';
import { chartFrame, plotCurve } from './frame';

/**
 * You are the buyer in a split-the-difference double auction: you bid, the
 * seller asks, and if your bid covers the ask you trade at the midpoint.
 * The seller plays the Chatterjee–Samuelson strategy, asking 2c/3 + 1/4.
 */

const HEIGHT = 300;

interface Tally {
  rounds: number;
  mine: number;
  truthful: number;
  equilibrium: number;
  trades: number;
  missed: number;
}

const EMPTY: Tally = { rounds: 0, mine: 0, truthful: 0, equilibrium: 0, trades: 0, missed: 0 };

export function DoubleAuctionBuyer() {
  const [value, setValue] = useState(0.75);
  const [bid, setBid] = useState(0.75);
  const [tally, setTally] = useState<Tally>(EMPTY);
  const [seed, setSeed] = useState(1);

  const gain = (b: number) => buyerExpectedGain(value, b, 800);
  const best = useMemo(() => bestBidOnGrid((b) => buyerExpectedGain(value, b, 300), 0, 1, 400), [value]);
  const yMax = Math.max(0.02, gain(best) * 1.3);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // round joins keep the text halo from growing spikes on small digits
      ctx.lineJoin = 'round';
      const f = chartFrame(
        ctx,
        { x: 8, y: 8, w: width - 16, h: height - 16 },
        'Your expected gain from each bid',
        { lo: 0, hi: 1, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (v) => dollars(v), label: 'your bid' },
        { lo: 0, hi: yMax, ticks: niceTicks(0, yMax * 0.9, 3), fmt: tickDollars(niceTicks(0, yMax * 0.9, 3)) }
      );
      ctx.fillStyle = 'rgba(56,189,248,0.10)';
      ctx.fillRect(f.sx(csAsk(0)), f.b.y, f.sx(csAsk(1)) - f.sx(csAsk(0)), f.b.h);
      drawScreenText(ctx, 'range of seller asks', f.sx(csAsk(1)) - 4, f.b.y + f.b.h - 14, { color: INK.rival, align: 'right', font: FONT });
      plotCurve(ctx, f, (b) => Math.max(0, gain(b)), 0, 1, INK.good, 2.5);
      const mark = (x: number, color: string, label: string, dy: number) => {
        ctx.strokeStyle = color;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(f.sx(x), f.b.y);
        ctx.lineTo(f.sx(x), f.b.y + f.b.h);
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, label, f.sx(x) + 4, f.b.y + dy, { color, font: FONT });
      };
      mark(value, INK.value, 'your value', 4);
      mark(csBid(value), INK.good, 'equilibrium bid', 19);
      ctx.fillStyle = INK.you;
      ctx.beginPath();
      ctx.arc(f.sx(bid), f.sy(Math.max(0, gain(bid))), 5, 0, Math.PI * 2);
      ctx.fill();
    },
    [value, bid, yMax]
  );

  const play = (rounds: number) => {
    const rand = mulberry32(seed * 7717 + tally.rounds);
    const t = { ...tally };
    for (let k = 0; k < rounds; k++) {
      const c = rand();
      const ask = csAsk(c);
      const mine = doubleAuction(ask, bid, value, c);
      t.mine += mine.buyerGain;
      t.truthful += doubleAuction(ask, value, value, c).buyerGain;
      t.equilibrium += doubleAuction(ask, csBid(value), value, c).buyerGain;
      if (mine.trade) t.trades++;
      else if (value > c) t.missed++;
      t.rounds++;
    }
    setTally(t);
  };

  const shade = value - bid;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Expected gain against bid for a buyer with value ${dollars(value)}; best bid ${dollars(best)}`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(gain(bid), 2)} label="expected gain of your bid" tone="amber" />
          <DemoStat value={dollars(best)} label={`best bid (theory: ${dollars(csBid(value))})`} />
          <DemoStat value={tally.rounds ? dollars(tally.mine / tally.rounds, 2) : '—'} label={`your average over ${tally.rounds} trades`} />
          <DemoStat value={tally.rounds ? dollars(tally.truthful / tally.rounds, 2) : '—'} label="bidding your value would have made" />
        </div>
        <DemoCallout>
          {tally.rounds > 0 && tally.missed > 0 && bid < csBid(value) - 0.02 ? (
            <>
              You shaded hard: in {tally.missed} of {tally.rounds} meetings the seller’s cost was below your value but your bid did not
              cover the ask, and a gain was lost for both of you. Shading less gives up a little price for more trades.
            </>
          ) : Math.abs(shade) < 0.005 ? (
            <>
              Bidding your value is honest but not optimal: when you trade, the price is the midpoint, so a higher bid raises what
              you pay. Your best bid is about {dollars(best)}. The seller shades too, and some trades that would create value never
              happen. That lost value is what Myerson and Satterthwaite proved no balanced mechanism can recover.
            </>
          ) : (
            <>
              You are bidding {dollars(Math.abs(shade))} {shade > 0 ? 'below' : 'above'} your value. The best bid here, about{' '}
              {dollars(best)}, matches the Chatterjee–Samuelson strategy 2v/3 + 1/12. Press Trade to see how your bid does against
              a stream of sellers.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Your value for the good" value={value} displayValue={dollars(value)} min={0} max={1} step={0.01} onValueChange={(v) => { setValue(v); setTally(EMPTY); }} />
          <LabeledSlider label="Your bid" value={bid} displayValue={dollars(bid)} min={0} max={1} step={0.01} onValueChange={(v) => { setBid(v); setTally(EMPTY); }} tone="amber" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => play(20)}>
            Trade with 20 sellers
          </ActionButton>
          <ActionButton onClick={() => setBid(Math.round(csBid(value) * 100) / 100)}>Use the equilibrium bid</ActionButton>
          <ActionButton
            onClick={() => {
              setTally(EMPTY);
              setSeed((s) => s + 1);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Seller costs are uniform from $0 to $100; the seller asks 2c/3 + $25, so asks run from $25 to $91.67. You trade if your
          bid is at least the ask, at the average of the two. Equilibrium bidding averaged {tally.rounds ? dollars(tally.equilibrium / tally.rounds, 2) : '—'} on the same sellers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
