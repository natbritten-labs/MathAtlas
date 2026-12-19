'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { blackScholes, legPayoff, type Leg } from '@/lib/finance/options';
import { Plot } from '../shared/Plot';
import { StatRow } from '../shared/controls';
import { fmt, money, moneyTick } from '../shared/format';
import { FIN } from '../shared/palette';

const STRIKES = [80, 90, 100, 110, 120];
const MARKET = { spot: 100, rate: 0.04, vol: 0.25, years: 0.5 };
const LO = 60;
const HI = 140;
const MAX = 4;
type Book = Record<string, number>;

const leg = (key: string, quantity: number): Leg => {
  if (key === 'share') return { kind: 'share', quantity, strike: 0 };
  if (key === 'cash') return { kind: 'cash', quantity, strike: 10 };
  return { kind: key[0] === 'c' ? 'call' : 'put', quantity, strike: +key.slice(1) };
};
const costOf = (key: string) => {
  if (key === 'share') return MARKET.spot;
  if (key === 'cash') return 10 * Math.exp(-MARKET.rate * MARKET.years);
  return blackScholes(key[0] === 'c' ? 'call' : 'put', MARKET, +key.slice(1)).price;
};
const value = (book: Book, s: number) => Object.entries(book).reduce((sum, [k, q]) => sum + legPayoff(leg(k, q), s), 0);
const sameShape = (a: Book, b: Book) => Array.from({ length: 81 }, (_, i) => LO + i).every((s) => Math.abs(value(a, s) - value(b, s)) < 1e-6);

const SHAPES: { name: string; book: Book; say: string }[] = [
  { name: 'Share with a floor', book: { share: 1, p90: 1 }, say: 'A put under a share you own is insurance: below $90 your loss stops.' },
  { name: 'Income, with a ceiling', book: { share: 1, c110: -1 }, say: 'Selling a call on a share you own brings in money now and gives away every gain above $110.' },
  { name: 'Bet on a big move', book: { c100: 1, p100: 1 }, say: 'A call and a put together pay when the share moves far in either direction, and cost the most when it goes nowhere.' },
  { name: 'Bet on no move', book: { c90: 1, c100: -2, c110: 1 }, say: 'Three strikes make a tent that pays only if the share ends near $100.' },
  { name: 'Capped gain', book: { c100: 1, c110: -1 }, say: 'Buying one call and selling a higher one costs less than a call alone, and pays no more than $10.' },
];
const TARGETS: { name: string; book: Book }[] = [
  { name: 'Free build', book: {} },
  { name: 'Plateau', book: { c80: 1, c90: -1, c110: -1, c120: 1 } },
  { name: 'Floor and ceiling', book: { share: 1, p90: 1, c110: -1 } },
  { name: 'Call made of a put', book: { c100: 1 } },
];

