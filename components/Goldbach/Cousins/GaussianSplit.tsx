'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { gaussianSplits, isGaussianPrime } from '@/lib/goldbach/cousins';
import { Board, Key, Plot } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 24;
const text = (a: number, b: number) => `${a} + ${b === 1 ? '' : b}i`;

/** Even Gaussian integers as sums of two Gaussian primes in the same quadrant. */
export function GaussianSplit() {
  const [a, setA] = useState(15);
  const [b, setB] = useState(11);
  const [k, setK] = useState(0);
  const even = (a + b) % 2 === 0;
  const splits = useMemo(() => gaussianSplits(a, b), [a, b]);
  const i = Math.min(k, Math.max(0, splits.length - 1));
  const mine = splits[i];
  const primes = useMemo(() => {
    const out: [number, number][] = [];
    for (let x = 1; x <= MAX; x++) for (let y = 1; y <= MAX; y++) if (isGaussianPrime(x, y)) out.push([x, y]);
    return out;
  }, []);
  const set = (x: number, y: number) => { setA(Math.max(2, Math.min(MAX, Math.round(x)))); setB(Math.max(2, Math.min(MAX, Math.round(y)))); setK(0); };

  return (
    <DemoFrame>
      <Board>
        <Plot height={400} left={30} x={[0, MAX + 0.8]} y={[0, MAX + 0.8]} xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 5, 10, 15, 20]} xLabel="whole part" yLabel="multiple of i" onPoint={set} label={`${text(a, b)} has ${splits.length} splits into two Gaussian primes.`}>
          {({ x, y }) => (
            <>
              {primes.map(([p, q]) => <circle key={`${p},${q}`} cx={x(p)} cy={y(q)} r={2.6} fill={INK.prime} opacity={0.75} />)}
              {splits.map(([p, q, u, v]) => <g key={`${p},${q}`} fill={INK.sum}><circle cx={x(p)} cy={y(q)} r={4} /><circle cx={x(u)} cy={y(v)} r={4} /></g>)}
              {mine && <path d={`M${x(0)},${y(0)}L${x(mine[0])},${y(mine[1])}L${x(a)},${y(b)}L${x(mine[2])},${y(mine[3])}Z`} fill={INK.picked} fillOpacity={0.12} stroke={INK.picked} strokeWidth={2} />}
              <rect x={x(a) - 6} y={y(b) - 6} width={12} height={12} fill={even ? INK.sum : INK.slate} stroke={INK.picked} strokeWidth={2} transform={`rotate(45 ${x(a)} ${y(b)})`} />
            </>
          )}
        </Plot>
        <p>{mine ? <>{text(a, b)} = (<span style={{ color: INK.prime }}>{text(mine[0], mine[1])}</span>) + (<span style={{ color: INK.prime }}>{text(mine[2], mine[3])}</span>)</> : `${text(a, b)} has no split of this kind`}</p>
        <Key items={[[INK.prime, 'Gaussian primes'], [INK.sum, 'your target, and every prime used in a split'], [INK.picked, 'the split shown']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Whole part" value={a} min={2} max={MAX} onValueChange={(v) => set(v, b)} />
        <LabeledSlider label="Multiple of i" value={b} min={2} max={MAX} onValueChange={(v) => set(a, v)} />
        <LabeledSlider label="Which split" value={splits.length ? i + 1 : 0} displayValue={splits.length ? `${i + 1} of ${splits.length}` : 'none'} min={splits.length ? 1 : 0} max={Math.max(1, splits.length)} disabled={splits.length < 2} onValueChange={(v) => setK(v - 1)} />
        <DemoStat value={splits.length} label={splits.length === 1 ? 'split' : 'splits'} />
        <DemoCallout>
          {even
            ? `${text(a, b)} is even in this world, because ${a} + ${b} is an even number. ${splits.length ? `It has ${splits.length === 1 ? 'one split' : `${splits.length} splits`} with both primes strictly inside this quarter of the plane.` : ''} The conjecture is that this never fails, and it is open.`
            : `${a} + ${b} is odd, so ${text(a, b)} is an odd Gaussian integer. Only 1 + i can help here, as 2 does for ordinary odd numbers. ${splits.length ? 'It happens to work this time.' : 'It does not work this time.'}`}
        </DemoCallout>
        <DemoNote>This form of the conjecture is Oliver Knill’s (arXiv 1606.05958, 2016): both parts of the target above 1, both primes with positive parts. C. A. Holben and J. H. Jordan had asked similar questions in 1968.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
