'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, refLine, series, useOnScreen, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { Playback } from '@/components/EmergentEconomies/shared/Playback';
import { FORMATS, FORMAT_NAMES, uniformExpectedRevenue, type AuctionFormat } from '@/lib/auctions-and-market-design/auctions';
import { histogram, revenueStreams } from '@/lib/auctions-and-market-design/revenue';
import { mean, mulberry32, runningMean, stdev } from '@/lib/auctions-and-market-design/random';
import { FORMAT_INK, INK, dollars } from '../shared/ink';
import { bars, legend, sx, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * A Monte Carlo race. Each format runs on its own fresh bidders, auction
 * after auction, and the running average revenue of each is drawn. All
 * four close in on (n−1)/(n+1), the expected second-highest value. Below,
 * the distribution of revenue: the same mean, but first-price revenue is
 * much less spread out than second-price revenue.
 */

const HEIGHT = 400;
const CAP = 20000;
const empty = (): Record<AuctionFormat, number[]> => ({ english: [], dutch: [], 'first-price': [], 'second-price': [] });

export function RevenueRace() {
  const [n, setN] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [, setTick] = useState(0);
  const streamsRef = useRef(empty());
  const randRef = useRef(mulberry32(17));
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const count = streamsRef.current.english.length;

  function add(k: number) {
    const room = CAP - streamsRef.current.english.length;
    if (room <= 0) {
      setPlaying(false);
      return;
    }
    revenueStreams(randRef.current, n, Math.min(k, room), streamsRef.current);
    setTick((t) => t + 1);
  }

  function reset(nextN = n) {
    streamsRef.current = empty();
    randRef.current = mulberry32(17 + nextN);
    setPlaying(false);
    setTick((t) => t + 1);
  }

  useAnimationFrame(() => add(count < 200 ? 2 : count < 2000 ? 20 : 120), visible && playing);

  const target = uniformExpectedRevenue(n);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const s = streamsRef.current;
      const topH = Math.round(height * 0.55);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: topH - 8 }, 'Running average revenue', { padLeft: 46, padBottom: 18 });
      const lo = Math.max(0, target - 0.25);
      const hi = Math.min(1, target + 0.25);
      yTicks(ctx, b, [lo, target, hi].map((v) => Math.round(v * 100) / 100), lo, hi, (v) => dollars(v));
      refLine(ctx, b, target, lo, hi, INK.value, `(n−1)/(n+1) = ${dollars(target, 1)}`);
      for (const f of FORMATS) {
        const rm = runningMean(s[f]);
        // thin the line for drawing
        const step = Math.max(1, Math.floor(rm.length / 600));
        const pts = rm.filter((_, i) => i % step === 0);
        series(ctx, b, pts, lo, hi, { color: FORMAT_INK[f], width: 1.75 });
      }
      legend(ctx, b.x + 8, b.y + 4, FORMATS.map((f) => [FORMAT_INK[f], FORMAT_NAMES[f]] as [string, string]), b.w - 16);
      if (count === 0) drawScreenText(ctx, 'press Play', b.x + b.w / 2, b.y + b.h / 2, { color: INK.muted, align: 'center', font: TINY });
      drawScreenText(ctx, `${count.toLocaleString('en-US')} auctions each →`, b.x + b.w, b.y + b.h + 4, { color: INK.muted, align: 'right', font: TINY });
      // histograms of first-price and second-price revenue (Dutch and English are the same games)
      const hb = panel(ctx, { x: 8, y: topH + 6, w: width - 16, h: height - topH - 14 }, 'How each auction’s revenue is spread', { padLeft: 46, padBottom: 18 });
      const a: Axes = { b: hb, xlo: 0, xhi: 1, ylo: 0, yhi: 1 };
      xTicks(ctx, a, [0, 0.25, 0.5, 0.75, 1], (v) => dollars(v));
      const hf = histogram(s['first-price'], 0, 1, 40);
      const hs = histogram(s['second-price'], 0, 1, 40);
      const max = Math.max(1, ...hf, ...hs);
      bars(ctx, a, hs, max, 'rgba(167, 139, 250, 0.55)');
      bars(ctx, a, hf, max, 'rgba(251, 146, 60, 0.55)');
      if (count > 0) {
        for (const [f, c] of [['first-price', FORMAT_INK['first-price']], ['second-price', FORMAT_INK['second-price']]] as const) {
          const m = mean(s[f]);
          ctx.strokeStyle = c;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx(a, m), hb.y);
          ctx.lineTo(sx(a, m), hb.y + hb.h);
          ctx.stroke();
        }
      }
      legend(ctx, hb.x + 8, hb.y + 2, [
        [FORMAT_INK['first-price'], 'first price (and Dutch)'],
        [FORMAT_INK['second-price'], 'second price (and English)'],
      ], hb.w - 16);
    },
    [count, n]
  );

  const s = streamsRef.current;
  const means = FORMATS.map((f) => mean(s[f]));
  const spread = Math.max(...means) - Math.min(...means);
  const sdF = stdev(s['first-price']);
  const sdS = stdev(s['second-price']);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Running average revenue of four auction formats after ${count} auctions each.`} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FORMATS.map((f, i) => (
            <DemoStat key={f} value={count ? dollars(means[i], 2) : '—'} label={FORMAT_NAMES[f]} />
          ))}
        </div>
        <DemoCallout>
          {count === 0 ? (
            <>Each format sells to its own fresh set of {n} bidders, again and again. The white dashed line is the theory’s prediction. Press Play.</>
          ) : count < 300 ? (
            <>After only {count} auctions the averages still wander: single auctions vary a lot. Keep going.</>
          ) : (
            <>
              After {count.toLocaleString('en-US')} auctions each the four averages are within {dollars(spread, 2)} of each other and of {dollars(target, 2)}. Yet
              the histograms differ: second-price revenue spreads from $0 to $100 (standard deviation {dollars(sdS, 1)}), first-price revenue clusters
              tightly ({dollars(sdF, 1)}). Same mean, different risk for the seller.
            </>
          )}
        </DemoCallout>
        <Playback playing={playing} onPlayingChange={setPlaying} onStep={() => add(1000)} stepLabel="Add 1,000" onReset={() => reset()} />
        <LabeledSlider
          label="Bidders in each auction"
          value={n}
          min={2}
          max={10}
          step={1}
          onValueChange={(v) => {
            setN(v);
            reset(v);
          }}
        />
        <DemoNote>
          Values are uniform on $0–$100 and every bidder plays the equilibrium of its format. Each format draws its own bidders, so the four lines are
          independent; on identical bidders English and second price would agree exactly, as would Dutch and first price. Capped at {CAP.toLocaleString('en-US')}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
