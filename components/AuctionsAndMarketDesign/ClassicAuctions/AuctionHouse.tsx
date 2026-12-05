'use client';

import { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel, useOnScreen } from '@/components/EmergentEconomies/shared/sim';
import {
  FORMAT_NAMES,
  drawValues,
  rivalBid,
  settleReader,
  type AuctionFormat,
  type ReaderResult,
} from '@/lib/auctions-and-market-design/auctions';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { sx, xTicks, type Axes } from './chart';

/**
 * The reader bids in each of the four classic formats against simulated
 * rivals who play their equilibrium strategies: drop out at your value in
 * the English clock, bid your value in the second-price auction, and shade
 * to (n−1)/n of it in the Dutch and first-price auctions. Each round she
 * gets a fresh private value; the tally compares her profit with what the
 * equilibrium strategy would have made on the same draws.
 */

const HEIGHT = 250;
const CLOCK_SPEED = 0.09; // value units per second

type Phase = 'ready' | 'running' | 'done';

interface Round {
  value: number;
  rivals: number[];
}

interface Tally {
  rounds: number;
  profit: number;
  benchmark: number;
  wins: number;
}

const emptyTally = (): Record<AuctionFormat, Tally> => ({
  english: { rounds: 0, profit: 0, benchmark: 0, wins: 0 },
  dutch: { rounds: 0, profit: 0, benchmark: 0, wins: 0 },
  'first-price': { rounds: 0, profit: 0, benchmark: 0, wins: 0 },
  'second-price': { rounds: 0, profit: 0, benchmark: 0, wins: 0 },
});

