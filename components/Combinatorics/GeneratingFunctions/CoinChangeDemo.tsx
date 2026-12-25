'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { changeTable, changeWay, largestGap, randomWay } from '@/lib/combinatorics/change';
import { full, log10Big, ratio } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, Words, clamp, several, tint, ways } from '../shared/kit';

const COINS = [1, 2, 3, 5, 7, 10, 20, 25, 50];
const MOST = 100;
/** Each kind of coin keeps its colour, whichever others are in play. */
const colourOf = (c: number) => tint(COINS.indexOf(c));

/** How many ways to make each amount, built up one kind of coin at a time. */
export function CoinChangeDemo() {
  const [chosen, setChosen] = useState<readonly number[]>([1, 5, 10, 25]);
  const [amount, setAmount] = useState(60);
  const [index, setIndex] = useState(BigInt(9));
  const rng = useRef(makeRng(18));
  const table = useMemo(() => changeTable(chosen, MOST), [chosen]);
  const total = table[chosen.length][amount];
  const at = total > BigInt(0) ? index % total : BigInt(0);
  const way = useMemo(() => (total > BigInt(0) ? changeWay(chosen, table, amount, at) : null), [chosen, table, amount, at, total]);
  const gap = largestGap(chosen);
  const top = chosen[chosen.length - 1];
  const most = table[chosen.length].reduce((a, b) => (b > a ? b : a), BigInt(1));
  // Many coins make the last bars tower over the rest; then the heights show logarithms.
  const logs = log10Big(most) > 2.5;
  const height = (v: bigint) => (v === BigInt(0) ? 0 : logs ? (0.35 + log10Big(v)) / (0.35 + log10Big(most)) : ratio(v, most));
  const box = useRef({ left: 0, step: 1 });
  const pick = (x: number) => setAmount(clamp(Math.floor((x - box.current.left) / box.current.step), 0, MOST));
  const toggle = (c: number) => setChosen(chosen.includes(c) ? chosen.filter((v) => v !== c) : [...chosen, c].sort((a, b) => a - b));
  const without = chosen.length ? table[chosen.length - 1][amount] : BigInt(0);
  const pile = way?.flatMap((n, k) => new Array<number>(n).fill(chosen[k])).reverse() ?? [];
  return (
    <DemoFrame>
      <Stage<true>
        height={(w) => (w < 480 ? 280 : 320)}
        pan
        label={`Bars for the amounts 0 to ${MOST}. ${amount} is chosen: ${ways(total)}. Arrow keys change the amount.`}
        drag={{ start: (x) => (pick(x), true), move: pick }}
        onKeyDown={(e) => {
          const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
          if (!d) return;
          e.preventDefault();
          setAmount(clamp(amount + d, 0, MOST));
        }}
      >
        {(w, h) => {
          const [left, base] = [12, h - 26];
          const step = (w - 24) / (MOST + 1);
          box.current = { left, step };
          const depth = base - 44;
          return (
            <>
              <Words x={12} y={13} anchor="start" size={11} colour={INK.dim}>{`ways to make each amount${logs ? ' (logarithmic scale)' : ''}`}</Words>
              {Array.from({ length: MOST + 1 }, (_, a) => {
                const x = left + a * step;
                const on = a === amount;
                const sum = table[chosen.length][a];
                if (sum === BigInt(0)) return <path key={a} d={`M${x + step * 0.2},${base - 7}l${step * 0.6},5m0,-5l${-step * 0.6},5`} stroke={INK.warn} strokeWidth={1.4} />;
                return (
                  <g key={a} opacity={on ? 1 : 0.72}>
                    {chosen.map((c, k) => {
                      // The part of the bar where c is the largest coin used.
                      const [lo, hi] = [height(table[k][a]) * depth, height(table[k + 1][a]) * depth];
                      return hi > lo ? <rect key={c} x={x + 0.5} y={base - hi} width={Math.max(1, step - 1)} height={hi - lo} fill={colourOf(c)} /> : null;
                    })}
                    {!chosen.length && <rect x={x + 0.5} y={base - depth} width={Math.max(1, step - 1)} height={depth} fill={INK.exact} />}
                  </g>
                );
              })}
              <rect x={left + amount * step - 1} y={30} width={step + 2} height={base - 28} fill="none" stroke={INK.point} strokeWidth={1.5} />
              {top !== undefined && amount >= top && table[chosen.length][amount - top] > BigInt(0) && (
                <>
                  <rect x={left + (amount - top) * step - 1} y={base - height(table[chosen.length][amount - top]) * depth - 2} width={step + 2} height={height(table[chosen.length][amount - top]) * depth + 4} fill="none" stroke={INK.exact} strokeDasharray="3 3" />
                  <path d={`M${left + (amount - top + 0.5) * step},${base + 3}Q${left + (amount - top / 2 + 0.5) * step},${base + 14} ${left + (amount + 0.5) * step},${base + 3}`} fill="none" stroke={INK.exact} strokeWidth={1.5} />
                </>
              )}
              {[0, 20, 40, 60, 80, 100].filter((a) => Math.abs(a - amount) > 6).map((a) => <Words key={a} x={left + (a + 0.5) * step} y={h - 9} size={11} colour={INK.dim}>{String(a)}</Words>)}
              <Words x={clamp(left + (amount + 0.5) * step, 14, w - 14)} y={h - 9} size={13} bold colour={INK.point}>{String(amount)}</Words>
            </>
          );
        }}
      </Stage>
      <Stage height={(w) => (w < 480 ? 150 : 130)} label={way ? `One way to make ${amount}: ${pile.join(' + ') || 'no coins at all'}` : `${amount} cannot be made`}>
        {(w, h) => {
          if (!way) return <Words x={w / 2} y={h / 2} size={15} colour={INK.warn}>{`${amount} cannot be made with these coins`}</Words>;
          // Coins in rows, overlapping only when there are many of them.
          const size = (c: number) => 11 + 9 * Math.sqrt(c / 50);
          const row = Math.max(1, Math.ceil(pile.length / Math.floor((w - 20) / 30)));
          const perRow = Math.ceil(pile.length / row) || 1;
          const gapX = Math.min(44, (w - 50) / perRow);
          const gapY = Math.min(40, (h - 20) / row);
          return pile.map((c, i) => {
            const [r, k] = [Math.floor(i / perRow), i % perRow];
            const inRow = Math.min(perRow, pile.length - r * perRow);
            return (
              <g key={i} transform={`translate(${w / 2 + (k - (inRow - 1) / 2) * gapX},${h / 2 + (r - (row - 1) / 2) * gapY})`}>
                <circle r={size(c)} fill={colourOf(c)} stroke={INK.background} strokeWidth={2} />
                <circle r={size(c) - 3} fill="none" stroke={INK.background} opacity={0.35} />
                <text textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700} fill={INK.background}>{c}</text>
              </g>
            );
          });
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kinds of coin">
          {COINS.map((c) => {
            const on = chosen.includes(c);
            return (
              <button key={c} type="button" aria-pressed={on} aria-label={`Coin worth ${c}`} onClick={() => toggle(c)} className="flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold" style={{ borderColor: colourOf(c), background: on ? colourOf(c) : 'transparent', color: on ? INK.background : colourOf(c) }}>
                {c}
              </button>
            );
          })}
        </div>
        <LabeledSlider label="Amount" min={0} max={MOST} value={amount} onValueChange={setAmount} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setIndex((at + total - BigInt(1)) % total)} disabled={total < BigInt(2)}>Way before</ActionButton>
          <ActionButton primary onClick={() => setIndex((at + BigInt(1)) % total)} disabled={total < BigInt(2)}>Next way</ActionButton>
          <ActionButton onClick={() => setIndex(randomWay(chosen, table, amount, rng.current)!.index)} disabled={total < BigInt(2)}>Any way</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(total)} label={`ways to make ${amount}${way ? `; this is number ${full(at + BigInt(1))}` : ''}`} />
          <DemoStat value={gap === null ? 'no end' : gap < 0 ? 'none' : gap} label={gap === null ? 'to the amounts that cannot be made' : gap < 0 ? 'amounts that cannot be made' : 'largest amount that cannot be made'} tone="rose" />
        </div>
        <DemoCallout>
          {!chosen.length
            ? 'Without coins there is one way to make 0, and no way to make anything else. Add a coin.'
            : amount >= top
              ? `Is a ${top} used or not? Without it there are ${full(without)}. With at least one, take it away and ${amount - top} is left, which can be made in ${ways(table[chosen.length][amount - top])}. ${full(without)} + ${full(table[chosen.length][amount - top])} = ${full(total)}.`
              : `A ${top} is too large for ${amount}, so the count is the same as without it: ${full(total)}.`}
          {chosen.length > 0 && ` As a series, multiply ${chosen.length < 4 ? chosen.map((c) => `1/(1 − z^{${c}})`).join(' · ') : `${several(chosen.length, 'fraction')} such as 1/(1 − z^{${top}})`} and read off the term with z^{${amount}}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
