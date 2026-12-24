'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { exactlyK } from '@/lib/goldbach/letters';
import { primeTable } from '@/lib/goldbach/partitions';
import { Board, Chip, Key } from '../shared/Plot';
import { INK } from '../shared/palette';

type Id = 'margin' | 'euler' | 'even' | 'odd';
const LAST = 60;
const TABLE = primeTable(LAST);

const VERSIONS: Record<Id, { label: string; text: string; k: 2 | 3; asks: (n: number) => boolean }> = {
  margin: { label: 'Goldbach’s margin', text: 'Every number greater than 2 is a sum of three primes.', k: 3, asks: (n) => n > 2 },
  euler: { label: 'Euler’s reply', text: 'Every even number is a sum of two primes.', k: 2, asks: (n) => n % 2 === 0 },
  even: { label: 'Today, even numbers', text: 'Every even number greater than 2 is a sum of two primes.', k: 2, asks: (n) => n % 2 === 0 && n > 2 },
  odd: { label: 'Today, odd numbers', text: 'Every odd number greater than 5 is a sum of three primes.', k: 3, asks: (n) => n % 2 === 1 && n > 5 },
};

/** The versions of 1742 and of today, tested number by number, with 1 counted as a prime or not. */
export function WhatTheyWrote() {
  const [id, setId] = useState<Id>('margin');
  const [one, setOne] = useState(true);
  const [pick, setPick] = useState(28);
  const v = VERSIONS[id];
  const sums = useMemo(() => Array.from({ length: LAST }, (_, i) => exactlyK(i + 1, v.k, one, TABLE)), [v, one]);
  const misses = sums.flatMap((s, i) => (v.asks(i + 1) && !s ? [i + 1] : []));
  const mine = sums[pick - 1];

  return (
    <DemoFrame>
      <Board>
        <p className="font-semibold">{v.text}</p>
        <div role="group" aria-label="Numbers 1 to 60" className="grid grid-cols-10 gap-1 sm:grid-cols-[repeat(20,minmax(0,1fr))]">
          {sums.map((s, i) => {
            const n = i + 1;
            const c = !v.asks(n) ? INK.faint : s ? INK.good : INK.bad;
            return (
              <button
                key={n}
                type="button"
                onClick={() => setPick(n)}
                aria-label={`${n}: ${!v.asks(n) ? 'not asked about' : s ? `${s.join(' + ')}` : 'fails'}`}
                className="h-8 rounded text-xs font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{ background: c, color: v.asks(n) ? INK.background : INK.dim, boxShadow: n === pick ? `0 0 0 2px ${INK.picked}` : undefined }}
              >
                {n}
              </button>
            );
          })}
        </div>
        <p>
          <Chip c={INK.sum} solid>{pick}</Chip>{' '}
          {mine ? <>= {mine.map((m, i) => <React.Fragment key={i}>{i > 0 && ' + '}<Chip>{m}</Chip></React.Fragment>)}</> : `is not a sum of exactly ${v.k === 2 ? 'two' : 'three'} primes`}
          {!v.asks(pick) && <span style={{ color: INK.dim }}> (not a number this version asks about)</span>}
        </p>
        <Key items={[[INK.good, 'works'], [INK.bad, 'fails'], [INK.faint, 'not asked about'], [INK.picked, 'your number']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Version" value={id} onValueChange={setId} options={(Object.keys(VERSIONS) as Id[]).map((k) => ({ value: k, label: VERSIONS[k].label }))} />
        <ToggleButton pressed={one} onPressedChange={setOne} aria-label="Count 1 as a prime">Count 1 as a prime, as Goldbach did</ToggleButton>
        <DemoCallout>
          {misses.length === 0
            ? `No failures up to ${LAST}.${id === 'margin' ? ' With 1 allowed, even 3 = 1 + 1 + 1 passes.' : id === 'euler' ? ' With 1 allowed, 2 = 1 + 1 passes too.' : one ? ' This version was written for the modern rule, and the extra prime 1 only makes it easier.' : ' This is the form people work on now.'}`
            : `Without 1, this version fails at ${misses.join(', ')} and nowhere else up to ${LAST}. That is why the modern statement starts ${id === 'margin' ? 'at 6 for three primes' : 'at 4'}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
