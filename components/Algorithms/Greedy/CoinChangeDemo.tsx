'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { counterexampleBound, fewestCoinsTable, greedyChange, greedyCounterexamples, optimalChange } from '@/lib/algorithms/core/greedy';
import { CountChart } from '../shared/CountChart';
import { INK } from '../shared/palette';
import { TextField } from '../shared/TextField';

type System = 'euro' | 'british' | 'us' | 'own';
const SYSTEMS: { value: System; label: string; coins: number[] }[] = [
  { value: 'euro', label: 'Euro cents', coins: [1, 2, 5, 10, 20, 50, 100, 200] },
  { value: 'british', label: 'British pence before 1971', coins: [1, 3, 6, 12, 24, 30] },
  { value: 'us', label: 'US cents', coins: [1, 5, 10, 25] },
  { value: 'own', label: 'Your own coins', coins: [] },
];
const MAX_AMOUNT = 400;

function parseCoins(text: string): { coins: number[] } | { error: string } {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (!parts.length) return { error: 'enter some coin values, separated by commas' };
  const coins: number[] = [];
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return { error: 'use whole numbers only' };
    const v = Number(p);
    if (v < 1 || v > 500) return { error: 'keep each coin between 1 and 500' };
    coins.push(v);
  }
  const unique = [...new Set(coins)].sort((a, b) => a - b);
  if (unique.length > 12) return { error: 'use at most 12 different coins' };
  return { coins: unique };
}

/** Coins drawn as discs whose area grows with value. */
function CoinRow({ coins, colour }: { coins: number[] | null; colour: string }) {
  if (!coins) return <span className="text-xs" style={{ color: INK.wrong }}>stuck: no coin fits what is left</span>;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {coins.map((c, i) => {
        const r = 11 + Math.min(9, Math.sqrt(c));
        return (
          <span
            key={i}
            className="inline-flex items-center justify-center rounded-full border-2 font-mono text-[11px]"
            style={{ width: 2 * r, height: 2 * r, borderColor: colour, color: INK.text }}
          >
            {c}
          </span>
        );
      })}
    </div>
  );
}

/**
 * Making change: greedy (always the largest coin that fits) against the true fewest coins, found by
 * dynamic programming. Greedy is optimal for euro and US coins but not for the old British coins,
 * where 48d is two florins, not a half crown, a shilling and a sixpence.
 */
export function CoinChangeDemo() {
  const [system, setSystem] = useState<System>('british');
  const [ownText, setOwnText] = useState('1, 4, 5');
  const [amount, setAmount] = useState(48);
  const parsed = system === 'own' ? parseCoins(ownText) : { coins: SYSTEMS.find((s) => s.value === system)!.coins };
  // Keyed on the values, so retyping the same coins does not redo the work.
  const coinKey = ('coins' in parsed ? parsed.coins : [1]).join(',');
  const coins = useMemo(() => coinKey.split(',').map(Number), [coinKey]);
  const table = useMemo(() => fewestCoinsTable(MAX_AMOUNT, coins), [coins]);
  const bound = counterexampleBound(coins);
  // Search past the slider when needed: Kozen and Zaks only promise a failure below `bound`.
  const counter = useMemo(() => greedyCounterexamples(coins, Math.max(MAX_AMOUNT, bound)), [coins, bound]);
  const inRange = counter.filter((a) => a <= MAX_AMOUNT);
  const greedy = greedyChange(amount, coins);
  const best = optimalChange(amount, table);
  const hasOne = coins.includes(1);
  const extra = useMemo(() => {
    const pts: [number, number][] = [];
    const top = Math.min(MAX_AMOUNT, Math.max(60, 2 * bound));
    for (let a = 1; a <= top; a++) {
      const g = greedyChange(a, coins);
      const b = table.count[a];
      if (b < Infinity && g) pts.push([a, g.length - b]);
    }
    return pts;
  }, [coins, table, bound]);

  let callout: string;
  if (!best) callout = `${amount} cannot be made from these coins at all.`;
  else if (!greedy) callout = `Greedy gets stuck on ${amount}: after taking the largest coins, what is left cannot be paid. The fewest coins is ${best.length}.`;
  else if (greedy.length > best.length)
    callout = `Greedy pays ${amount} with ${greedy.length} coins (${greedy.join(' + ')}), but ${best.length} will do (${best.join(' + ')}). Taking the biggest coin first looked safe and was not.`;
  else if (inRange.length)
    callout = `Greedy is optimal for ${amount}, but not for every amount: it fails on ${inRange.length} amounts up to ${MAX_AMOUNT}, the first being ${inRange[0]}. Try that one.`;
  else if (counter.length)
    callout = `Greedy is optimal for every amount up to ${MAX_AMOUNT}, but not beyond: it first fails at ${counter[0]}, below ${bound}, the sum of the two largest coins.`;
  else
    callout = `Greedy is optimal for ${amount}, and for every amount: ${hasOne ? `Kozen and Zaks showed that any failure would show up below ${bound}, the sum of the two largest coins, and there is none.` : `there is no counterexample up to ${MAX_AMOUNT}.`}`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="space-y-1">
          <div className="text-xs" style={{ color: INK.dim }}>
            Greedy, largest coin first: {greedy ? `${greedy.length} coins` : ''}
          </div>
          <CoinRow coins={greedy} colour={greedy && best && greedy.length > best.length ? INK.wrong : INK.item} />
        </div>
        <div className="space-y-1">
          <div className="text-xs" style={{ color: INK.dim }}>
            Fewest possible: {best ? `${best.length} coins` : ''}
          </div>
          <CoinRow coins={best} colour={INK.done} />
        </div>
        <CountChart
          series={[
            { label: 'greedy is optimal', colour: INK.theory, points: extra.filter(([, y]) => y === 0), dotsOnly: true },
            { label: 'extra coins greedy uses', colour: INK.wrong, points: extra.filter(([, y]) => y > 0), dotsOnly: true },
          ]}
          logX={false}
          logY={false}
          yRange={[0, Math.max(2, ...extra.map(([, y]) => y))]}
          xLabel="amount"
          yLabel="extra coins"
          height={170}
          label="Extra coins greedy uses at each amount"
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Coin system" options={SYSTEMS.map(({ value, label }) => ({ value, label }))} value={system} onValueChange={setSystem} />
        {system === 'own' && <TextField label="Coin values" value={ownText} onChange={setOwnText} error={'error' in parsed ? parsed.error : null} />}
        <LabeledSlider label="Amount to pay" value={amount} min={1} max={MAX_AMOUNT} onValueChange={setAmount} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={inRange.length} label={`amounts up to ${MAX_AMOUNT} where greedy loses`} />
          <DemoStat value={counter.length ? counter[0] : '–'} label="smallest" />
          <DemoStat value={bound} label="Kozen–Zaks search bound" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The fewest coins come from a table filled by dynamic programming. Before decimalisation in 1971, British coins included the threepence (3d), sixpence (6d), shilling (12d),
          florin (24d) and half crown (30d).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
