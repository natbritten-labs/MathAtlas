'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, series, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { drawValues, firstPriceBid, rivalBid, settleReader, shadingRuleRun, type ReaderResult } from '@/lib/auctions-and-market-design/auctions';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK, dollars } from '../shared/ink';
import { legend } from '../ClassicAuctions/chart';

/**
 * Round after round of first-price auctions against rivals who bid the
 * equilibrium (n−1)/n of their values. The reader bids by hand, or hands a
 * rule "bid k × my value" to the computer for 500 rounds. Her cumulative
 * profit (amber) is drawn against the equilibrium bid's profit on the same
 * draws (emerald); bidding your value earns exactly nothing.
 */

const HEIGHT = 270;

interface Round {
  value: number;
  rivals: number[];
}

export function RoundsVsBots() {
  const [rivals, setRivals] = useState(2);
  const [bid, setBid] = useState(0.4);
  const [k, setK] = useState(0.9);
  const [history, setHistory] = useState<{ mine: number[]; eq: number[] }>({ mine: [], eq: [] });
  const [last, setLast] = useState<{ round: Round; result: ReaderResult; eqResult: ReaderResult; bid: number } | null>(null);
  const [ruleRun, setRuleRun] = useState<{ k: number; seed: number } | null>(null);
  const randRef = useRef(mulberry32(77));
  const [round, setRound] = useState<Round>(() => ({ value: 0.2 + 0.8 * randRef.current(), rivals: drawValues(randRef.current, 2) }));
  const n = rivals + 1;

  const rule = useMemo(() => (ruleRun ? shadingRuleRun(mulberry32(ruleRun.seed), n, ruleRun.k, 500) : null), [ruleRun, n]);
  const mine = rule ? rule.mine : history.mine;
  const eq = rule ? rule.equilibrium : history.eq;

  function submit() {
    const result = settleReader('first-price', round.value, bid, round.rivals);
    const eqResult = settleReader('first-price', round.value, firstPriceBid(round.value, n), round.rivals);
    setLast({ round, result, eqResult, bid });
    setRuleRun(null);
    setHistory((h) => ({ mine: [...h.mine, (h.mine.at(-1) ?? 0) + result.profit], eq: [...h.eq, (h.eq.at(-1) ?? 0) + eqResult.profit] }));
    const next = { value: 0.2 + 0.8 * randRef.current(), rivals: drawValues(randRef.current, rivals) };
    setRound(next);
    setBid(Math.round(next.value * 50) / 100);
  }

  function changeRivals(r: number) {
    setRivals(r);
    setHistory({ mine: [], eq: [] });
    setLast(null);
    setRuleRun(null);
    setRound({ value: 0.2 + 0.8 * randRef.current(), rivals: drawValues(randRef.current, r) });
  }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, rule ? `500 rounds bidding ${Math.round(rule ? ruleRun!.k * 100 : 0)}% of your value` : 'Cumulative profit, round by round', { padLeft: 46, padBottom: 20 });
      const all = [...mine, ...eq, 0];
      const hi = Math.max(0.2, ...all) * 1.1;
      const lo = Math.min(0, ...all) * 1.1;
      const ticks = [lo, 0, hi / 2, hi].filter((v, i, xs) => xs.indexOf(v) === i && (v === 0 || Math.abs(v) > (hi - lo) * 0.12));
      yTicks(ctx, b, ticks, lo, hi, (v) => dollars(v));
      const slots = Math.max(10, mine.length);
      series(ctx, b, [0, ...eq], lo, hi, { color: INK.good, width: 2, slots: slots + 1 });
      series(ctx, b, [0, ...mine], lo, hi, { color: INK.you, width: 2.5, slots: slots + 1 });
      series(ctx, b, [0, 0], lo, hi, { color: INK.muted, width: 1, dash: [3, 4] });
      legend(ctx, b.x + 8, b.y + 4, [
        [INK.you, 'you'],
        [INK.good, 'equilibrium bid, same draws'],
        [INK.muted, 'bid your value: always $0'],
      ], b.w - 16);
      if (mine.length === 0) drawScreenText(ctx, 'submit a bid to start', b.x + b.w / 2, b.y + b.h / 2, { color: INK.muted, align: 'center', font: TINY });
    },
    [mine, eq, rule]
  );

  const total = mine.at(-1) ?? 0;
  const eqTotal = eq.at(-1) ?? 0;
  const rounds = mine.length;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Your cumulative profit ${dollars(total)} against the equilibrium's ${dollars(eqTotal)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dollars(round.value)} label="your value this round" tone="amber" />
          <DemoStat value={rounds} label="rounds" />
          <DemoStat value={dollars(total)} label="your total profit" alarming={total < 0} />
          <DemoStat value={dollars(eqTotal)} label="equilibrium, same draws" tone="emerald" />
        </div>
        <DemoCallout>
          {rule ? (
            ruleRun!.k >= 1 ? (
              <>Bidding your full value wins often and earns nothing: every win costs exactly what it is worth.{ruleRun!.k > 1 ? ' Bidding more loses money.' : ''}</>
            ) : Math.abs(ruleRun!.k - (n - 1) / n) < 0.03 ? (
              <>Your rule is the equilibrium itself, {n - 1}/{n} of value, and the two lines lie on top of each other: {dollars(total)} over 500 rounds.</>
            ) : (
              <>
                Bidding {Math.round(ruleRun!.k * 100)}% of your value earned {dollars(total)}, against {dollars(eqTotal)} for the equilibrium {Math.round(((n - 1) / n) * 100)}%.{' '}
                {ruleRun!.k > (n - 1) / n ? 'You win more often but keep too little each time.' : 'You keep a lot when you win, but you rarely win.'}
              </>
            )
          ) : last ? (
            <>
              Last round your value was {dollars(last.round.value)} and you bid {dollars(last.bid)}: {last.result.won ? `you won and made ${dollars(last.result.profit)}` : `you lost to a bid of ${dollars(last.result.price)}`}. The
              equilibrium bid of {dollars(rivalBid('first-price', last.round.value, n))} would have {last.eqResult.won ? `won, making ${dollars(last.eqResult.profit)}` : 'lost too'}.
              {rounds >= 8 && total < eqTotal * 0.8 && ' Over many rounds the equilibrium is pulling ahead.'}
            </>
          ) : (
            <>Your rivals bid {n - 1}/{n} of their values. You pay your own bid if you win, so bidding your full value guarantees a profit of zero. How much should you shade?</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <LabeledSlider className="min-w-52 flex-1" label="Your bid this round" value={bid} displayValue={dollars(bid)} min={0} max={1} step={0.01} onValueChange={setBid} />
          <ActionButton primary onClick={submit}>
            Submit bid
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LabeledSlider className="min-w-52 flex-1" label="Or a rule: bid this share of your value" value={k} displayValue={`${Math.round(k * 100)}%`} min={0} max={1.2} step={0.01} onValueChange={setK} />
          <ActionButton onClick={() => setRuleRun({ k, seed: (ruleRun?.seed ?? 5) + 1 })}>Play 500 rounds</ActionButton>
          <ActionButton
            onClick={() => {
              setHistory({ mine: [], eq: [] });
              setLast(null);
              setRuleRun(null);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <LabeledSlider label="Rivals" value={rivals} min={1} max={9} step={1} onValueChange={changeRivals} />
        <DemoNote>
          All values are uniform on $0–$100 (yours at least $20 when you bid by hand). The equilibrium line replays each round with the bid (n−1)/n × your
          value against the same rivals. With n bidders the equilibrium earns on average 1/(n(n+1)) of the $100 scale per round.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
