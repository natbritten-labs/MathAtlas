'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { packageOutcome, saaStats } from '@/lib/auctions-and-market-design/spectrum';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { axes, dot, legend, line, niceTicks, ticks, vMarker, xy } from '../Reserve/chart';

/**
 * The national bidder's dilemma over many auctions. Local values are drawn
 * at random (uniform up to a chosen maximum), and for each limit the SAA is
 * run on the same 400 draws. Amber: her expected profit; rose: her chance of
 * being left exposed; emerald: the share of the best possible value the
 * auction realises. Dashed lines: the same with package bidding.
 */

const SINGLE = 0.3;
const PAIR = 1.6;
const BASE = { single: SINGLE, pair: PAIR, increment: 0.02 };
const N = 400;
const RAW = (() => {
  const rand = mulberry32(99);
  return Array.from({ length: N }, () => [rand(), rand()] as [number, number]);
})();
const LIMITS = Array.from({ length: 33 }, (_, i) => (2 * i) / 32);

export function ExposureMap() {
  const [localMax, setLocalMax] = useState(1);
  const [limit, setLimit] = useState(1.6);
  const draws = useMemo(() => RAW.map(([a, b]) => [a * localMax, b * localMax] as [number, number]), [localMax]);
  const curve = useMemo(() => LIMITS.map((l) => ({ l, ...saaStats(BASE, l, draws) })), [draws]);
  const here = useMemo(() => saaStats(BASE, limit, draws), [draws, limit]);
  const pkg = useMemo(() => {
    let profit = 0;
    let welfare = 0;
    let best = 0;
    for (const [a, b] of draws) {
      const o = packageOutcome({ pair: PAIR, localA: a, localB: b });
      profit += o.nationalProfit;
      welfare += o.welfare;
      best += Math.max(PAIR, a + b, SINGLE + Math.max(a, b));
    }
    return { profit: profit / draws.length, efficiency: best > 0 ? welfare / best : 1 };
  }, [draws]);
  const bestLimit = curve.reduce((a, c) => (c.profit > a.profit ? c : a));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const half = Math.floor((height - 24) / 2);
      // top: profit
      const b1 = panel(ctx, { x: 8, y: 8, w: width - 16, h: half }, 'National bidder’s expected profit', { padLeft: 46, padBottom: 22 });
      const lo = Math.min(-0.1, ...curve.map((c) => c.profit));
      const hi = Math.max(0.2, pkg.profit, ...curve.map((c) => c.profit)) * 1.1;
      const p1 = xy({ x: b1.x, y: b1.y + 16, w: b1.w, h: b1.h - 16 }, 0, 2, lo, hi);
      axes(ctx, p1, ticks(0, 2, width < 500 ? 4 : 8), niceTicks(lo, hi, 3), (v) => `${dollars(v)}m`, (v) => `${dollars(v)}m`);
      legend(ctx, b1.x, b1.y, b1.w, [
        [INK.you, 'simultaneous ascending'],
        [INK.value, 'package bidding'],
      ]);
      ctx.strokeStyle = INK.muted;
      ctx.beginPath();
      ctx.moveTo(p1.box.x, p1.sy(0));
      ctx.lineTo(p1.box.x + p1.box.w, p1.sy(0));
      ctx.stroke();
      line(ctx, p1, [[0, pkg.profit], [2, pkg.profit]], INK.value, { width: 1.5, dash: [6, 4] });
      line(ctx, p1, curve.map((c) => [c.l, c.profit] as [number, number]), INK.you, { width: 2.5 });
      vMarker(ctx, p1, limit, INK.price);
      dot(ctx, p1.sx(limit), p1.sy(here.profit), 5, INK.you, INK.background);
      // bottom: exposure and efficiency
      const b2 = panel(ctx, { x: 8, y: 16 + half, w: width - 16, h: half }, 'Chance of exposure, and share of the best value realised', { padLeft: 46, padBottom: 26 });
      const p2 = xy({ x: b2.x, y: b2.y + 16, w: b2.w, h: b2.h - 16 }, 0, 2, 0, 1);
      axes(ctx, p2, ticks(0, 2, width < 500 ? 4 : 8), ticks(0, 1, 2), (v) => `${dollars(v)}m`, (v) => `${Math.round(v * 100)}%`, { xLabel: 'her limit for A + B' });
      legend(ctx, b2.x, b2.y, b2.w, [
        [INK.bad, 'exposed'],
        [INK.good, 'efficiency'],
      ]);
      line(ctx, p2, [[0, pkg.efficiency], [2, pkg.efficiency]], INK.good, { width: 1.25, dash: [6, 4] });
      line(ctx, p2, curve.map((c) => [c.l, c.exposure] as [number, number]), INK.bad, { width: 2.25 });
      line(ctx, p2, curve.map((c) => [c.l, c.efficiency] as [number, number]), INK.good, { width: 2.25 });
      vMarker(ctx, p2, limit, INK.price);
      drawScreenText(ctx, 'dashed: with package bids', p2.box.x + p2.box.w - 4, p2.sy(pkg.efficiency) + 3, { color: INK.good, align: 'right', font: TINY });
    },
    [curve, pkg, limit, here]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 420 }} role="img" aria-label={`At a limit of ${dollars(limit)} million the national bidder expects ${dollars(here.profit)} million, is exposed ${(here.exposure * 100).toFixed(0)}% of the time.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${dollars(here.profit, 1)}m`} label="her expected profit" tone="amber" alarming={here.profit < 0} />
          <DemoStat value={`${(here.exposure * 100).toFixed(1)}%`} label="auctions where she is exposed" alarming={here.exposure > 0.15} />
          <DemoStat value={`${(here.efficiency * 100).toFixed(1)}%`} label="efficiency" tone="emerald" />
          <DemoStat value={`${dollars(pkg.profit, 1)}m · ${(pkg.efficiency * 100).toFixed(1)}%`} label="with package bids: profit · efficiency" />
        </div>
        <DemoCallout>
          {limit <= SINGLE + 0.02 ? (
            <>
              A limit this low never risks anything, but she wins the pair only when both locals are weak. Expected profit{' '}
              {dollars(here.profit, 1)}m.
            </>
          ) : here.exposure > 0.05 ? (
            <>
              Bidding up to {dollars(limit)}m for the pair, she is left holding a single overpriced licence in{' '}
              {(here.exposure * 100).toFixed(0)}% of auctions.{' '}
              {bestLimit.l < PAIR - 0.1 ? (
                <>
                  Her best limit here is about {dollars(bestLimit.l)}m, well short of the {dollars(PAIR)}m the pair is worth: fear of
                  exposure makes her bid timidly, and the auction loses value it could have created.
                </>
              ) : (
                <>
                  Even so, her best limit is still about {dollars(bestLimit.l)}m: the losses are not yet big enough to make her hold back.
                  Make the locals stronger still.
                </>
              )}
            </>
          ) : (
            <>
              At {dollars(limit)}m exposure is rare. Raise the locals’ maximum value to make them tougher and watch the rose curve
              climb.
            </>
          )}{' '}
          With package bids she can never be stuck with one licence, and she earns {dollars(pkg.profit, 1)}m on average.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Her limit for A + B" value={limit} displayValue={`${dollars(limit)}m`} min={0} max={2} step={0.02} onValueChange={setLimit} />
          <LabeledSlider label="Locals’ highest possible value" value={localMax} displayValue={`${dollars(localMax)}m`} min={0.3} max={1.6} step={0.05} onValueChange={setLocalMax} tone="cyan" />
        </div>
        <DemoNote>
          Each curve runs the auction from the previous demo on the same 400 seeded draws of local values, uniform between $0 and the
          maximum. Package bidding: she bids for “A and B or nothing”; she wins if the pair is worth more to her than the two locals’
          values combined, and then pays that combined value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
