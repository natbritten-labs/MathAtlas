'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { runMultiUnit, type MultiUnitFormat, type UnitBid } from '@/lib/auctions-and-market-design/multi-unit';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { axes, legend, ticks, xy } from '../Reserve/chart';

/**
 * A bid book for identical units. Every bid is one unit at one price; the
 * reader (amber) bids on two units, six rivals (sky) on one each. Bids are
 * stacked from highest to lowest as a demand staircase; the supply of k
 * units is a vertical line, and the units go to the bids left of it.
 */

const FORMATS: { value: MultiUnitFormat; label: string }[] = [
  { value: 'uniform', label: 'Uniform price' },
  { value: 'pay-as-bid', label: 'Pay as bid' },
  { value: 'vickrey', label: 'Vickrey' },
];

const RIVALS = 6;

export function BidBook() {
  const [format, setFormat] = useState<MultiUnitFormat>('uniform');
  const [k, setK] = useState(3);
  const [value, setValue] = useState(0.7);
  const [b1, setB1] = useState(0.7);
  const [b2, setB2] = useState(0.7);
  const [seed, setSeed] = useState(4);

  const rivals = useMemo(() => {
    const rand = mulberry32(seed * 977);
    return Array.from({ length: RIVALS }, () => Math.round((0.15 + 0.8 * rand()) * 100) / 100);
  }, [seed]);

  const bids: UnitBid[] = useMemo(
    () => [{ bidder: 0, amount: b1 }, { bidder: 0, amount: b2 }, ...rivals.map((v, i) => ({ bidder: i + 1, amount: v }))],
    [b1, b2, rivals]
  );

  const results = useMemo(() => {
    const out = {} as Record<MultiUnitFormat, { units: number; paid: number; surplus: number; revenue: number; price: number }>;
    for (const f of FORMATS) {
      const r = runMultiUnit(f.value, bids, k);
      const units = r.units.get(0) ?? 0;
      const paid = r.paid.get(0) ?? 0;
      let revenue = 0;
      r.paid.forEach((p) => (revenue += p));
      out[f.value] = { units, paid, surplus: units * value - paid, revenue, price: r.clearingPrice };
    }
    return out;
  }, [bids, k, value]);

  // what the reader would get by bidding truthfully on both units, for the callout
  const truthful = useMemo(() => {
    const t: UnitBid[] = [{ bidder: 0, amount: value }, { bidder: 0, amount: value }, ...bids.slice(2)];
    const r = runMultiUnit(format, t, k);
    return (r.units.get(0) ?? 0) * value - (r.paid.get(0) ?? 0);
  }, [bids, format, k, value]);

  const sorted = useMemo(
    () => bids.map((b, i) => ({ ...b, i })).sort((x, y) => y.amount - x.amount || x.i - y.i),
    [bids]
  );
  const res = results[format];
  const priceSetter = sorted[k];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Bids from highest to lowest, one unit each', { padLeft: 44, padBottom: 28 });
      const p = xy({ x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 }, 0, sorted.length, 0, 1);
      axes(ctx, p, [], ticks(0, 1, 4), () => '', (v) => dollars(v));
      legend(ctx, b.x, b.y, b.w, [
        [INK.you, 'your bids'],
        [INK.rival, 'rivals'],
        [INK.price, 'price'],
      ]);
      const w = p.box.w / sorted.length;
      sorted.forEach((bid, j) => {
        const won = j < k;
        const x = p.sx(j);
        ctx.globalAlpha = won ? 1 : 0.35;
        ctx.fillStyle = bid.bidder === 0 ? INK.you : INK.rival;
        ctx.fillRect(x + 2, p.sy(bid.amount), w - 4, p.sy(0) - p.sy(bid.amount));
        ctx.globalAlpha = 1;
        if (format === 'pay-as-bid' && won) {
          ctx.strokeStyle = INK.price;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 2, p.sy(bid.amount));
          ctx.lineTo(x + w - 2, p.sy(bid.amount));
          ctx.stroke();
        }
        drawScreenText(ctx, dollars(bid.amount), x + w / 2, p.sy(0) + 4, { color: bid.bidder === 0 ? INK.you : INK.muted, align: 'center', font: TINY });
      });
      // supply line
      const sx = p.sx(k);
      ctx.strokeStyle = INK.supply;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, p.box.y);
      ctx.lineTo(sx, p.sy(0));
      ctx.stroke();
      drawScreenText(ctx, `${k} unit${k > 1 ? 's' : ''} for sale`, sx + 4, p.box.y + 2, { color: INK.supply, font: TINY });
      if (format === 'uniform' && priceSetter) {
        ctx.strokeStyle = INK.price;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(p.box.x, p.sy(priceSetter.amount));
        ctx.lineTo(p.box.x + p.box.w, p.sy(priceSetter.amount));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, `every winner pays ${dollars(priceSetter.amount)}`, p.box.x + p.box.w - 4, p.sy(priceSetter.amount) - 14, { color: INK.price, align: 'right', font: TINY });
      }
      // your value
      ctx.strokeStyle = INK.value;
      ctx.setLineDash([2, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.box.x, p.sy(value));
      ctx.lineTo(p.box.x + p.box.w, p.sy(value));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `your value ${dollars(value)}`, p.box.x + 4, p.sy(value) - 14, { color: INK.value, font: TINY });
    },
    [sorted, k, format, priceSetter, value]
  );

  const youSetPrice = format === 'uniform' && priceSetter?.bidder === 0 && res.units > 0;
  let story;
  if (b1 > value + 1e-9 || b2 > value + 1e-9) {
    story = <>You are bidding above your value of {dollars(value)}. If that bid wins at a price above your value, you lose money on the unit.</>;
  } else if (youSetPrice) {
    story = (
      <>
        Your own losing bid of {dollars(priceSetter.amount)} is setting the price you pay on the unit you win. Lower it and your
        winning unit gets cheaper. This is why big bidders in uniform-price auctions shade their later units: demand reduction.
      </>
    );
  } else if (res.surplus > truthful + 1e-9) {
    story = (
      <>
        Shading pays here: your bids earn {dollars(res.surplus)} against {dollars(truthful)} for bidding your value on both units.
        {format === 'vickrey' ? ' That should never happen under Vickrey pricing.' : ''}
      </>
    );
  } else if (format === 'vickrey') {
    story = (
      <>
        Under Vickrey pricing you pay for the bids you displace, not for your own, so no other pair of bids can beat bidding{' '}
        {dollars(value)} on both units. Try it.
      </>
    );
  } else if (format === 'pay-as-bid') {
    story = <>Each winning bid pays itself. You keep {dollars(res.surplus)}; to keep more you would have to guess how low you can bid and still win.</>;
  } else {
    story = <>You win {res.units} unit{res.units === 1 ? '' : 's'} at {dollars(res.price)} each. Try lowering your second bid.</>;
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`Bid staircase with ${k} units; you win ${res.units} and keep ${dollars(res.surplus)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          {FORMATS.map((f) => (
            <DemoStat
              key={f.value}
              value={`${results[f.value].units} · ${dollars(results[f.value].surplus)}`}
              label={`${f.label}: your units · your surplus (seller gets ${dollars(results[f.value].revenue)})`}
              tone={f.value === format ? 'amber' : undefined}
            />
          ))}
        </div>
        <DemoCallout>{story}</DemoCallout>
        <OptionGroup options={FORMATS} value={format} onValueChange={setFormat} aria-label="Pricing rule" />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Your bid on your first unit" value={b1} displayValue={dollars(b1)} min={0} max={1} step={0.01} onValueChange={setB1} />
          <LabeledSlider label="Your bid on your second unit" value={b2} displayValue={dollars(b2)} min={0} max={1} step={0.01} onValueChange={setB2} />
          <LabeledSlider label="What each unit is worth to you" value={value} displayValue={dollars(value)} min={0.1} max={1} step={0.01} onValueChange={setValue} />
          <LabeledSlider label="Units for sale" value={k} min={1} max={6} step={1} onValueChange={setK} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New rivals</ActionButton>
          <ActionButton
            onClick={() => {
              setB1(value);
              setB2(value);
            }}
          >
            Bid my value on both
          </ActionButton>
        </div>
        <DemoNote>
          Uniform price: every winner pays the highest losing bid. Pay as bid: each winning bid pays itself. Vickrey: a bidder who
          wins j units pays the j highest losing bids of others that her bids pushed out. Ties go to the earlier bid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
