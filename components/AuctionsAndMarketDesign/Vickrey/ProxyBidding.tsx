'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel, useOnScreen, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { proxyWithReader } from '@/lib/auctions-and-market-design/auctions';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, SERIES, dollars } from '../shared/ink';

/**
 * An eBay-style listing with proxy bidding. Rivals arrive one after another
 * with their own maximums. The reader either enters her maximum once and
 * lets the system bid for her, or bids by hand, one increment at a time,
 * whenever she is outbid. Either way the item goes to the highest maximum
 * at about the second-highest maximum plus one increment: an ascending
 * auction that behaves like Vickrey's second-price auction.
 */

const HEIGHT = 290;
const STEP_SECONDS = 0.45;

export function ProxyBidding() {
  const [readerMax, setReaderMax] = useState(0.6);
  const [mode, setMode] = useState<'proxy' | 'incremental'>('proxy');
  const [inc, setInc] = useState(0.01);
  const [seed, setSeed] = useState(3);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const rivals = useMemo(() => {
    const rand = mulberry32(seed * 101);
    const k = 4;
    // each rival may come back and raise once: an "incremental" bidder
    const out: { bidder: number; max: number }[] = [];
    for (let i = 1; i <= k; i++) out.push({ bidder: i, max: 0.1 + 0.6 * rand() });
    for (let i = 1; i <= k; i++) if (rand() < 0.5) out.push({ bidder: i, max: Math.min(0.95, out[i - 1].max + 0.25 * rand()) });
    return out;
  }, [seed]);
  const events = useMemo(() => proxyWithReader(rivals, readerMax, mode, inc), [rivals, readerMax, mode, inc]);
  const other = useMemo(() => proxyWithReader(rivals, readerMax, mode === 'proxy' ? 'incremental' : 'proxy', inc), [rivals, readerMax, mode, inc]);
  const visibleEvents = events.slice(0, shown);
  const done = shown >= events.length;
  const final = events.at(-1);
  const otherFinal = other.at(-1);
  const rivalMaxes = new Map<number, number>();
  rivals.forEach((r) => rivalMaxes.set(r.bidder, Math.max(rivalMaxes.get(r.bidder) ?? 0, r.max)));
  const secondHighest = [...rivalMaxes.values(), readerMax].sort((x, y) => y - x)[1];

  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current >= STEP_SECONDS) {
      clock.current = 0;
      setShown((s) => {
        if (s + 1 >= events.length) setPlaying(false);
        return Math.min(events.length, s + 1);
      });
    }
  }, visible && playing);

  const reset = () => {
    setShown(0);
    setPlaying(false);
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Current price after each bid', { padLeft: 42, padBottom: 22 });
      yTicks(ctx, b, [0, 0.25, 0.5, 0.75, 1], 0, 1, (v) => dollars(v));
      const slots = Math.max(8, events.length);
      const x = (i: number) => b.x + ((i + 0.5) / slots) * b.w;
      const y = (v: number) => b.y + b.h - Math.min(1, v) * b.h;
      // your maximum
      ctx.strokeStyle = INK.you;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(b.x, y(readerMax));
      ctx.lineTo(b.x + b.w, y(readerMax));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `your maximum ${dollars(readerMax)}`, b.x + b.w - 2, y(readerMax) - 3, { color: INK.you, align: 'right', baseline: 'bottom', font: TINY });
      // price steps
      ctx.strokeStyle = INK.price;
      ctx.lineWidth = 2;
      ctx.beginPath();
      visibleEvents.forEach((e, i) => (i === 0 ? ctx.moveTo(x(i), y(e.price)) : ctx.lineTo(x(i), y(e.price))));
      ctx.stroke();
      visibleEvents.forEach((e, i) => {
        const color = e.bidder === 0 ? INK.you : SERIES[(e.bidder - 1) % SERIES.length];
        ctx.beginPath();
        ctx.arc(x(i), y(e.price), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        if (done) {
          // reveal each entered maximum as a faint tick above the price
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x(i) - 5, y(e.maxBid));
          ctx.lineTo(x(i) + 5, y(e.maxBid));
          ctx.stroke();
        }
      });
      const last = visibleEvents.at(-1);
      const banner = !last ? 'Press Play to open the listing' : `${last.leader === 0 ? 'You lead' : `Bidder ${last.leader} leads`} at ${dollars(last.price, 2)}`;
      drawScreenText(ctx, banner, b.x + 8, b.y + 4, { color: last && last.leader === 0 ? INK.you : INK.text, font: FONT });
      if (done) drawScreenText(ctx, 'ticks: each maximum entered, revealed at the end', b.x + 8, b.y + 20, { color: INK.muted, font: TINY });
    },
    [events, shown, readerMax]
  );

  const won = final?.leader === 0;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label="Price history of a proxy-bidding auction." />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="How you bid"
          options={[
            { value: 'proxy', label: 'Enter my maximum once' },
            { value: 'incremental', label: 'Bid by hand when outbid' },
          ]}
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            reset();
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={visibleEvents.length} label={`bids so far, of ${events.length}`} />
          <DemoStat value={done && final ? dollars(final.price, 2) : '…'} label="final price" tone="amber" />
          <DemoStat value={done ? (won ? 'You' : `Bidder ${final?.leader}`) : '…'} label="winner" tone={won ? 'emerald' : undefined} />
        </div>
        <DemoCallout>
          {!done ? (
            <>
              {mode === 'proxy'
                ? 'You have told the system your maximum. Each time a rival bids, it raises your bid just enough to stay in front, and no further than your maximum.'
                : 'You are bidding by hand: every time someone outbids you, you come back one increment higher, until that would pass your maximum.'}{' '}
              Press Play.
            </>
          ) : (
            <>
              {won ? `You won at ${dollars(final!.price, 2)}, ` : `Bidder ${final?.leader} won at ${dollars(final!.price, 2)}, `}
              close to the second-highest maximum of {dollars(secondHighest, 2)} plus one increment. Bidding the other way would have ended with{' '}
              {otherFinal?.leader === 0 ? 'you' : `bidder ${otherFinal?.leader}`} winning at {dollars(otherFinal?.price ?? 0, 2)}: proxy bidding just does the
              hand-bidding for you, {mode === 'proxy' ? `in one entry instead of ${other.filter((e) => e.bidder === 0).length}` : 'in a single entry'}.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (done) setShown(0);
              setPlaying(!playing || done);
            }}
          >
            {playing ? 'Pause' : done ? 'Replay' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setShown((s) => Math.min(events.length, s + 1))}>One bid</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              reset();
            }}
          >
            New listing
          </ActionButton>
          <OptionGroup
            aria-label="Bid increment"
            options={[
              { value: 0.01, label: '$1 steps' },
              { value: 0.05, label: '$5 steps' },
            ]}
            value={inc}
            onValueChange={(v) => {
              setInc(v);
              reset();
            }}
          />
        </div>
        <LabeledSlider
          label="Your maximum"
          value={readerMax}
          displayValue={dollars(readerMax)}
          min={0}
          max={1}
          step={0.01}
          onValueChange={(v) => {
            setReaderMax(v);
            reset();
          }}
        />
        <DemoNote>
          Four rivals enter maximums between $10 and $70, and some come back later to raise them. The displayed price is the lower of the leader’s
          maximum and the runner-up’s maximum plus one increment; an earlier maximum wins a tie, as on eBay.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
