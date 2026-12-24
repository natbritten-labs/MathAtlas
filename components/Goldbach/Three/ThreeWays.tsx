'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { exactlyK } from '@/lib/goldbach/letters';
import { orderedByConvolution, primeTable } from '@/lib/goldbach/partitions';
import { orderedTriples } from '@/lib/goldbach/three';
import { Board, Chip, Key, Plot, dot, whole } from '../shared/Plot';
import { CLASSES, INK } from '../shared/palette';

const MAX = 20_000;
type K = 2 | 3;

/** Two primes against three: the same plot, and how much further the lower edge is from zero. */
export function ThreeWays() {
  const [k, setK] = useState<K>(3);
  const [pick, setPick] = useState(12_345);
  const { counts, table } = useMemo(() => {
    const table = primeTable(MAX);
    return { table, counts: { 2: orderedByConvolution(MAX, table), 3: orderedTriples(MAX) } };
  }, []);
  const list = counts[k];
  const n = k === 3 ? Math.min(MAX - 1, pick - (pick % 2) + 1) : Math.min(MAX, pick - (pick % 2));
  const top = useMemo(() => {
    let t = 0;
    for (const v of list) t = Math.max(t, v);
    return t * 1.05;
  }, [list]);
  // Lowest and highest count among the numbers just below MAX.
  const { lo, hi } = useMemo(() => {
    let lo = Infinity;
    let hi = 0;
    for (let m = MAX - 1000 + (k === 3 ? 1 : 0); m <= MAX; m += 2) {
      lo = Math.min(lo, list[m]);
      hi = Math.max(hi, list[m]);
    }
    return { lo, hi };
  }, [list, k]);
  const sum = useMemo(() => exactlyK(Math.max(9, n), k, false, table), [n, k, table]);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={350}
          left={56}
          x={[0, MAX]}
          y={[0, top]}
          xLabel={k === 3 ? 'odd number n' : 'even number n'}
          yLabel={`ordered ways to write n as ${k === 3 ? 'three' : 'two'} primes`}
          onPoint={(v) => setPick(Math.max(10, Math.round(v)))}
          paint={(ctx, { x, y }) => {
            for (let m = k === 3 ? 9 : 6; m <= MAX; m += 2) {
              ctx.fillStyle = CLASSES[m % 3 === 0 ? 1 : 0];
              dot(ctx, x(m), y(list[m]), 0.9);
            }
          }}
          label={`Ways to write numbers up to ${MAX} as ${k} primes. ${n} has ${list[n]}.`}
        >
          {({ x, y }) => <circle cx={x(n)} cy={y(list[n])} r={6} fill="none" stroke={INK.picked} strokeWidth={2.5} />}
        </Plot>
        <p><Chip c={INK.sum} solid>{whole(n)}</Chip> = {sum?.map((p, i) => <React.Fragment key={i}>{i > 0 && ' + '}<Chip>{whole(p)}</Chip></React.Fragment>)}</p>
        <Key items={[[CLASSES[1], 'multiples of 3'], [CLASSES[0], 'other numbers'], [INK.picked, 'your number, with one of its sums']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Number of primes" value={k} onValueChange={setK} options={[{ value: 2, label: 'Two primes, even numbers' }, { value: 3, label: 'Three primes, odd numbers' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPick(Math.max(10, n - 2))}>Previous</ActionButton>
          <ActionButton onClick={() => setPick(Math.min(MAX, n + 2))}>Next</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(list[n])} label={`ordered ways for ${whole(n)}`} />
          <DemoStat value={`${(hi / lo).toFixed(2)}×`} label={`most ways against fewest, among the last 500 numbers below ${whole(MAX)}`} />
        </div>
        <DemoCallout>
          {k === 3
            ? `Near ${whole(MAX)} every odd number has at least ${whole(lo)} ways, and the band is narrow: the best has only ${(hi / lo).toFixed(2)} times as many as the worst. ${n % 3 === 0 ? 'Multiples of 3 now sit at the bottom.' : ''}`
            : `Near ${whole(MAX)} the counts run from ${whole(lo)} to ${whole(hi)}, a factor of ${(hi / lo).toFixed(1)}. Switch to three primes and see how the band tightens and the counts grow.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
