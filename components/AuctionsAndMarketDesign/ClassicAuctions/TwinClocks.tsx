'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel, useOnScreen, type Box } from '@/components/EmergentEconomies/shared/sim';
import { drawValues, englishClock, firstPriceBid, firstPriceOutcome, secondPriceOutcome } from '@/lib/auctions-and-market-design/auctions';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { FORMAT_INK, INK, SERIES, dollars } from '../shared/ink';

/**
 * An English clock and a Dutch clock run side by side on the same bidders.
 * The English clock stops where the second-highest value drops out, which
 * is exactly the price of a second-price sealed-bid auction. The Dutch clock
 * stops at the highest planned bid, exactly the price of a first-price
 * sealed-bid auction: each bidder decides in advance when she would shout,
 * so watching the clock teaches her nothing.
 */

const HEIGHT = 330;
const SPEED = 0.12;

export function TwinClocks() {
  const [n, setN] = useState(4);
  const [seed, setSeed] = useState(1);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const values = drawValues(mulberry32(seed * 7919), n);
  const stops = values.map((v) => firstPriceBid(v, n));
  const eng = englishClock(values, 0.001).outcome;
  const sp = secondPriceOutcome(values);
  const dutchStop = Math.max(...stops);
  const fp = firstPriceOutcome(stops);
  const englishPrice = Math.min(t, eng.price);
  const dutchPrice = Math.max(1 - t, dutchStop);
  const done = t >= eng.price && 1 - t <= dutchStop;

  useAnimationFrame((dt) => {
    setT((x) => {
      const nx = x + dt * SPEED;
      if (nx >= eng.price && 1 - nx <= dutchStop) setPlaying(false);
      return Math.min(1, nx);
    });
  }, visible && playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const half = (width - 24) / 2;
      const drawClock = (box: Box, title: string, color: string, price: number, marks: number[], gone: (i: number) => boolean, winner: number, finished: boolean) => {
        const b = panel(ctx, box, title, { padLeft: 40, padBottom: 14 });
        const y = (v: number) => b.y + b.h - v * b.h;
        for (const v of [0, 0.25, 0.5, 0.75, 1]) drawScreenText(ctx, dollars(v), b.x - 6, y(v), { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
        // bidders as ticks at their limits; labels sit in one column to the right
        // of every line, nudged apart so that close values do not collide
        const labelX = b.x + 14 + b.w * 0.64;
        const labelY = marks.map((m) => y(m));
        const byHeight = marks.map((_, i) => i).sort((p, q) => labelY[p] - labelY[q]);
        for (let k = 1; k < byHeight.length; k++) {
          const [above, here] = [byHeight[k - 1], byHeight[k]];
          labelY[here] = Math.max(labelY[here], labelY[above] + 11);
        }
        for (let k = byHeight.length - 1; k >= 0; k--) {
          const limit = k === byHeight.length - 1 ? b.y + b.h : labelY[byHeight[k + 1]] - 11;
          labelY[byHeight[k]] = Math.min(labelY[byHeight[k]], limit);
        }
        marks.forEach((m, i) => {
          const x0 = b.x + 8 + (i % 2) * (b.w * 0.28);
          const out = gone(i);
          ctx.strokeStyle = i === winner && finished ? INK.good : out ? 'rgba(148,163,184,0.35)' : SERIES[i % SERIES.length];
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x0, y(m));
          ctx.lineTo(x0 + b.w * 0.36, y(m));
          ctx.stroke();
          drawScreenText(ctx, `B${i + 1}`, labelX, labelY[i], { color: ctx.strokeStyle as string, baseline: 'middle', font: TINY });
        });
        // the clock, broken around any bidder label it would run through
        ctx.font = TINY;
        const gaps = marks
          .map((_, i) => ({ ly: labelY[i], w: ctx.measureText(`B${i + 1}`).width }))
          .filter(({ ly }) => Math.abs(ly - y(price)) < 7)
          .map(({ w }) => [labelX - 3, labelX + w + 3] as const)
          .sort((p, q) => p[0] - q[0]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        let from = b.x;
        for (const [g0, g1] of gaps) {
          if (g0 > from) {
            ctx.moveTo(from, y(price));
            ctx.lineTo(g0, y(price));
          }
          from = Math.max(from, g1);
        }
        if (from < b.x + b.w) {
          ctx.moveTo(from, y(price));
          ctx.lineTo(b.x + b.w, y(price));
        }
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, dollars(price), b.x + b.w - 2, y(price) - 3, { color, align: 'right', baseline: 'bottom', font: FONT });
      };
      const stacked = width < 560;
      const h = stacked ? (height - 24) / 2 : height - 16;
      const w = stacked ? width - 16 : half;
      drawClock(
        { x: 8, y: 8, w, h },
        'English: price rises, bidders at their values',
        FORMAT_INK.english,
        englishPrice,
        values,
        (i) => values[i] < englishPrice,
        eng.winner,
        t >= eng.price
      );
      drawClock(
        stacked ? { x: 8, y: 16 + h, w, h } : { x: 16 + half, y: 8, w, h },
        'Dutch: price falls, bidders at their planned bids',
        FORMAT_INK.dutch,
        dutchPrice,
        stops,
        () => false,
        fp.winner,
        1 - t <= dutchStop
      );
    },
    [n, seed, t]
  );

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label="An English clock and a Dutch clock run on the same bidders." />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={t >= eng.price ? dollars(eng.price) : '…'} label="English clock stops at" tone="cyan" />
          <DemoStat value={dollars(sp.price)} label="second-price sealed bid" tone="violet" />
          <DemoStat value={1 - t <= dutchStop ? dollars(dutchStop) : '…'} label="Dutch clock stops at" tone="rose" />
          <DemoStat value={dollars(fp.price)} label="first-price sealed bid" tone="orange" />
        </div>
        <DemoCallout>
          {done ? (
            <>
              Both pairs agree. The English clock stopped when the second-highest bidder left, at {dollars(eng.price)}, which is what a second-price
              auction charges. The Dutch clock stopped at the highest planned bid, {dollars(dutchStop)}, which is what a first-price auction charges.
              The same bidder, B{eng.winner + 1}, wins all four.
            </>
          ) : t > 0 ? (
            <>The English price climbs and bidders leave as it passes their values. The Dutch price falls towards the bids the bidders chose in advance.</>
          ) : (
            <>Each line is one bidder. On the left it sits at her value, on the right at the bid she plans to shout: {n - 1}/{n} of her value. Press Run both clocks.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (done ? (setT(0), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? 'Pause' : done ? 'Run again' : 'Run both clocks'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setT(0);
              setPlaying(false);
            }}
          >
            New bidders
          </ActionButton>
          <LabeledSlider
            className="min-w-44 flex-1"
            label="Bidders"
            value={n}
            min={2}
            max={8}
            step={1}
            onValueChange={(v) => {
              setN(v);
              setT(0);
              setPlaying(false);
            }}
          />
        </div>
        <DemoNote>
          With private values, nothing a bidder sees on the English clock changes her value, so she stays to it; on the Dutch clock she sees nothing
          useful until someone shouts, and then the auction is over. The English winner pays the drop-out price, reached here in steps of 0.1¢.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
