'use client';

import { useState, type PointerEvent } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { FCC_AUCTIONS, FCC_AUCTION_1, FCC_AUCTION_1_NET_TOTAL, INCENTIVE_AUCTION } from '@/lib/auctions-and-market-design/data';
import { INK, bigMoney } from '../shared/ink';

/**
 * Real results from FCC spectrum auctions: the headline totals of six
 * landmark auctions on a log scale, and the ten licences of Auction 1 in
 * July 1994. Tap a bar for its details.
 */

type View = 'landmarks' | 'auction1';

const VIEWS: { value: View; label: string }[] = [
  { value: 'landmarks', label: 'Landmark auctions, 1994–2021' },
  { value: 'auction1', label: 'Auction 1, licence by licence' },
];

export function FccRevenues() {
  const [view, setView] = useState<View>('landmarks');
  const [picked, setPicked] = useState<number | null>(null);
  const items = view === 'landmarks' ? FCC_AUCTIONS.map((a) => ({ label: a.auction === '1002' ? 'Incentive' : `#${a.auction}`, sub: `${a.year}`, value: a.gross })) : FCC_AUCTION_1.map((l) => ({ label: l.licence, sub: '', value: l.bid }));
  const log = view === 'landmarks';

  const geometry = (width: number, height: number) => {
    const b = { x: 8 + 56, y: 8 + 26, w: width - 16 - 56 - 10, h: height - 16 - 26 - 34 };
    return { b, slot: b.w / items.length };
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, log ? 'Gross winning bids, log scale' : 'Winning bids, July 1994', { padLeft: 56, padBottom: 34 });
      const { b, slot } = geometry(width, height);
      const lo = log ? 1e8 : 0;
      const hi = log ? 1e11 : 9e7;
      const sy = (v: number) => (log ? b.y + b.h - ((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * b.h : b.y + b.h - (v / hi) * b.h);
      const tickVals = log ? [1e8, 1e9, 1e10, 1e11] : [0, 3e7, 6e7, 9e7];
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const t of tickVals) {
        ctx.beginPath();
        ctx.moveTo(b.x, Math.round(sy(t)) + 0.5);
        ctx.lineTo(b.x + b.w, Math.round(sy(t)) + 0.5);
        ctx.stroke();
        drawScreenText(ctx, t === 0 ? '$0' : bigMoney(t).replace('.0 ', ' ').replace(' billion', 'bn').replace(' million', 'm'), b.x - 4, sy(t), { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      const bw = Math.min(40, slot * 0.7);
      items.forEach((it, i) => {
        const cx = b.x + slot * (i + 0.5);
        const on = picked === i;
        ctx.fillStyle = view === 'landmarks' && FCC_AUCTIONS[i].auction === '1002' ? INK.seller : INK.price;
        ctx.globalAlpha = picked === null || on ? 0.95 : 0.45;
        ctx.fillRect(cx - bw / 2, sy(it.value), bw, b.y + b.h - sy(it.value));
        ctx.globalAlpha = 1;
        drawScreenText(ctx, it.label, cx, b.y + b.h + 4, { color: on ? INK.text : INK.muted, align: 'center', font: TINY });
        if (it.sub) drawScreenText(ctx, it.sub, cx, b.y + b.h + 16, { color: INK.muted, align: 'center', font: TINY });
      });
      if (view === 'landmarks') {
        // the incentive auction's split: payments to broadcasters
        const i = FCC_AUCTIONS.findIndex((a) => a.auction === '1002');
        const cx = b.x + slot * (i + 0.5);
        ctx.strokeStyle = INK.you;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - bw / 2 - 3, sy(INCENTIVE_AUCTION.reverseClearingCost));
        ctx.lineTo(cx + bw / 2 + 3, sy(INCENTIVE_AUCTION.reverseClearingCost));
        ctx.stroke();
      }
    },
    [view, picked, items.length]
  );

  function pick(e: PointerEvent<HTMLCanvasElement>) {
    const [x] = pointerPos(e);
    const { b, slot } = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const i = Math.floor((x - b.x) / slot);
    setPicked(i >= 0 && i < items.length ? (picked === i ? null : i) : null);
  }

  let story;
  if (picked === null) {
    story =
      view === 'landmarks' ? (
        <>
          From $650 million in 1994 to $81 billion in 2021. Tap a bar for details. The violet bar is the incentive auction, and its
          amber tick marks the $10.05 billion paid to broadcasters to give up their channels.
        </>
      ) : (
        <>
          The first FCC spectrum auction sold ten nationwide paging licences in 47 rounds over five days. Tap a licence to see who
          won it. The five paired 50 kHz licences all sold for exactly $80 million each.
        </>
      );
  } else if (view === 'landmarks') {
    const a = FCC_AUCTIONS[picked];
    story = (
      <>
        Auction {a.auction}, {a.name} ({a.year}): gross bids {bigMoney(a.gross)}, net {bigMoney(a.net)} after bidding credits and
        other adjustments{a.licences ? `, ${a.licences.toLocaleString('en-US')} licences` : ''}.
        {a.auction === '1002'
          ? ` Of the forward auction’s proceeds, ${bigMoney(INCENTIVE_AUCTION.reverseClearingCost)} went to ${INCENTIVE_AUCTION.winningStations} winning stations.`
          : ''}
      </>
    );
  } else {
    const l = FCC_AUCTION_1[picked];
    story = (
      <>
        Licence {l.licence} ({l.band}) went to {l.winner} for {bigMoney(l.bid)}.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} onPointerDown={pick} className="block w-full cursor-pointer" style={{ height: 300 }} role="img" aria-label="Bar chart of FCC spectrum auction revenues." />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={bigMoney(FCC_AUCTION_1_NET_TOTAL)} label="Auction 1 (1994), net" tone="amber" />
          <DemoStat value={`${INCENTIVE_AUCTION.initialTargetMHz} → ${INCENTIVE_AUCTION.finalTargetMHz} MHz`} label={`incentive auction target, over ${INCENTIVE_AUCTION.stages} stages`} />
          <DemoStat value={bigMoney(INCENTIVE_AUCTION.forwardGross)} label="incentive auction, forward bids" tone="violet" />
          <DemoStat value={`${INCENTIVE_AUCTION.winningStations} of ${INCENTIVE_AUCTION.qualifiedStations.toLocaleString('en-US')}`} label="stations paid, of those qualified" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <OptionGroup options={VIEWS} value={view} onValueChange={(v) => { setView(v); setPicked(null); }} aria-label="Which data to show" />
        <DemoNote>
          Sources: FCC auction summaries (fcc.gov/auction/1, 4, 73, 97, 107), FCC Public Notice PNWL 94-4 (August 2, 1994) for
          Auction 1’s licences, and the FCC auction dashboard (auctiondata.fcc.gov) for the incentive auction. US government works,
          public domain. Licence N-9 of Auction 1 was not auctioned: it went to Mtel under the pioneer’s preference rule.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
