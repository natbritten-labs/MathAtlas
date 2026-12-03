'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { isFunctionInto, type PartialFunction } from '@/lib/set-theory/functions';
import { formatBig } from '@/lib/set-theory/counting';
import { braceLength, braceString, functionAsSet, readFunction, vonNeumann } from '@/lib/set-theory/pure-sets';
import { ArrowDiagram } from '../shared/ArrowDiagram';
import { INK } from '../shared/canvas';
import { BraceLine } from './parts';

/**
 * Everything from nothing, tab three: a function as a set of pairs. Draw the arrows of a function
 * from {0, …, n − 1} to {0, …, m − 1}; it is written as the set of its pairs (i, f(i)), then with the
 * pairs as Kuratowski sets of numerals, then all the way down to ∅. The lengths show how fast pure
 * sets grow, and the library reads the function back off the set to show nothing was lost.
 */

const MAX_N = 4;
const MAX_M = 4;
const names = (k: number) => Array.from({ length: k }, (_, i) => String(i));
const setOf = (k: number) => (k === 0 ? 'the empty set' : `{${names(k).join(', ')}}`);

export function FunctionPanel() {
  const [n, setN] = useState(2);
  const [m, setM] = useState(3);
  const [f, setF] = useState<PartialFunction>([1, 2, 0, 0]);

  const value = f.slice(0, n).map((v) => (v !== null && v < m ? v : null));
  const total = isFunctionInto(value, m);
  const set = total ? functionAsSet(value) : null;
  const readBack = set ? readFunction(set, n) : null;

  const resize = (nextN: number, nextM: number) => {
    setF((old) => Array.from({ length: MAX_N }, (_, i) => (old[i] !== null && old[i]! < nextM ? old[i] : i < nextN ? 0 : null)));
    setN(nextN);
    setM(nextM);
  };

  const pairs = value.map((v, i) => `(${i}, ${v ?? '?'})`).join(', ');

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:p-4">
        <ArrowDiagram
          n={n}
          m={m}
          value={value}
          onChange={(next) => setF((old) => old.map((v, i) => (i < n ? next[i] : v)))}
          domainNames={names(n)}
          codomainNames={names(m)}
          domainLabel="A"
          codomainLabel="B"
          ariaLabel={`Draw a function from ${setOf(n)} to ${setOf(m)}`}
        />
        <div className="min-w-0 space-y-2 rounded-lg p-3" style={{ background: INK.background }}>
          <p className="break-all font-mono text-sm" style={{ color: INK.text }}>
            f = {n === 0 ? '∅' : `{${pairs}}`}
          </p>
          {set ? (
            <>
              <BraceLine set={set} numerals prefix="as pure sets of numerals: " className="text-xs" />
              <BraceLine set={set} prefix="all the way down: " className="text-xs text-muted-foreground" />
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Draw an arrow from every element of A to see f written as a pure set.</p>
          )}
        </div>
      </div>

      <DemoControls>
        {set && readBack && (
          <DemoCallout tone="emerald">
            {n === 0
              ? 'The empty function, from the empty set, has no pairs at all: it is ∅ itself.'
              : `Reading the set back: each member is a Kuratowski pair, the first entries ${readBack.map((_, i) => i).join(', ')} each appear once, so it is a function, with f = (${readBack.join(', ')}). Every function between finite sets is a pure set like this one.`}
          </DemoCallout>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={set ? set.members.length : '—'} label="pairs (one per element of A)" />
          <DemoStat value={set ? braceString(set, { numerals: true }).length : '—'} label="characters with numerals by name" />
          <DemoStat value={set ? formatBig(braceLength(set)) : '—'} label="characters written down to ∅" tone="amber" />
          <DemoStat value={set ? set.rank : '—'} label="rank (depth of nesting)" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Size of A" value={n} min={0} max={MAX_N} onValueChange={(v) => resize(v, m)} />
          <LabeledSlider label="Size of B" value={m} min={1} max={MAX_M} onValueChange={(v) => resize(n, v)} />
        </div>
        <DemoNote>
          Drag, or tap an element of A and then its target. The numeral 3 alone takes {braceLength(vonNeumann(3))} characters down to ∅, so a pair of numerals takes
          many more: written in pure sets, even tiny pieces of mathematics are long, which is why nobody writes them out.
        </DemoNote>
      </DemoControls>
    </>
  );
}
