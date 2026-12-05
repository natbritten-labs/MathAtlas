'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { bestResponse, gsp, profitOf } from '@/lib/auctions-and-market-design/ads';
import { INK } from '../shared/ink';
import { axes, dot, line, niceTicks, ticks, vMarker, xy } from '../Reserve/chart';

/**
 * A results page with four ad slots, sold by a generalised second-price
 * auction. Ads are ranked by bid × quality; each pays per click the least
 * bid that would keep its position. You are the amber advertiser.
 */

const CTR = [0.1, 0.07, 0.05, 0.03];
const RIVALS = [
  { name: 'Rival 1', bid: 2.4, quality: 0.9 },
  { name: 'Rival 2', bid: 3.1, quality: 0.6 },
  { name: 'Rival 3', bid: 1.6, quality: 1.0 },
  { name: 'Rival 4', bid: 1.2, quality: 0.8 },
  { name: 'Rival 5', bid: 0.8, quality: 0.7 },
];
const MAX_BID = 5;
const per1000 = (clicks: number) => clicks * 1000;
const usd = (v: number) => `$${v.toFixed(2)}`;

export function SearchPage() {
  const [value, setValue] = useState(3);
  const [bid, setBid] = useState(3);
  const [quality, setQuality] = useState(0.8);

  const qualities = useMemo(() => [quality, ...RIVALS.map((r) => r.quality)], [quality]);
  const bids = useMemo(() => [bid, ...RIVALS.map((r) => r.bid)], [bid]);
  const result = gsp(bids, qualities, CTR);
  const profit = profitOf(result, 0, value);
  const curve = useMemo(
    () =>
      Array.from({ length: 201 }, (_, i) => {
        const b = (MAX_BID * i) / 200;
        const r = gsp([b, ...RIVALS.map((x) => x.bid)], qualities, CTR);
        return [b, per1000(profitOf(r, 0, value))] as [number, number];
      }),
    [qualities, value]
  );
  const best = useMemo(() => bestResponse('gsp', bids, qualities, CTR, 0, value, MAX_BID, 500), [bids, qualities, value]);
  const truthful = curve[Math.round((Math.min(value, MAX_BID) / MAX_BID) * 200)][1];
  const slot = result.order.indexOf(0);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // the results page
      const pageH = 172;
      const page = panel(ctx, { x: 8, y: 8, w: width - 16, h: pageH }, 'Search results: sponsored', { padLeft: 10, padBottom: 6 });
      const rowH = (page.h - 4) / CTR.length;
      CTR.forEach((ctr, k) => {
        const i = result.order[k];
        const y = page.y + k * rowH;
        const you = i === 0;
        ctx.fillStyle = you ? INK.youSoft : 'rgba(148, 163, 184, 0.06)';
        ctx.beginPath();
        ctx.roundRect(page.x, y + 2, page.w, rowH - 4, 5);
        ctx.fill();
        const name = i === undefined ? '(empty)' : you ? 'Your ad' : RIVALS[i - 1].name;
        drawScreenText(ctx, `${k + 1}. ${name}`, page.x + 8, y + rowH / 2, { color: you ? INK.you : INK.rival, baseline: 'middle', font: FONT });
        if (i !== undefined) {
          const info = `bid ${usd(bids[i])} × quality ${qualities[i].toFixed(2)} · pays ${usd(result.pricePerClick[i])}/click`;
          drawScreenText(ctx, width < 520 ? `pays ${usd(result.pricePerClick[i])}` : info, page.x + page.w - 8, y + rowH / 2, { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
        }
        drawScreenText(ctx, `${(ctr * 100).toFixed(0)}% click rate`, page.x + (width < 520 ? 120 : 150), y + rowH / 2, { color: INK.muted, baseline: 'middle', font: TINY });
      });
      // profit curve
      const b = panel(ctx, { x: 8, y: pageH + 16, w: width - 16, h: height - pageH - 24 }, 'Your profit per 1,000 searches against your bid', { padLeft: 46, padBottom: 26 });
      const yMax = Math.max(10, ...curve.map((c) => c[1])) * 1.15;
      const yMin = Math.min(0, ...curve.map((c) => c[1]));
      const p = xy({ x: b.x, y: b.y + 4, w: b.w, h: b.h - 4 }, 0, MAX_BID, yMin, yMax);
      axes(ctx, p, ticks(0, MAX_BID, 5), niceTicks(yMin, yMax, 4), (v) => `$${v.toFixed(0)}`, (v) => `$${v.toFixed(0)}`, { xLabel: 'bid per click' });
      line(ctx, p, curve, INK.you, { width: 2.25 });
      vMarker(ctx, p, value, INK.value, 'bid = value', value > MAX_BID * 0.7 ? 'right' : 'left');
      dot(ctx, p.sx(best.bid), p.sy(per1000(best.profit)), 4, INK.good);
      dot(ctx, p.sx(bid), p.sy(per1000(profit)), 6, INK.you, INK.background);
    },
    [result, curve, bid, value, best, profit, bids, qualities]
  );

  const gain = per1000(best.profit) - truthful;
  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 400 }} role="img" aria-label={`Your ad is in slot ${slot >= 0 ? slot + 1 : 'none'}; profit $${per1000(profit).toFixed(2)} per 1,000 searches.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={slot >= 0 ? `slot ${slot + 1}` : 'no slot'} label="your position" tone="amber" />
          <DemoStat value={usd(result.pricePerClick[0])} label="you pay per click" />
          <DemoStat value={`$${per1000(profit).toFixed(2)}`} label="your profit per 1,000 searches" tone="emerald" alarming={profit < 0} />
        </div>
        <DemoCallout>
          {gain > 0.05 ? (
            <>
              Bidding your value of {usd(value)} earns ${truthful.toFixed(2)} per 1,000 searches, but the green dot shows a bid of{' '}
              {usd(best.bid)} earns ${per1000(best.profit).toFixed(2)}. Under GSP honesty is not the best policy: a lower slot can
              be cheaper by more than the clicks it loses.
            </>
          ) : bid > value + 0.01 ? (
            <>You are bidding above your value per click. If that wins a slot priced above {usd(value)}, every click loses money.</>
          ) : (
            <>
              Here bidding your value happens to be about as good as anything else. Change your value or your quality score and the
              green best bid will move away from it.
            </>
          )}
          {' '}Raising your quality score is like a discount: you rank higher and pay less per click for the same bid.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Your bid per click" value={bid} displayValue={usd(bid)} min={0} max={MAX_BID} step={0.05} onValueChange={setBid} />
          <LabeledSlider label="A click is worth to you" value={value} displayValue={usd(value)} min={0.2} max={MAX_BID} step={0.05} onValueChange={setValue} />
          <LabeledSlider label="Your quality score" value={quality} displayValue={quality.toFixed(2)} min={0.3} max={1.2} step={0.01} onValueChange={setQuality} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setBid(value)}>Bid my value</ActionButton>
          <ActionButton onClick={() => setBid(Math.round(best.bid * 100) / 100)}>Best bid</ActionButton>
        </div>
        <DemoNote>
          Ads are ranked by bid × quality; the ad in slot k pays (next ad’s bid × its quality) ÷ its own quality per click. A slot’s
          clicks are its click rate times the ad’s quality. Rivals’ bids are fixed. The profit curve is computed from the auction at
          201 bids.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
