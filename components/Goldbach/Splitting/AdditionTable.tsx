'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/abc/factor';
import { Board, Caption, Key } from '../shared/Plot';
import { INK } from '../shared/palette';

const ODD = primesUpTo(60).slice(1);

/** Add odd primes in a table and see which even numbers they reach. */
export function AdditionTable() {
  const [k, setK] = useState(7);
  const [sum, setSum] = useState(24);
  const primes = ODD.slice(0, k);
  const top = primes[k - 1];
  const reached = useMemo(() => {
    const s = new Set<number>();
    for (const p of ODD.slice(0, k)) for (const q of ODD.slice(0, k)) s.add(p + q);
    return s;
  }, [k]);
  const mine = Math.min(sum, 2 * top);
  const evens = Array.from({ length: top - 2 }, (_, i) => 6 + 2 * i);
  const gaps = evens.filter((e) => !reached.has(e));
  const run = gaps.length ? gaps[0] - 2 : 2 * top;
  const hits = primes.filter((p) => primes.includes(mine - p)).length;

  return (
    <DemoFrame>
      <Board>
        <div className="mx-auto grid max-w-xl gap-px text-center font-mono text-[11px] tabular-nums sm:text-xs" style={{ gridTemplateColumns: `repeat(${k + 1}, minmax(0, 1fr))` }}>
          <div className="py-1" style={{ color: INK.dim }}>+</div>
          {primes.map((q) => <div key={q} className="py-1 font-bold" style={{ color: INK.prime }}>{q}</div>)}
          {primes.map((p) => (
            <React.Fragment key={p}>
              <div className="py-1 font-bold" style={{ color: INK.prime }}>{p}</div>
              {primes.map((q) => {
                const on = p + q === mine;
                return <div key={q} className="rounded-sm py-1" style={{ background: on ? INK.sum : INK.panel, color: on ? INK.background : INK.dim }}>{p + q}</div>;
              })}
            </React.Fragment>
          ))}
        </div>
        <Caption>Even numbers from 6 to {2 * top}</Caption>
        <div className="flex flex-wrap gap-1">
          {evens.map((e) => (
            <button key={e} type="button" onClick={() => setSum(e)} aria-label={`${e}, ${reached.has(e) ? 'reached' : 'missing'}`} className="min-w-8 rounded px-1 py-1 font-mono text-xs tabular-nums focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ border: `1px solid ${reached.has(e) ? INK.good : INK.bad}`, color: reached.has(e) ? INK.good : INK.bad, boxShadow: e === mine ? `0 0 0 2px ${INK.picked}` : undefined }}>
              {e}
            </button>
          ))}
        </div>
        <Key items={[[INK.prime, 'odd primes'], [INK.sum, `sums equal to ${mine}`], [INK.good, 'in the table'], [INK.bad, 'missing'], [INK.picked, 'your sum']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Odd primes in the table" value={k} min={2} max={12} onValueChange={setK} />
        <LabeledSlider label="Sum to find" value={mine} min={6} max={2 * top} step={2} onValueChange={setSum} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={hits} label={`times ${mine} appears`} />
          <DemoStat value={run} label="every even number from 6 to here is in the table" tone="emerald" />
        </div>
        <DemoCallout>
          {gaps.length
            ? `With primes up to ${top}, the first even number missing is ${gaps[0]}. ${hits === 0 && mine !== gaps[0] ? `${mine} is missing too, but only because the table is too small. ` : ''}Add more primes and the green run grows. Goldbach’s conjecture says it never gets stuck.`
            : `The primes 3 to ${top} reach every even number from 6 to ${2 * top}, with nothing missing.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
