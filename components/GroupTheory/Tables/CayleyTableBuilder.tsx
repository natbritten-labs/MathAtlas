'use client';

import React, { useMemo, useState } from 'react';
import { allTables, consistent } from '@/lib/group-theory/tables';
import { seeded } from '@/lib/group-theory/perm';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, count, listed, several, shade } from '../shared/kit';

const NAMES = 'eabcdfgh';
const bits = (x: number) => {
  let k = 0;
  for (let y = x; y; y &= y - 1) k++;
  return k;
};

/** Fill in a group table. Whatever is forced by your choices fills itself in. */
export function CayleyTableBuilder() {
  const [n, setN] = useState(6);
  const [mine, setMine] = useState<readonly number[]>(() => new Array<number>(36).fill(-1));
  const [seed, setSeed] = useState(2);
  const set = allTables(n);
  const now = useMemo(() => consistent(set, mine), [set, mine]);
  const chosen = mine.filter((v) => v >= 0).length;
  const free = Array.from(now.options).flatMap((o, i) => (bits(o) > 1 ? [i] : []));
  const colour = (v: number) => (v === 0 ? '#f8fafc' : shade([0, 1, 2, 3, 4, 6, 7, 8][v - 1], 9));
  const clear = (size: number) => setMine(new Array<number>(size * size).fill(-1));
  const pick = (i: number) => {
    // What could go here if this box were emptied?
    const without = mine.map((v, j) => (j === i ? -1 : v));
    const o = consistent(set, without).options[i];
    const ways = Array.from({ length: n }, (_, v) => v).filter((v) => o & (1 << v));
    if (ways.length < 2 && mine[i] < 0) return;
    const next = mine[i] < 0 ? ways[0] : ways[ways.indexOf(mine[i]) + 1] ?? -1;
    setMine(mine.map((v, j) => (j === i ? next : v)));
  };
  const row = (i: number) => Math.floor(i / n);

  return (
    <DemoFrame>
      <div className="bg-[#0a0a1a] p-3 sm:p-5" data-keyboard-scope>
        <div className="mx-auto grid gap-1" style={{ gridTemplateColumns: `minmax(0, 0.6fr) repeat(${n}, minmax(0, 1fr))`, maxWidth: 26 + n * 58 }}>
          <span />
          {Array.from({ length: n }, (_, b) => <span key={b} className="pb-0.5 text-center text-base font-semibold text-slate-300">{NAMES[b]}</span>)}
          {Array.from({ length: n * n }, (_, i) => {
            const o = now.options[i];
            const only = bits(o) === 1 ? Math.log2(o) : -1;
            const own = mine[i] >= 0;
            const box = (
              <button
                key={i}
                type="button"
                onClick={() => pick(i)}
                aria-label={`${NAMES[row(i)]} times ${NAMES[i % n]}: ${only >= 0 ? `${NAMES[only]}${own ? ', your choice' : ', forced'}` : `${bits(o)} letters possible`}`}
                className={`flex aspect-square min-w-0 items-center justify-center rounded text-base font-bold text-slate-950 focus-visible:outline-2 focus-visible:outline-white sm:text-lg ${own ? 'ring-3 ring-white' : ''} ${only < 0 ? 'border border-dashed border-slate-600 hover:border-teal-400' : ''}`}
                style={only >= 0 ? { background: colour(only), opacity: own || row(i) === 0 || i % n === 0 ? 1 : 0.82 } : undefined}
              >
                {only >= 0 ? NAMES[only] : <span className="text-xs font-normal text-slate-400">{bits(o)}</span>}
              </button>
            );
            return i % n ? box : [<span key={`h${i}`} className="flex items-center justify-end pr-1 text-base font-semibold text-slate-300">{NAMES[row(i)]}</span>, box];
          })}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Number of letters" options={[3, 4, 5, 6, 7, 8].map((v) => ({ value: v, label: `${v} letters` }))} value={n} onValueChange={(v) => {
          setN(v);
          clear(v);
        }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!free.length} onClick={() => {
            const r = seeded(seed);
            setSeed(seed + 1);
            const i = free[Math.floor(r() * free.length)];
            const ways = Array.from({ length: n }, (_, v) => v).filter((v) => now.options[i] & (1 << v));
            const v = ways[Math.floor(r() * ways.length)];
            setMine(mine.map((w, j) => (j === i ? v : w)));
          }}>Fill one for me</ActionButton>
          <ActionButton onClick={() => clear(n)} disabled={!chosen}>Empty it</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(now.count)} label={now.count === 1 ? 'table still possible' : 'tables still possible'} />
          <DemoStat value={chosen} label="boxes you chose" />
          <DemoStat value={n * n - free.length - chosen} label="boxes filled by force" />
        </div>
        <DemoCallout>
          {now.count === 1 ? (
            chosen ? <>{several(chosen, 'choice')} settled everything. This is <strong><MathText>{set.kinds[now.kinds[0]]}</MathText></strong>.</> : <>There is only one group table with {n} letters, so there was nothing to choose.</>
          ) : now.kinds.length === 1 ? (
            <>{count(now.count)} ways to finish remain, and all of them give <strong><MathText>{set.kinds[now.kinds[0]]}</MathText></strong>. They differ only in which letter plays which part.</>
          ) : (
            <>Tap a box to put a letter in it. A number says how many letters are still possible there. The finished table can be <MathText>{listed(now.kinds.map((k) => set.kinds[k])).replace(/ and ([^,]*)$/, ' or $1')}</MathText>.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
