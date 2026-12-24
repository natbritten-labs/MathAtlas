'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { exactlyK } from '@/lib/goldbach/letters';
import { pairsOf, primeTable } from '@/lib/goldbach/partitions';
import { Board, Chip } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 300;
const TABLE = primeTable(MAX + 2);
type Way = 'up' | 'down';

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md p-2" style={{ background: INK.panel }}>
      <p className="text-xs" style={{ color: INK.dim }}>{label}</p>
      <p className="mt-1 text-base">{children}</p>
    </div>
  );
}

/** Two primes for even numbers and three primes for every number: each version turned into the other. */
export function TwoOrThree() {
  const [way, setWay] = useState<Way>('up');
  const [n, setN] = useState(47);
  // Up: a number from 6 on, given two-prime splits. Down: an even number from 4 on, given three-prime sums.
  const up = way === 'up';
  const m = up ? Math.max(6, n) : Math.max(4, n - (n % 2));
  const take = m % 2 ? 3 : 2;
  const rest = m - take;
  const pairs = pairsOf(rest, TABLE);
  const pair = pairs[Math.floor(pairs.length / 2)];
  const triple = exactlyK(m + 2, 3, false, TABLE)!;
  const left = [...triple];
  left.splice(left.indexOf(2), 1);

  return (
    <DemoFrame>
      <Board>
        {up ? (
          <>
            <Line label={`1. ${m} is ${m % 2 ? 'odd, so take away the prime 3' : 'even, so take away the prime 2'}`}><Chip c={INK.sum} solid>{m}</Chip> = <Chip>{take}</Chip> + <Chip c={INK.sum}>{rest}</Chip></Line>
            <Line label="2. what is left is even, so split it into two primes"><Chip c={INK.sum}>{rest}</Chip> = <Chip>{pair[0]}</Chip> + <Chip>{pair[1]}</Chip></Line>
            <Line label="3. three primes"><Chip c={INK.sum} solid>{m}</Chip> = <Chip>{take}</Chip> + <Chip>{pair[0]}</Chip> + <Chip>{pair[1]}</Chip></Line>
          </>
        ) : (
          <>
            <Line label={`1. write ${m} + 2 as three primes`}><Chip c={INK.sum}>{m + 2}</Chip> = {triple.map((p, i) => <React.Fragment key={i}>{i > 0 && ' + '}<Chip c={p === 2 ? INK.picked : INK.prime}>{p}</Chip></React.Fragment>)}</Line>
            <Line label="2. three odd numbers would add to an odd number, so one of the primes is 2"><Chip c={INK.picked}>2</Chip></Line>
            <Line label="3. take that 2 away"><Chip c={INK.sum} solid>{m}</Chip> = <Chip>{left[0]}</Chip> + <Chip>{left[1]}</Chip></Line>
          </>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Direction" value={way} onValueChange={setWay} options={[{ value: 'up', label: 'From two primes to three' }, { value: 'down', label: 'From three primes to two' }]} />
        <LabeledSlider label="Number" value={m} min={up ? 6 : 4} max={MAX} step={up ? 1 : 2} onValueChange={setN} />
        <DemoCallout>
          {up
            ? m % 2
              ? `If every even number from 4 on splits into two primes, then ${m} must be a sum of three. The reverse fails for odd numbers: a sum for ${m} shows that some smaller even number splits, and you do not get to choose which.`
              : `Taking away 2 leaves an even number, so the two-prime version covers ${m} as well.`
            : `Three primes for the even number ${m + 2} always give two primes for ${m}. So three primes for every number above 5 is exactly as strong as two primes for every even number above 2.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
