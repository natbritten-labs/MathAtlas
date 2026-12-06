'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, panel, series, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { breakEvenShade, drawLease, settleLease, type ReaderLease } from '@/lib/auctions-and-market-design/common-value';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';
import { dot, legend, vMark, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * Sealed first-price bidding for offshore oil leases. Each tract holds oil
 * worth the same to every company, between $20M and $80M; each company's
 * geologists estimate it with an error of up to ±$15M. Rival companies bid
 * their estimate minus the break-even shading. The reader bids her own
 * estimate minus a shading she chooses, lease by lease or 200 at a time,
 * and her running profit is compared with bidding her estimate outright.
 */

const HEIGHT = 300;
const LO = 20;
const HI = 80;
const E = 15;
const M = (x: number) => `${x < 0 ? '−' : ''}$${Math.abs(x).toFixed(1)}M`;

export function OilLeases() {
  const [rivals, setRivals] = useState(4);
  const [shade, setShade] = useState(0);
  const [profits, setProfits] = useState<{ mine: number[]; naive: number[]; wins: number }>({ mine: [], naive: [], wins: 0 });
  const randRef = useRef(mulberry32(1971));
  const n = rivals + 1;
  const rivalShade = breakEvenShade('first', n, E);
  const [lease, setLease] = useState<ReaderLease>(() => drawLease(randRef.current, 4, LO, HI, E, breakEvenShade('first', 5, E)));
  const [revealed, setRevealed] = useState<{ lease: ReaderLease; shade: number } | null>(null);

  function bidOn(count: number) {
    let cur = lease;
    const mine = profits.mine.slice();
    const naive = profits.naive.slice();
    let wins = profits.wins;
    for (let i = 0; i < count; i++) {
      const r = settleLease(cur, cur.signal - shade);
      const nv = settleLease(cur, cur.signal);
      if (r.won) wins++;
      mine.push((mine.at(-1) ?? 0) + r.profit);
      naive.push((naive.at(-1) ?? 0) + nv.profit);
      if (i === count - 1) setRevealed({ lease: cur, shade });
      cur = drawLease(randRef.current, rivals, LO, HI, E, rivalShade);
    }
    setLease(cur);
    setProfits({ mine: mine.slice(-2000), naive: naive.slice(-2000), wins });
  }

  function reset(r = rivals) {
    setProfits({ mine: [], naive: [], wins: 0 });
    setRevealed(null);
    setLease(drawLease(randRef.current, r, LO, HI, E, breakEvenShade('first', r + 1, E)));
  }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // the current tract: your estimate and bid
      const tb = panel(ctx, { x: 8, y: 8, w: width - 16, h: 104 }, revealed ? 'Last lease, revealed' : 'This lease: true value and rival bids hidden', { padLeft: 14, padBottom: 20 });
      const ta: Axes = { b: tb, xlo: LO - E, xhi: HI + E, ylo: 0, yhi: 1 };
      xTicks(ctx, ta, [10, 30, 50, 70, 90], (v) => `$${v}M`);
      if (revealed) {
        const { lease: last, shade: lastShade } = revealed;
        const r = settleLease(last, last.signal - lastShade);
        vMark(ctx, ta, last.value, INK.value, undefined, { dash: [] });
        last.rivalBids.forEach((b) => dot(ctx, ta, b, 0.3, INK.rival, 4));
        dot(ctx, ta, last.signal - lastShade, 0.3, INK.you, 6);
        drawScreenText(ctx, `Oil worth ${M(last.value)}: ${r.won ? `you won and ${r.profit >= 0 ? 'made' : 'lost'} ${M(Math.abs(r.profit))}` : 'a rival outbid you'}`, tb.x + tb.w - 6, tb.y + 4, {
          color: r.won ? (r.profit >= 0 ? INK.good : INK.bad) : INK.muted,
          align: 'right',
          font: FONT,
        });
      } else {
        vMark(ctx, ta, lease.signal, INK.you, `your geologists say ${M(lease.signal)}`, { dash: [4, 3], align: lease.signal > 65 ? 'right' : lease.signal < 35 ? 'left' : 'center' });
        dot(ctx, ta, lease.signal - shade, 0.3, INK.you, 6);
      }
      // running profit
      const pb = panel(ctx, { x: 8, y: 120, w: width - 16, h: height - 128 }, 'Your running profit', { padLeft: 50, padBottom: 14 });
      const all = [0, ...profits.mine, ...profits.naive];
      const hi = Math.max(5, ...all) * 1.1;
      const lo = Math.min(-5, ...all) * 1.1;
      yTicks(ctx, pb, [lo * 0.75, 0, hi * 0.75].filter((v) => v === 0 || Math.abs(v) > (hi - lo) * 0.18).map((v) => Math.round(v)), lo, hi, (v) => M(v).replace('.0M', 'M'));
      const slots = Math.max(20, profits.mine.length + 1);
      series(ctx, pb, [0, ...profits.naive], lo, hi, { color: INK.bad, width: 1.5, slots });
      series(ctx, pb, [0, ...profits.mine], lo, hi, { color: INK.you, width: 2.5, slots });
      legend(ctx, pb.x + 8, (profits.mine.at(-1) ?? 0) < lo / 2 ? pb.y + pb.h - 14 : pb.y + 2, [
        [INK.you, `you: estimate − ${M(shade)}`],
        [INK.bad, 'bidding your estimate'],
      ], pb.w - 16);
    },
    [lease, revealed, profits, shade]
  );

  const leases = profits.mine.length;
  const total = profits.mine.at(-1) ?? 0;
  const naiveTotal = profits.naive.at(-1) ?? 0;
  const perWin = profits.wins ? total / profits.wins : 0;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Oil lease auctions: running profit ${M(total)} after ${leases} leases.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={leases} label="leases bid on" />
          <DemoStat value={profits.wins} label="leases won" />
          <DemoStat value={M(total)} label="your total profit" alarming={total < 0} tone="amber" />
          <DemoStat value={M(naiveTotal)} label="if you bid your estimate" alarming={naiveTotal < 0} />
        </div>
        <DemoCallout>
          {leases === 0 ? (
            <>
              Your geologists’ estimate is honest: right on average, off by up to $15M. Your {rivals} rivals have estimates of their own and shade theirs by{' '}
              {M(rivalShade)}. Choose how far below your estimate to bid, and bid.
            </>
          ) : leases < 15 ? (
            <>Bid on more leases: one tract tells you little, because each winner might simply have been lucky or unlucky.</>
          ) : total < 0 ? (
            <>
              After {leases} leases you have lost {M(-total)}, {M(-perWin)} per lease won. You win when your estimate happens to be high, which is exactly
              when the oil is likely to be worth less than you think. Shade more.
            </>
          ) : (
            <>
              After {leases} leases you are up {M(total)} by bidding {M(shade)} under your estimate, while bidding your estimate would have{' '}
              {naiveTotal < 0 ? `lost ${M(-naiveTotal)}` : `made ${M(naiveTotal)}`}. Against {rivals} rivals, a winner’s estimate is too high by{' '}
              {M(breakEvenShade('first', n, E))} on average.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => bidOn(1)}>
            Bid on this lease
          </ActionButton>
          <ActionButton onClick={() => bidOn(200)}>Bid on 200 leases</ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Bid this much below your estimate" value={shade} displayValue={M(shade)} min={0} max={25} step={0.5} onValueChange={setShade} />
          <LabeledSlider
            label="Rival companies"
            value={rivals}
            min={1}
            max={9}
            step={1}
            onValueChange={(v) => {
              setRivals(v);
              reset(v);
            }}
          />
        </div>
        <DemoNote>
          Values are uniform on $20M–$80M; estimates add an error uniform on ±$15M. Rivals bid estimate − 15·(n−1)/(n+1) $M, which breaks even when everyone
          does it. The highest bid wins and pays itself.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
