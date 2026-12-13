'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { inversionCount, moveAcross, rivalryGraph, rivalsOnSide, sameSidePairs, swapIfInverted, unhappy } from '@/lib/proofs/monovariants';
import { randomSequence } from '@/lib/proofs/erdosSzekeres';
import { INK } from '../shared/palette';

/**
 * Two processes that must stop. Sorting by swapping out-of-order neighbours: the number of
 * inversions falls by exactly one per swap. Splitting a group with at most three rivals each:
 * moving anyone with two or more rivals on their side lowers the number of rival pairs sharing a
 * side. A whole number that strictly falls cannot fall forever.
 */

type Mode = 'sort' | 'split';
const W = 340;
const H = 220;

export function Monovariant() {
  const [mode, setMode] = useState<Mode>('sort');
  // Sorting.
  const [len, setLen] = useState(8);
  const [seed, setSeed] = useState(2);
  const [arr, setArr] = useState(() => randomSequence(8, 2));
  const [swaps, setSwaps] = useState(0);
  const [lastSwap, setLastSwap] = useState<number | null>(null);
  // Splitting.
  const [people, setPeople] = useState(10);
  const [gseed, setGseed] = useState(3);
  const edges = useMemo(() => rivalryGraph(people, gseed), [people, gseed]);
  const [side, setSide] = useState<number[]>(() => new Array(10).fill(0));
  const [moved, setMoved] = useState(0);
  const [lastMove, setLastMove] = useState<{ v: number; before: number } | null>(null);

  const inv = inversionCount(arr);
  const start = inv + swaps;
  const sides = side.length === people ? side : new Array<number>(people).fill(0);
  const bad = sameSidePairs(sides, edges);
  const upset = unhappy(sides, edges);

  const newArray = (n: number, sd: number) => {
    setArr(randomSequence(n, sd));
    setSwaps(0);
    setLastSwap(null);
  };
  const swapAt = (i: number) => {
    if (i < 0 || i + 1 >= arr.length || arr[i] <= arr[i + 1]) return;
    setArr(swapIfInverted(arr, i));
    setSwaps((s) => s + 1);
    setLastSwap(i);
  };
  const firstInverted = arr.findIndex((x, i) => i + 1 < arr.length && x > arr[i + 1]);

  const resetSplit = (n: number, sd: number) => {
    setPeople(n);
    setGseed(sd);
    setSide(new Array<number>(n).fill(0));
    setMoved(0);
    setLastMove(null);
  };
  const move = (v: number) => {
    if (!upset.includes(v)) return;
    setLastMove({ v, before: bad });
    setSide(moveAcross(sides, v));
    setMoved((m) => m + 1);
  };
  const runSplit = () => {
    let s = sides;
    let count = 0;
    for (let u = unhappy(s, edges); u.length && count < 200; u = unhappy(s, edges)) {
      s = moveAcross(s, u[0]);
      count++;
    }
    setSide(s);
    setMoved(moved + count);
    setLastMove(null);
  };

  const bw = W / arr.length;
  const maxV = Math.max(1, ...arr);
  const vy = (v: number) => 20 + (v * (H - 40)) / Math.max(1, people - 1);
  const vx = (s: number) => (s === 0 ? 100 : W - 100);

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        {mode === 'sort' ? (
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Bars in the order ${arr.join(', ')}; ${inv} inversions.`}>
            {arr.map((v, i) => {
              const inverted = i + 1 < arr.length && v > arr[i + 1];
              const h = (v / maxV) * (H - 50);
              return (
                <g key={v} onClick={() => swapAt(i)} style={{ cursor: inverted ? 'pointer' : 'default' }} role="button" aria-label={`Bar ${v} at position ${i + 1}${inverted ? ', out of order with the next' : ''}`}>
                  <rect x={i * bw + 3} y={H - 26 - h} width={bw - 6} height={h} rx={3} fill={lastSwap !== null && (i === lastSwap || i === lastSwap + 1) ? INK.highlight : INK.object} fillOpacity={0.85} />
                  <text x={i * bw + bw / 2} y={H - 10} textAnchor="middle" fontSize={11} fill={INK.dim} pointerEvents="none">
                    {v}
                  </text>
                  {inverted && <line x1={i * bw + bw / 2} x2={(i + 1) * bw + bw / 2} y1={H - 26 - h - 6} y2={H - 26 - h - 6} stroke={INK.fails} strokeWidth={2} pointerEvents="none" />}
                </g>
              );
            })}
          </svg>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${people} people split into two sides; ${bad} rival pairs share a side.`}>
            <text x={100} y={12} textAnchor="middle" fontSize={10} fill={INK.dim}>
              Side A
            </text>
            <text x={W - 100} y={12} textAnchor="middle" fontSize={10} fill={INK.dim}>
              Side B
            </text>
            {edges.map(([a, b], k) => {
              const same = sides[a] === sides[b];
              const x1 = vx(sides[a]);
              const x2 = vx(sides[b]);
              const bulge = sides[a] === 0 ? -1 : 1;
              const d = same
                ? `M${x1},${vy(a)} Q${x1 + bulge * (20 + Math.abs(a - b) * 9)},${(vy(a) + vy(b)) / 2} ${x2},${vy(b)}`
                : `M${x1},${vy(a)} L${x2},${vy(b)}`;
              return <path key={k} d={d} fill="none" stroke={same ? INK.fails : INK.muted} strokeWidth={same ? 2 : 1} strokeOpacity={same ? 0.9 : 0.5} />;
            })}
            {sides.map((s, v) => {
              const isUpset = upset.includes(v);
              return (
                <g key={v} onClick={() => move(v)} style={{ cursor: isUpset ? 'pointer' : 'default' }} role="button" aria-label={`Person ${v + 1}, ${rivalsOnSide(v, sides, edges)} rivals on their side${isUpset ? ', can move' : ''}`}>
                  <circle cx={vx(s)} cy={vy(v)} r={8} fill={lastMove?.v === v ? INK.highlight : INK.panel} stroke={isUpset ? INK.highlight : INK.object} strokeWidth={isUpset ? 2.5 : 1.5} />
                  <text x={vx(s)} y={vy(v) + 3} textAnchor="middle" fontSize={8} fill={lastMove?.v === v ? INK.background : INK.text} pointerEvents="none">
                    {v + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Process"
          options={[
            { value: 'sort', label: 'Sorting by swaps' },
            { value: 'split', label: 'Splitting rivals' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'sort' ? (
          <>
            <LabeledSlider
              label="Bars"
              value={len}
              min={2}
              max={14}
              onValueChange={(v) => {
                setLen(v);
                newArray(v, seed);
              }}
            />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => swapAt(firstInverted)} disabled={firstInverted < 0}>
                Swap the first out-of-order pair
              </ActionButton>
              <ActionButton
                onClick={() => {
                  let a = arr;
                  let n = 0;
                  while (inversionCount(a) > 0) {
                    const i = a.findIndex((x, k) => k + 1 < a.length && x > a[k + 1]);
                    a = swapIfInverted(a, i);
                    n++;
                  }
                  setArr(a);
                  setSwaps(swaps + n);
                  setLastSwap(null);
                }}
                disabled={inv === 0}
              >
                Run to the end
              </ActionButton>
              <ActionButton
                onClick={() => {
                  newArray(len, seed + 1);
                  setSeed(seed + 1);
                }}
              >
                Shuffle
              </ActionButton>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={inv} label="Inversions left: the monovariant" tone="emerald" />
              <DemoStat value={swaps} label="Swaps made" />
              <DemoStat value={start} label="Swaps + inversions (never changes)" />
            </div>
            <DemoCallout tone={inv === 0 ? 'emerald' : undefined}>
              {inv === 0 ? (
                <>
                  Sorted after {swaps} swaps, exactly the {start} inversions the shuffle started with. Any order of swaps would have taken the same number: each removes one
                  inversion and no more.
                </>
              ) : lastSwap !== null ? (
                <>
                  You swapped {arr[lastSwap]} and {arr[lastSwap + 1]}. That pair was the only one whose order changed, so the inversions fell by exactly one, to {inv}. A whole
                  number that falls by one each step and cannot go below 0 runs out: at most {inv} more swaps, whichever pairs you pick.
                </>
              ) : (
                <>
                  {inv} inversions: pairs of bars in the wrong order, near or far apart. Click a bar marked with a rose line to swap it with its right neighbour; the inversion count
                  is the monovariant that proves the process stops.
                </>
              )}
            </DemoCallout>
          </>
        ) : (
          <>
            <LabeledSlider label="People" value={people} min={4} max={16} onValueChange={(v) => resetSplit(v, gseed)} />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => upset.length && move(upset[0])} disabled={upset.length === 0}>
                Move someone unhappy
              </ActionButton>
              <ActionButton onClick={runSplit} disabled={upset.length === 0}>
                Run to the end
              </ActionButton>
              <ActionButton onClick={() => resetSplit(people, gseed + 1)}>New group</ActionButton>
              <ActionButton onClick={() => resetSplit(people, gseed)} disabled={moved === 0}>
                Everyone back on side A
              </ActionButton>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={bad} label="Rival pairs on one side: the monovariant" tone="emerald" />
              <DemoStat value={upset.length} label="People with 2+ rivals on their side" />
              <DemoStat value={moved} label="Moves made" />
            </div>
            <DemoCallout tone={upset.length === 0 ? 'emerald' : undefined}>
              {upset.length === 0 ? (
                <>
                  Done after {moved} move{moved === 1 ? '' : 's'}: everyone has at most one rival on their own side. The process had to stop, because the number of same-side rival
                  pairs fell at every move and started at only {edges.length}.
                </>
              ) : lastMove ? (
                <>
                  Person {lastMove.v + 1} had at least two rivals on their side and, with at most three in all, at most one on the other. Moving them broke at least two same-side
                  pairs and made at most one, so the count fell from {lastMove.before} to {bad}. It can fall only so many times.
                </>
              ) : (
                <>
                  Each person has at most three rivals (lines; rose when they share a side). Anyone ringed in yellow has two or more rivals on their side: click them to move them
                  across. Can the moves go on for ever?
                </>
              )}
            </DemoCallout>
          </>
        )}
        <DemoNote>
          A monovariant is a quantity that only moves one way. When it is a whole number that falls at every step and is bounded below, the process must stop: the
          well-ordering principle at work.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
