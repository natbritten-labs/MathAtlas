'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fewestPrimes } from '@/lib/goldbach/letters';
import { PROVEN_LIMIT, parseWhole, shortestSum } from '@/lib/goldbach/window';
import { Board, Caption, Chip, Key, TextField, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const CELLS = 300;
const COLOUR = [INK.faint, INK.prime, INK.sum, INK.bad];

/** The fewest primes that add to each number, and to any number you type. */
export function HowManyDoYouNeed() {
  const [text, setText] = useState('27');
  const [n, setN] = useState(BigInt(27));
  const parsed = useMemo(() => {
    const r = parseWhole(text, 40);
    return r.n !== null && r.n < BigInt(2) ? { n: null, error: 'no sum of primes is smaller than 2' } : r;
  }, [text]);
  const set = (t: string) => {
    setText(t);
    const r = parseWhole(t, 40);
    if (r.n !== null && r.n >= BigInt(2)) setN(r.n);
  };
  const few = useMemo(() => fewestPrimes(CELLS, false), []);
  const sum = useMemo(() => shortestSum(n), [n]);
  const tally = [1, 2, 3].map((k) => few.reduce((s, v) => s + (v === k ? 1 : 0), 0));

  return (
    <DemoFrame>
      <Board>
        <p>
          <Chip c={INK.picked} solid>{whole(n)}</Chip>{' '}
          {!sum ? 'could not be split within this search' : sum.length === 1 ? (n >= PROVEN_LIMIT ? 'is itself a probable prime' : 'is itself a prime') : <>= {sum.map((p, i) => <React.Fragment key={i}>{i > 0 && ' + '}<Chip>{whole(p)}</Chip></React.Fragment>)}</>}
        </p>
        <Caption>Numbers 1 to {CELLS}, coloured by the fewest primes that add to them</Caption>
        <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(14px, 1fr))' }} role="img" aria-label={`Up to ${CELLS}: ${tally[0]} need one prime, ${tally[1]} need two and ${tally[2]} need three.`}>
          {Array.from({ length: CELLS }, (_, i) => i + 1).map((m) => <div key={m} title={`${m}: ${few[m] || 'impossible'}`} onClick={() => m > 1 && set(String(m))} className="aspect-square rounded-[2px]" style={{ background: COLOUR[few[m]], boxShadow: n === BigInt(m) ? `0 0 0 2px ${INK.picked}` : undefined }} />)}
        </div>
        <Key items={[[INK.prime, 'one: a prime'], [INK.sum, 'two'], [INK.bad, 'three'], [INK.faint, '1, which is no sum of primes'], [INK.picked, 'your number']]} />
      </Board>
      <DemoControls>
        <TextField label="Any whole number from 2 on" value={text} onChange={set} error={parsed.error} maxLength={60} />
        <div className="flex flex-wrap gap-2">
          {['27', '95', '1000', '2027', '10^30 + 1'].map((t) => <ActionButton key={t} onClick={() => set(t)}>{t.startsWith('10^') ? <span>10<sup>30</sup> + 1</span> : t}</ActionButton>)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((k) => <DemoStat key={k} value={tally[k - 1]} label={`numbers up to ${CELLS} need ${['one prime', 'two', 'three'][k - 1]}`} />)}
        </div>
        <DemoCallout>
          {!sum
            ? 'The search tried every first prime below 100,000 and gave up. That is a limit of this page.'
            : sum.length === 3
              ? `${whole(n)} needs three. It is odd, so two primes would have to include 2, and ${whole(n - BigInt(2))} is not prime.`
              : sum.length === 2
                ? `Two primes are enough for ${whole(n)}. ${n % BigInt(2) === BigInt(0) ? 'Goldbach’s conjecture says that every even number from 4 on is like this.' : 'That is lucky for an odd number: it is 2 more than a prime.'}`
                : n >= PROVEN_LIMIT ? `${whole(n)} passes the test for primes. At this size that makes it a probable prime, and if it is one, one is enough.` : `${whole(n)} is prime, so one is enough.`}
        </DemoCallout>
        <DemoNote>No number anyone has tried needs more than three. The best theorem allows four.{n >= PROVEN_LIMIT ? ' At this size the primes shown are probable primes.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
