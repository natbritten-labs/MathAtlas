'use client';

import React, { useMemo, useState } from 'react';
import { describe } from '@/lib/group-theory/catalogue';
import { fromTable } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, SERIES } from '../shared/kit';

const NAMES = ['a', 'b', 'c', 'd'];

export interface Verdict {
  identity: number | null;
  /** Elements with no inverse, when there is an identity. */
  stuck: number[];
  /** The first triple whose brackets matter. */
  triple: [number, number, number] | null;
  triples: number;
}
/** Test an operation table against the axioms, by trying everything. */
export function judge(n: number, t: readonly number[]): Verdict {
  const f = (a: number, b: number) => t[a * n + b];
  const all = Array.from({ length: n }, (_, i) => i);
  const identity = all.find((e) => all.every((a) => f(a, e) === a && f(e, a) === a)) ?? null;
  const stuck = identity === null ? [] : all.filter((a) => !all.some((b) => f(a, b) === identity && f(b, a) === identity));
  let triple: Verdict['triple'] = null;
  let triples = 0;
  for (const a of all) for (const b of all) for (const c of all) if (f(f(a, b), c) !== f(a, f(b, c))) {
    triple ??= [a, b, c];
    triples++;
  }
  return { identity, stuck, triple, triples };
}
const START: Record<string, number[]> = {
  'Nearly right': [0, 1, 2, 3, 1, 0, 3, 2, 2, 3, 1, 0, 3, 2, 0, 0],
  // Subtraction on a clock with four hours.
  'Subtract': [0, 3, 2, 1, 1, 0, 3, 2, 2, 1, 0, 3, 3, 2, 1, 0],
  'Larger one': [0, 1, 2, 3, 1, 1, 2, 3, 2, 2, 2, 3, 3, 3, 3, 3],
  'Clock': [0, 1, 2, 3, 1, 2, 3, 0, 2, 3, 0, 1, 3, 0, 1, 2],
  'Klein': [0, 1, 2, 3, 1, 0, 3, 2, 2, 3, 0, 1, 3, 2, 1, 0],
};

/** Write your own rule for combining four things, and find out which axioms it breaks. */
export function IdentityInverseFinder() {
  const n = 4;
  const [table, setTable] = useState<readonly number[]>(START['Nearly right']);
  const [from, setFrom] = useState('Nearly right');
  const v = useMemo(() => judge(n, table), [table]);
  const good = v.identity !== null && !v.stuck.length && !v.triple;
  const name = useMemo(() => {
    if (!good) return null;
    // Put the identity first, as the library expects.
    const e = v.identity!;
    const swap = (x: number) => (x === e ? 0 : x === 0 ? e : x);
    return describe(fromTable(n, Array.from({ length: n * n }, (_, i) => swap(table[swap(Math.floor(i / n)) * n + swap(i % n)]))));
  }, [good, table, v.identity]);
  const f = (a: number, b: number) => table[a * n + b];
  const [x, y, z] = v.triple ?? [0, 0, 0];
  const lit = new Map<number, string>();
  if (v.triple) {
    lit.set(x * n + y, 'ring-sky-400');
    lit.set(f(x, y) * n + z, 'ring-sky-400');
    lit.set(y * n + z, 'ring-amber-400');
    lit.set(x * n + f(y, z), 'ring-amber-400');
  }
  const tile = (i: number, big = false) => (
    <span className={`inline-flex items-center justify-center rounded font-semibold text-slate-950 ${big ? 'h-full w-full text-lg' : 'h-6 w-6 text-sm'}`} style={{ background: SERIES[[5, 0, 1, 3][i]] }}>{NAMES[i]}</span>
  );
  const rows: [string, boolean, React.ReactNode][] = [
    ['Closed', true, 'Every box holds one of the four letters, so nothing can fall outside.'],
    ['Identity', v.identity !== null, v.identity !== null ? <>{tile(v.identity)} leaves everything alone, in its row and in its column.</> : 'No letter has both its row and its column equal to the headings.'],
    ['Inverses', v.identity !== null && !v.stuck.length, v.identity === null ? 'There is no identity to get back to.' : v.stuck.length ? <>{v.stuck.map((s) => <span key={s}>{tile(s)} </span>)} cannot be undone.</> : 'Each letter has a partner that undoes it from both sides.'],
    ['Associative', !v.triple, v.triple ? <>({tile(x)}{tile(y)}){tile(z)} is {tile(f(f(x, y), z))}, but {tile(x)}({tile(y)}{tile(z)}) is {tile(f(x, f(y, z)))}. {v.triples} of the 64 triples fail.</> : 'All 64 triples give the same answer whichever pair is combined first.'],
  ];
  return (
    <DemoFrame>
      <div className="bg-[#0a0a1a] p-4 sm:p-6" data-keyboard-scope>
        <div className="mx-auto grid max-w-sm grid-cols-5 gap-1.5 sm:gap-2">
          <div className="flex aspect-square items-center justify-center text-xs text-slate-400">x · y</div>
          {[0, 1, 2, 3].map((b) => <div key={b} className="flex aspect-square items-end justify-center pb-1 text-lg font-semibold text-slate-300">{NAMES[b]}</div>)}
          {[0, 1, 2, 3].map((a) => (
            <React.Fragment key={a}>
              <div className="flex aspect-square items-center justify-end pr-2 text-lg font-semibold text-slate-300">{NAMES[a]}</div>
              {[0, 1, 2, 3].map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-label={`${NAMES[a]} times ${NAMES[b]} is ${NAMES[f(a, b)]}. Press to change it.`}
                  onClick={() => setTable((t) => t.map((q, i) => (i === a * n + b ? (q + 1) % n : q)))}
                  className={`aspect-square rounded-md transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-white ${lit.has(a * n + b) ? `ring-3 ${lit.get(a * n + b)}` : ''}`}
                >
                  {tile(f(a, b), true)}
                </button>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
      <DemoControls>
        <ul className="space-y-1.5 text-sm">
          {rows.map(([title, ok, why]) => (
            <li key={title} className="flex items-start gap-2">
              <span aria-hidden className={`mt-0.5 font-bold ${ok ? 'text-teal-600 dark:text-teal-400' : 'text-rose-600 dark:text-rose-400'}`}>{ok ? '✓' : '✗'}</span>
              <span className="leading-7"><strong>{title}</strong><span className="sr-only">{ok ? ' holds' : ' fails'}</span>. {why}</span>
            </li>
          ))}
        </ul>
        <DemoCallout>
          {good ? (
            <>You have a group. It is <strong><MathText>{name}</MathText></strong>, {name === 'Z_4' ? 'the turns of a square' : 'the symmetries of a rectangle'}, with your letters on it. There are 16 ways to fill in this table and get a group: 12 of this kind and 4 of the other.</>
          ) : (
            <>Tap a box to change its letter, and repair the rule until all four lines have a tick. Of the 4,294,967,296 ways to fill in the table, only 16 make a group.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Table to start from" options={Object.keys(START).map((k) => ({ value: k, label: k }))} value={from} onValueChange={(k) => {
            setFrom(k);
            setTable(START[k]);
          }} />
          <ActionButton onClick={() => setTable(START[from])} disabled={table === START[from]}>Start again</ActionButton>
        </div>
        <DemoNote>Where two brackets disagree, the boxes used by the first way are ringed in blue and those used by the second in yellow.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