export function AuctionHouse() {
  const [format, setFormat] = useState<AuctionFormat>('english');
  const [rivalCount, setRivalCount] = useState(3);
  const [phase, setPhase] = useState<Phase>('ready');
  const [bid, setBid] = useState(0.5);
  const [result, setResult] = useState<ReaderResult | null>(null);
  const [tally, setTally] = useState(emptyTally);
  const [, setFrame] = useState(0);
  const randRef = useRef(mulberry32(2024));
  const roundRef = useRef<Round>(newRound(randRef.current, 3));
  const clockRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const round = roundRef.current;
  const n = round.rivals.length + 1;

  function newRound(rand: () => number, rivals: number): Round {
    return { value: 0.15 + 0.85 * rand(), rivals: drawValues(rand, rivals) };
  }

  function next(rivals = rivalCount, fmt = format) {
    roundRef.current = newRound(randRef.current, rivals);
    clockRef.current = fmt === 'dutch' ? 1 : 0;
    setResult(null);
    setPhase('ready');
    setBid(Math.round(roundRef.current.value * 50) / 100);
  }

  function finish(readerBid: number) {
    const r = settleReader(format, round.value, readerBid, round.rivals);
    const bench = settleReader(format, round.value, rivalBid(format, round.value, n), round.rivals);
    setResult(r);
    setPhase('done');
    setTally((t) => ({
      ...t,
      [format]: {
        rounds: t[format].rounds + 1,
        profit: t[format].profit + r.profit,
        benchmark: t[format].benchmark + bench.profit,
        wins: t[format].wins + (r.won ? 1 : 0),
      },
    }));
  }

  function start() {
    if (format === 'english' || format === 'dutch') {
      clockRef.current = format === 'dutch' ? 1 : 0;
      setPhase('running');
    } else {
      finish(bid);
    }
  }

  useAnimationFrame((dt) => {
    if (phase !== 'running') return;
    if (format === 'english') {
      clockRef.current = Math.min(1.05, clockRef.current + dt * CLOCK_SPEED);
      const p = clockRef.current;
      // the reader is still in; if every rival has dropped, she wins at the last drop-out price
      if (round.rivals.every((v) => v < p)) finish(2);
    } else {
      clockRef.current = Math.max(0, clockRef.current - dt * CLOCK_SPEED);
      const p = clockRef.current;
      const topStop = Math.max(...round.rivals.map((v) => rivalBid('dutch', v, n)));
      if (p <= topStop || p <= 0) finish(-1);
    }
    setFrame((f) => f + 1);
  }, visible && phase === 'running');

  const clock = clockRef.current;
  const isClock = format === 'english' || format === 'dutch';

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const inner = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, `${FORMAT_NAMES[format]} auction · you and ${round.rivals.length} rival${round.rivals.length === 1 ? '' : 's'}`, { padLeft: 18, padBottom: 22 });
      const a: Axes = { b: inner, xlo: 0, xhi: 1, ylo: 0, yhi: 1 };
      xTicks(ctx, a, [0, 0.25, 0.5, 0.75, 1], (v) => dollars(v));
      const laneH = Math.min(30, (inner.h - 30) / (round.rivals.length + 1));
      const top = inner.y + 26;
      const revealed = phase === 'done';
      // lanes: you first, then rivals
      const lanes = [{ who: 'You', value: round.value, you: true }, ...round.rivals.map((v, i) => ({ who: `Rival ${i + 1}`, value: v, you: false }))];
      lanes.forEach((lane, k) => {
        const y = top + k * laneH + laneH / 2;
        ctx.strokeStyle = 'rgba(148,163,184,0.15)';
        ctx.beginPath();
        ctx.moveTo(inner.x, y);
        ctx.lineTo(inner.x + inner.w, y);
        ctx.stroke();
        const color = lane.you ? INK.you : INK.rival;
        const winner = revealed && result && result.winner === k;
        drawScreenText(ctx, lane.who + (winner ? ' · wins' : ''), inner.x + 2, y - laneH / 2 + 1, { color: winner ? INK.good : INK.muted, font: TINY });
        // values: yours always shown; rivals' shown at the end, or when they drop out of an English clock
        const droppedEnglish = format === 'english' && phase === 'running' && !lane.you && lane.value < clock;
        if (lane.you || revealed || droppedEnglish) {
          const x = sx(a, lane.value);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(x, y - 7);
          ctx.lineTo(x + 6, y);
          ctx.lineTo(x, y + 7);
          ctx.lineTo(x - 6, y);
          ctx.closePath();
          ctx.fill();
          if (!lane.you && revealed && !isClock) {
            // sealed bids: show the bid as a ring
            const b = rivalBid(format, lane.value, n);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx(a, b), y, 5, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (droppedEnglish) drawScreenText(ctx, 'out', x + 9, y - 6, { color: INK.muted, font: TINY });
        } else {
          drawScreenText(ctx, 'value hidden', inner.x + inner.w - 2, y - 6, { color: INK.muted, align: 'right', font: TINY });
        }
        if (lane.you && revealed && !isClock) {
          ctx.strokeStyle = INK.you;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx(a, bid), y, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      // the clock or the price paid
      const priceX = isClock && phase === 'running' ? clock : result && result.winner >= 0 ? result.price : null;
      if (priceX !== null) {
        const x = sx(a, Math.min(1, priceX));
        ctx.strokeStyle = INK.price;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, top - 4);
        ctx.lineTo(x, top + lanes.length * laneH);
        ctx.stroke();
        const label = phase === 'running' ? `clock ${dollars(clock)}` : `price ${dollars(priceX)}`;
        drawScreenText(ctx, label, Math.min(Math.max(x, inner.x + 34), inner.x + inner.w - 34), top - 18, { color: INK.price, align: 'center', font: FONT });
      }
    },
    [format, phase, result, bid, rivalCount, clock]
  );

  const t = tally[format];
  const surplus = round.value - (result?.price ?? 0);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`A ${FORMAT_NAMES[format]} auction. Your value is ${dollars(round.value)}.`}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Auction format"
          options={(['english', 'dutch', 'first-price', 'second-price'] as const).map((f) => ({ value: f, label: FORMAT_NAMES[f] }))}
          value={format}
          onValueChange={(f) => {
            setFormat(f);
            next(rivalCount, f);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(round.value)} label="your value this round" tone="amber" />
          <DemoStat value={t.rounds} label={`${FORMAT_NAMES[format]} rounds played`} />
          <DemoStat value={dollars(t.profit)} label="your total profit" alarming={t.profit < 0} />
          <DemoStat value={dollars(t.benchmark)} label="the equilibrium strategy, same draws" />
        </div>
        <DemoCallout>
          {phase === 'done' && result ? (
            result.won ? (
              surplus < 0 ? (
                <>You won and paid {dollars(result.price)} for something worth {dollars(round.value)} to you: a loss of {dollars(-surplus)}. Never commit to pay more than your value.</>
              ) : (
                <>
                  You won, paying {dollars(result.price)}, a profit of {dollars(surplus)}.{' '}
                  {format === 'english' || format === 'second-price'
                    ? 'You paid what the strongest rival was willing to pay, not what you bid.'
                    : 'You paid your own bid, so every dollar you shaded off it was profit.'}
                </>
              )
            ) : (
              <>
                Rival {result.winner} won at {dollars(result.price)}.{' '}
                {result.price < round.value ? `That was below your value of ${dollars(round.value)}: you could have won profitably.` : 'That was above your value, so losing cost you nothing.'}
              </>
            )
          ) : phase === 'running' ? (
            format === 'english' ? (
              <>The price is rising. Rivals drop out when it passes their values. Stay in while it is below your value of {dollars(round.value)}.</>
            ) : (
              <>The price is falling. The first to shout wins and pays the clock price. Wait too long and a rival takes it.</>
            )
          ) : t.rounds >= 5 && t.profit < t.benchmark * 0.7 ? (
            <>
              After {t.rounds} rounds you trail the equilibrium strategy by {dollars(t.benchmark - t.profit)}.{' '}
              {format === 'english' || format === 'second-price' ? 'In this format the equilibrium is simple: go to your value and no further.' : `Here it shades your value to ${n - 1}/${n} of it.`}
            </>
          ) : (
            <>
              Your value is {dollars(round.value)}. The rivals’ values are hidden from you, as in a real auction.{' '}
              {isClock ? 'Press Start the clock.' : 'Choose a sealed bid and submit it.'}
            </>
          )}
        </DemoCallout>
        {!isClock && (
          <LabeledSlider label="Your sealed bid" value={bid} displayValue={dollars(bid)} min={0} max={1} step={0.01} onValueChange={setBid} disabled={phase === 'done'} />
        )}
        <div className="flex flex-wrap items-center gap-2">
          {phase === 'ready' && (
            <ActionButton primary onClick={start}>
              {isClock ? 'Start the clock' : 'Submit bid'}
            </ActionButton>
          )}
          {phase === 'running' && format === 'english' && (
            <ActionButton primary onClick={() => finish(clock)}>
              Drop out at {dollars(clock)}
            </ActionButton>
          )}
          {phase === 'running' && format === 'dutch' && (
            <ActionButton primary onClick={() => finish(clock)}>
              Buy at {dollars(clock)}
            </ActionButton>
          )}
          {phase === 'done' && (
            <ActionButton primary onClick={() => next()}>
              Next round
            </ActionButton>
          )}
          <ActionButton onClick={() => setTally(emptyTally())}>Reset tally</ActionButton>
          <LabeledSlider
            className="min-w-44 flex-1"
            label="Rivals"
            value={rivalCount}
            min={1}
            max={7}
            step={1}
            onValueChange={(v) => {
              setRivalCount(v);
              next(v);
            }}
          />
        </div>
        <DemoNote>
          Values are uniform on $0–$100 (yours is at least $15). Rivals play the equilibrium: in the English clock they stay in to their values; in
          the second-price auction they bid them; in the Dutch and first-price auctions they bid (n−1)/n of them. Diamonds are values, rings sealed
          bids. Wins: {t.wins} of {t.rounds}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
