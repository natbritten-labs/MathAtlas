'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { binomial } from '@/lib/combinatorics/exact';
import { chainOf, chainShare, comparablePairs, contains, popcount } from '@/lib/combinatorics/pigeons';
import { DemoCallout, INK, Stage, pressable, tint } from '../shared/kit';

const NAMES = 'abcde';
const word = (n: number, m: number) => (m ? Array.from({ length: n }, (_, i) => (m & (1 << i) ? NAMES[i] : '')).join('') : '∅');
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const factorial = (k: number): number => (k < 2 ? 1 : k * factorial(k - 1));

/** Choose sets so that none lies inside another. How many can you have? */
export function SpernerLattice() {
  const [n, setN] = useState(4);
  const [family, setFamily] = useState<ReadonlySet<number>>(new Set([0b0001, 0b0110, 0b1010, 0b1100]));
  const [show, setShow] = useState<'edges' | 'chains'>('edges');
  const list = useMemo(() => [...family].filter((m) => m < 1 << n), [family, n]);
  const pairs = useMemo(() => comparablePairs(list), [list]);
  const wrong = new Set(pairs.flat());
  const most = Number(binomial(n, Math.floor(n / 2)));
  // Shares of the n! ladders, over the common denominator n!.
  const ladders = factorial(n);
  const through = list.reduce((s, m) => s + Math.round(ladders * chainShare(n, m)), 0);
  const g = gcd(through, ladders) || 1;
  const chains = useMemo(() => {
    const id = new Map<string, number>();
    return Array.from({ length: 1 << n }, (_, m) => {
      const c = chainOf(n, m).join();
      if (!id.has(c)) id.set(c, id.size);
      return id.get(c)!;
    });
  }, [n]);
  const toggle = (m: number) => {
    const next = new Set(list);
    if (!next.delete(m)) next.add(m);
    setFamily(next);
  };
  const layer = (k: number) => new Set(Array.from({ length: 1 << n }, (_, m) => m).filter((m) => popcount(m) === k));
  const levels = Array.from({ length: n + 1 }, (_, k) => [...layer(k)].sort((a, b) => (show === 'chains' ? chains[a] - chains[b] : word(n, a) < word(n, b) ? -1 : 1)));
  return (
    <DemoFrame>
      <Stage height={(w) => (w < 480 ? 420 : 460)} label={`All ${1 << n} subsets of ${n} letters, by size. ${list.length} chosen.`}>
        {(w, h) => {
          const gap = (h - 60) / n;
          const place = new Map<number, [number, number]>();
          levels.forEach((row, k) => row.forEach((m, i) => {
            const slot = Math.min(110, (w - 12) / Math.max(1, most));
            const x = show === 'chains' ? w / 2 + (chains[m] - (new Set(chains).size - 1) / 2) * slot : w / 2 + (i - (row.length - 1) / 2) * Math.min(130, (w - 12) / row.length);
            place.set(m, [x, h - 30 - k * gap]);
          }));
          const slot = (w - 12) / Math.max(1, most);
          const [rw, rh] = [Math.min(29, slot / 2 - 1.5), 15];
          return (
            <>
              {[...place].flatMap(([m, [x, y]]) => Array.from({ length: n }, (_, i) => i).filter((i) => !(m & (1 << i))).map((i) => {
                const up = m | (1 << i);
                const [x2, y2] = place.get(up)!;
                const along = show === 'chains' && chains[m] === chains[up];
                return <line key={`${m}-${i}`} x1={x} y1={y} x2={x2} y2={y2} stroke={along ? tint(chains[m]) : INK.axis} strokeWidth={along ? 5 : 1} opacity={along ? 0.8 : show === 'chains' ? 0.12 : 0.4} />;
              }))}
              {pairs.map(([a, b]) => <line key={`${a}-${b}`} x1={place.get(a)![0]} y1={place.get(a)![1]} x2={place.get(b)![0]} y2={place.get(b)![1]} stroke={INK.warn} strokeWidth={3} strokeDasharray="6 4" />)}
              {[...place].map(([m, [x, y]]) => {
                const on = list.includes(m);
                const blocked = !on && list.some((s) => contains(s, m) || contains(m, s));
                return (
                  <g key={m} {...pressable(`${m ? word(n, m) : 'empty set'}${on ? ', chosen' : blocked ? ', comparable with a chosen set' : ''}`, () => toggle(m), { pressed: on })}>
                    <rect x={x - rw} y={y - rh} width={2 * rw} height={2 * rh} rx={9} fill={on ? (wrong.has(m) ? INK.warn : INK.main) : INK.panel} stroke={on ? INK.text : blocked ? INK.grid : INK.good} strokeWidth={on ? 1.5 : 1.3} strokeDasharray={wrong.has(m) ? '4 3' : undefined} />
                    <text x={x} y={y + 0.5} fontSize={rw < 17 ? 10.5 : 13} textAnchor="middle" dominantBaseline="central" fontWeight={on ? 700 : 400} fill={on ? INK.background : blocked ? INK.muted : INK.text}>{word(n, m)}</text>
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <LabeledSlider label="Letters" value={n} min={2} max={5} onValueChange={setN} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Lines" value={show} onValueChange={setShow} options={[{ value: 'edges', label: 'Add one letter' }, { value: 'chains', label: 'Cover by chains' }]} />
          <ActionButton onClick={() => setFamily(layer(Math.floor(n / 2)))}>Take the middle row</ActionButton>
          <ActionButton onClick={() => setFamily(new Set())} disabled={!list.length}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={list.length} label="sets chosen" alarming={pairs.length > 0} />
          <DemoStat value={most} label="the most possible: the middle row" tone="cyan" />
          <DemoStat value={through % ladders === 0 ? through / ladders : `${through / g}/${ladders / g}`} label={`of the ${ladders} ladders from bottom to top, counted once for each set they pass through`} tone="amber" />
        </div>
        <DemoCallout>
          {pairs.length
            ? `${word(n, pairs[0][0])} lies inside ${word(n, pairs[0][1])} (dashed). Drop one of them, or the family is not allowed. ${through > ladders ? 'The ladders are now counted more often than there are ladders, which can only happen when some set holds another.' : ''}`
            : list.length === most
              ? `${most} sets and none inside another: you cannot do better. ${show === 'chains' ? `The thick chains show why. There are ${most} of them, and any family like this can take at most one set from each.` : 'Switch to the chains to see why.'}`
              : list.length === 0
                ? 'Pick sets with no one of them inside another. Teal edges mark the ones still allowed.'
                : `${list.length === 1 ? 'One set so far' : `${list.length} sets, none inside another`}. Every ladder from the empty set to the full one meets your family at most once, so these shares can never add up to more than 1. ${through === ladders ? 'They have reached 1, so no set can be added.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
