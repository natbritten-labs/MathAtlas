'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { equalSumSubsets, parseNumberList, randomTwoDigit, MAX_SUBSET_NUMBERS } from '@/lib/proofs/pigeonhole';
import { INK } from '../shared/palette';

/**
 * IMO 1972, Problem 1, on the reader's numbers: ten distinct two-digit numbers have 1,023
 * non-empty subsets but at most 945 possible totals, so two subsets share a total; removing their
 * common elements leaves two disjoint subsets with equal sums. The search finds them.
 */

export function EqualSubsets() {
  const [text, setText] = useState(() => randomTwoDigit(5).join(', '));
  const [seed, setSeed] = useState(6);
  const parsed = useMemo(() => parseNumberList(text, { min: 1, max: 99, maxCount: MAX_SUBSET_NUMBERS, minCount: 2, distinct: true }), [text]);
  const values = useMemo(() => (parsed.ok ? parsed.values : []), [parsed]);
  const result = useMemo(() => (values.length ? equalSumSubsets(values) : null), [values]);
  const pair = result?.pair ?? null;
  const pigeons = result?.subsets ?? 0;
  const holes = result?.maxSum ?? 0;
  const forced = pigeons > holes;
  const twoDigitTen = values.length === 10 && values.every((v) => v >= 10);

  const roleOf = (i: number) => (pair?.a.includes(i) ? 'a' : pair?.b.includes(i) ? 'b' : pair && pair.firstA.includes(i) && pair.firstB.includes(i) ? 'common' : 'none');
  const colour = { a: INK.object, b: INK.second, common: INK.muted, none: INK.panel } as const;

  return (
    <DemoFrame>
      <div className="flex flex-wrap justify-center gap-2 p-4" style={{ background: INK.background }}>
        {values.map((v, i) => {
          const role = roleOf(i);
          return (
            <span
              key={i}
              className="inline-flex h-10 min-w-10 items-center justify-center rounded-md px-2 font-mono text-sm"
              style={{
                background: role === 'none' || role === 'common' ? INK.panel : colour[role],
                color: role === 'a' || role === 'b' ? INK.background : role === 'common' ? INK.muted : INK.text,
                border: `1px solid ${role === 'common' ? INK.muted : INK.grid}`,
                textDecoration: role === 'common' ? 'line-through' : undefined,
              }}
            >
              {v}
            </span>
          );
        })}
        {pair && (
          <p className="w-full pt-2 text-center font-mono text-sm" style={{ color: INK.text }}>
            <span style={{ color: INK.object }}>{pair.a.map((i) => values[i]).join(' + ')}</span> = {pair.sum} ={' '}
            <span style={{ color: INK.second }}>{pair.b.map((i) => values[i]).join(' + ')}</span>
          </p>
        )}
      </div>
      <DemoControls>
        <label className="block">
          <span className="mb-1 block text-xs text-muted-foreground">Your numbers: 2 to {MAX_SUBSET_NUMBERS} distinct whole numbers from 1 to 99</span>
          <input className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={text} spellCheck={false} aria-label="Numbers" onChange={(e) => setText(e.target.value)} />
        </label>
        {!parsed.ok && <p className="text-sm" style={{ color: INK.fails }}>{parsed.error[0].toUpperCase() + parsed.error.slice(1)}.</p>}
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setText(randomTwoDigit(seed).join(', '));
              setSeed(seed + 1);
            }}
          >
            Ten new two-digit numbers
          </ActionButton>
          <ActionButton onClick={() => setText('1, 2, 4, 8, 16, 32, 64')}>Powers of two</ActionButton>
          <ActionButton onClick={() => setText('90, 91, 92, 93, 94, 95, 96, 97, 98, 99')}>The ten largest</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pigeons.toLocaleString('en-US')} label="Non-empty subsets: the pigeons" />
          <DemoStat value={holes.toLocaleString('en-US')} label="Possible totals 1 … sum of all: the boxes" />
          <DemoStat value={result ? result.distinctSums.toLocaleString('en-US') : '—'} label="Totals that actually occur" />
        </div>
        <DemoCallout tone={pair ? 'emerald' : parsed.ok ? 'rose' : undefined}>
          {!parsed.ok || !result ? (
            <>Type some numbers, or press a button.</>
          ) : pair ? (
            <>
              {forced ? (
                <>
                  {pigeons.toLocaleString('en-US')} subsets but only {holes.toLocaleString('en-US')} possible totals, so two subsets must share a total
                  {twoDigitTen ? ', whatever ten two-digit numbers you choose' : ''}.{' '}
                </>
              ) : (
                <>There are fewer subsets than possible totals here, so the counting argument promises nothing, yet a match exists anyway. </>
              )}
              The search found two subsets with the same total; crossing out the numbers they share (grey) leaves the teal and amber subsets, disjoint and still equal.
            </>
          ) : (
            <>
              No two subsets share a total: all {result.distinctSums.toLocaleString('en-US')} totals differ. With {pigeons.toLocaleString('en-US')} subsets and{' '}
              {holes.toLocaleString('en-US')} possible totals there were never more pigeons than boxes, so the principle did not apply. The hypothesis matters.
            </>
          )}
        </DemoCallout>
        <DemoNote>The search runs through all 2ⁿ − 1 subsets and stops at nothing: with at most {MAX_SUBSET_NUMBERS} numbers that is at most {(2 ** MAX_SUBSET_NUMBERS - 1).toLocaleString('en-US')} sums.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
