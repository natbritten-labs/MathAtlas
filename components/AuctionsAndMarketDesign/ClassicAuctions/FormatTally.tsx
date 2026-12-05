'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, type Box } from '@/components/EmergentEconomies/shared/sim';
import { FORMATS, FORMAT_NAMES, tallyFormats, uniformExpectedRevenue } from '@/lib/auctions-and-market-design/auctions';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { FORMAT_INK, INK, dollars } from '../shared/ink';

/**
 * Thousands of auctions of each format on the same bidders: the average
 * price, how often the highest value wins, and what the winner keeps. With
 * every bidder playing equilibrium the four columns match. Make some
 * bidders naive (they bid their value whatever the format) and only the
 * Dutch and first-price auctions change: honesty is the equilibrium of the
 * other two, so naive bidders there are already playing perfectly.
 */

const HEIGHT = 260;
const SHORT: Record<string, string> = { english: 'Eng', dutch: 'Dutch', 'first-price': '1st', 'second-price': '2nd' };

export function FormatTally() {
  const [n, setN] = useState(4);
  const [a, setA] = useState(1);
  const [naive, setNaive] = useState(0);
  const [trials, setTrials] = useState(0);

  const tally = useMemo(() => tallyFormats(mulberry32(31), n, a, trials, naive), [n, a, naive, trials]);
  const ran = trials > 0;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const gap = 8;
      const w = (width - 16 - 2 * gap) / 3;
      const charts: { title: string; get: (f: (typeof FORMATS)[number]) => number; max: number; fmt: (v: number) => string }[] = [
        { title: 'Average price', get: (f) => tally[f].meanPrice, max: 1, fmt: (v) => dollars(v) },
        { title: 'Highest value wins', get: (f) => tally[f].efficiency, max: 1, fmt: (v) => `${Math.round(v * 100)}%` },
        { title: 'Winner keeps', get: (f) => tally[f].winnerProfit, max: 0.5, fmt: (v) => dollars(v) },
      ];
      charts.forEach((c, k) => {
        const box: Box = { x: 8 + k * (w + gap), y: 8, w, h: height - 16 };
        const b = panel(ctx, box, c.title, { padLeft: 8, padBottom: 16 });
        const bw = b.w / FORMATS.length;
        FORMATS.forEach((f, i) => {
          const v = ran ? c.get(f) : 0;
          const h = Math.max(0, Math.min(1, v / c.max)) * (b.h - 14);
          ctx.fillStyle = FORMAT_INK[f];
          ctx.fillRect(b.x + i * bw + 3, b.y + b.h - h, bw - 6, h);
          if (ran && bw > 26) drawScreenText(ctx, c.fmt(v), b.x + (i + 0.5) * bw, b.y + b.h - h - 2, { color: INK.text, align: 'center', baseline: 'bottom', font: TINY });
          drawScreenText(ctx, SHORT[f], b.x + (i + 0.5) * bw, b.y + b.h + 2, { color: INK.muted, align: 'center', font: TINY });
        });
        if (!ran) drawScreenText(ctx, 'press Run', b.x + b.w / 2, b.y + b.h / 2, { color: INK.muted, align: 'center', font: TINY });
      });
    },
    [tally, ran]
  );

  const fp = tally['first-price'];
  const sp = tally['second-price'];

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label="Average price, efficiency and winner profit for the four auction formats." />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={trials.toLocaleString('en-US')} label="auctions of each format" />
          <DemoStat value={ran ? dollars(sp.meanPrice, 1) : '—'} label="English and second price" tone="violet" />
          <DemoStat value={ran ? dollars(fp.meanPrice, 1) : '—'} label="Dutch and first price" tone="orange" />
        </div>
        <DemoCallout>
          {!ran ? (
            <>Press Run 1,000 auctions. Each auction draws {n} values and runs all four formats on them, every bidder playing her equilibrium strategy.</>
          ) : naive > 0 ? (
            <>
              With {Math.round(naive * 100)}% of bidders naive, the English and second-price columns do not move: bidding your value is already
              right there. In the Dutch and first-price auctions the naive bidders win too often and keep nothing, so the highest value wins only{' '}
              {Math.round(fp.efficiency * 100)}% of the time and the price rises to {dollars(fp.meanPrice)}.
            </>
          ) : a === 1 ? (
            <>
              Same bidders, four rulebooks, and the averages agree: about {dollars(uniformExpectedRevenue(n))}, the expected second-highest value of {n}{' '}
              uniform draws. The highest value wins every time in every format.
            </>
          ) : (
            <>
              Skewing the values changes how much bidders shade in the first-price auction, but the averages still match:{' '}
              {dollars(fp.meanPrice)} against {dollars(sp.meanPrice)}.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setTrials((t) => Math.min(20000, t + 1000))}>
            Run 1,000 auctions
          </ActionButton>
          <ActionButton onClick={() => setTrials(0)}>Reset</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Bidders" value={n} min={2} max={10} step={1} onValueChange={setN} />
          <LabeledSlider
            label="High values are common"
            value={a}
            displayValue={a === 1 ? 'uniform' : `F(v) = v^${a.toFixed(1)}`}
            min={0.5}
            max={3}
            step={0.5}
            onValueChange={setA}
          />
          <LabeledSlider label="Naive bidders" value={naive} displayValue={`${Math.round(naive * 100)}%`} min={0} max={1} step={0.1} onValueChange={setNaive} />
        </div>
        <DemoNote>
          Values follow F(v) = v<sup>a</sup> on $0–$100. Equilibrium first-price and Dutch bids are a(n−1)/(a(n−1)+1) of value; {FORMAT_NAMES.english} and
          second-price bidders bid their values. The tally is capped at 20,000 auctions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