/** Add shares, cash and options piece by piece; targets are checked as you build. */
export function BuilderDemo() {
  const [book, setBook] = useState<Book>(SHAPES[0].book);
  const [target, setTarget] = useState(0);
  const set = (k: string, q: number) => setBook((b) => ({ ...b, [k]: Math.max(-MAX, Math.min(MAX, q)) }));
  const held = Object.entries(book).filter(([, q]) => q !== 0);
  const cost = held.reduce((s, [k, q]) => s + q * costOf(k), 0);
  const xs = [LO, ...STRIKES, HI];
  const pts = xs.map((s) => [s, value(book, s)] as [number, number]);
  const goal = TARGETS[target].book;
  const goalPts = target ? xs.map((s) => [s, value(goal, s)] as [number, number]) : [];
  const profit = pts.map(([s, v]) => [s, v - cost * Math.exp(MARKET.rate * MARKET.years)] as [number, number]);
  const ys = [...pts, ...goalPts, ...profit].map(([, v]) => v);
  const lo = Math.min(0, ...ys);
  const hi = Math.max(10, ...ys);
  const pad = (hi - lo) * 0.08;
  const done = target > 0 && sameShape(book, goal);
  const named = SHAPES.find((s) => sameShape(s.book, book) && held.length > 0);
  const usesPut = held.some(([k]) => k[0] === 'p');
  const cheat = target === 3 && done && !usesPut;

  const stepper = (k: string, name: string) => {
    const q = book[k] ?? 0;
    return (
      <div key={k} className="flex items-center justify-between rounded-md border px-2 py-1">
        <span className="whitespace-nowrap text-xs">{name}</span>
        <span className="flex items-center gap-1">
          <ActionButton className="h-8 w-8 px-0" aria-label={`One fewer ${name}`} disabled={q <= -MAX} onClick={() => set(k, q - 1)}>
            −
          </ActionButton>
          <span className={`w-5 text-center font-mono text-sm tabular-nums ${q > 0 ? 'text-emerald-600 dark:text-emerald-400' : q < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground'}`}>{fmt(q, 0)}</span>
          <ActionButton className="h-8 w-8 px-0" aria-label={`One more ${name}`} disabled={q >= MAX} onClick={() => set(k, q + 1)}>
            +
          </ActionButton>
        </span>
      </div>
    );
  };

  return (
    <DemoFrame>
      <Plot
        label={`Value at expiry of your position: ${pts.map(([s, v]) => `${money(v)} at ${money(s)}`).join(', ')}.`}
        x={[LO, HI]}
        y={[lo - pad, hi + pad]}
        height={310}
        xLabel="Share price on the last day"
        yLabel="Dollars, per share"
        fx={moneyTick}
        fy={moneyTick}
        readX={(v) => money(v)}
        readY={(v) => money(v, 2)}
        lines={[
          ...(target ? [{ pts: goalPts, color: FIN.model, dash: true, label: 'target', width: 2.4 }] : []),
          { pts: pts, color: FIN.option, label: 'value at expiry', width: 2.8 },
          { pts: profit, color: FIN.cash, label: 'profit', width: 1.6, opacity: 0.85 },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={cost >= 0 ? money(cost, 2) : money(-cost, 2)} label={cost >= 0 ? 'cost today' : 'paid to you today'} tone="orange" />
          <DemoStat value={money(Math.min(...profit.map(([, v]) => v)), 2)} label={`worst profit between ${money(LO)} and ${money(HI)}`} tone="rose" />
          <DemoStat value={money(Math.max(...profit.map(([, v]) => v)), 2)} label="best in that range" tone="emerald" />
          <DemoStat value={held.length} label="kinds of piece held" />
        </StatRow>
        <DemoCallout>
          {target > 0 ? (
            cheat ? (
              <>That is the target, but made with the call itself. Build it again without any call, from a put, a share and some cash.</>
            ) : done ? (
              <>
                Matched. {target === 3 ? `This is put–call parity: your pieces cost ${money(cost, 2)} and a $100 call costs ${money(costOf('c100'), 2)}.` : `It costs ${money(cost, 2)} today. Other combinations give the same line, and they all cost the same.`}
              </>
            ) : (
              <>Build the pale dashed line{target === 3 ? ', without using any call' : ''}. Work from left to right: each option lets you change the slope at its strike, and a step of cash moves the whole line by $10.</>
            )
          ) : held.length === 0 ? (
            <>Nothing held. Add a piece with the plus buttons, or start from one of the shapes.</>
          ) : named ? (
            named.say
          ) : (
            <>At each strike the line bends by the number of options you hold there. Minus means you sold them.</>
          )}
        </DemoCallout>
        <OptionGroup aria-label="Target" value={target} onValueChange={(t) => { setTarget(t); setBook(t ? {} : SHAPES[0].book); }} options={TARGETS.map((t, i) => ({ value: i, label: i ? `Target: ${t.name}` : t.name }))} />
        {target === 0 && (
          <div className="flex flex-wrap gap-2">
            {SHAPES.map((s) => (
              <ActionButton key={s.name} onClick={() => setBook(s.book)}>
                {s.name}
              </ActionButton>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {stepper('share', 'Share')}
          {STRIKES.map((k) => stepper(`c${k}`, `Call ${k}`))}
          {stepper('cash', '$10 cash')}
          {STRIKES.map((k) => stepper(`p${k}`, `Put ${k}`))}
        </div>
        <ActionButton onClick={() => setBook({})}>Clear everything</ActionButton>
        <DemoNote>
          Costs use the Black–Scholes formula for a {money(MARKET.spot)} share with 25% volatility, 4% interest and six months to run. Each cash step is $10 paid on the last day. These are shapes to understand, not trades to copy.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
