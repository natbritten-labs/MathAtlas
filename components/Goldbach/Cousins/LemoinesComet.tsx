'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { lemoinePrediction, lemoineWays } from '@/lib/goldbach/cousins';
import { primeTable } from '@/lib/goldbach/partitions';
import { Board, Chip, Key, Plot, dot, whole } from '../shared/Plot';
import { CLASSES, INK } from '../shared/palette';

const MAX = 20_000;

/** Lemoine's version: an odd number as a prime plus twice a prime. */
export function LemoinesComet() {
  const [half, setHalf] = useState(4000);
  const [show, setShow] = useState(false);
  const ways = useMemo(() => lemoineWays(MAX), []);
  const table = useMemo(() => primeTable(MAX), []);
  const n = 2 * half + 1;
  const model = useMemo(() => {
    const out: [number, number][] = [];
    for (let m = 21; m <= MAX; m += 38) out.push([m, lemoinePrediction(m)]);
    return out;
  }, []);
  const top = useMemo(() => ways.reduce((a, b) => Math.max(a, b), 0) * 1.05, [ways]);
  let q = 0;
  for (let c = 2; 2 * c < n; c++) {
    if (table[c] && table[n - 2 * c]) {
      q = c;
      break;
    }
  }
  const guess = lemoinePrediction(n);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={330}
          x={[0, MAX]}
          y={[0, top]}
          xLabel="odd number n"
          yLabel="ways to write n as p + 2q"
          onPoint={(v) => setHalf(Math.max(3, Math.min(MAX / 2 - 1, Math.round((v - 1) / 2))))}
          paint={(ctx, { x, y }) => {
            for (let m = 7; m <= MAX; m += 2) {
              ctx.fillStyle = CLASSES[m % 3 ? 0 : 1];
              dot(ctx, x(m), y(ways[m]), 1);
            }
            if (show) {
              ctx.fillStyle = INK.model;
              for (const [m, v] of model) dot(ctx, x(m), y(v), 1.8);
            }
          }}
          label={`Lemoine's comet up to ${MAX}. ${n} has ${ways[n]} ways.`}
        >
          {({ x, y }) => <circle cx={x(n)} cy={y(ways[n])} r={6} fill="none" stroke={INK.picked} strokeWidth={2.5} />}
        </Plot>
        <p><Chip c={INK.sum} solid>{whole(n)}</Chip> = <Chip>{whole(n - 2 * q)}</Chip> + 2 · <Chip>{q}</Chip></p>
        <Key items={[[CLASSES[1], 'multiples of 3'], [CLASSES[0], 'other odd numbers'], ...(show ? [[INK.model, 'prediction, for a sample'] as const] : []), [INK.picked, 'your number']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Odd number n" value={half} displayValue={whole(n)} min={3} max={MAX / 2 - 1} onValueChange={setHalf} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={show} onPressedChange={setShow} aria-label="Show the prediction">Show the prediction</ToggleButton>
          <ActionButton onClick={() => setHalf(3)}>Start at 7</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ways[n]} label={ways[n] === 1 ? 'way, exactly' : 'ways, exactly'} />
          <DemoStat value={guess.toFixed(1)} label="predicted" tone="violet" />
        </div>
        <DemoCallout>
          {n < 30
            ? 'The list starts at 7 = 3 + 2 · 2. Below that there is no room for a prime and twice a prime.'
            : `The same bands as in Goldbach’s comet, and for the same reason: ${n % 3 === 0 ? `${whole(n)} is a multiple of 3, which doubles its chances.` : `${whole(n)} is not a multiple of 3, so it sits in the lower band.`}`}
        </DemoCallout>
        <DemoNote>Émile Lemoine asked this in 1894. It has been checked to 10<sup>13</sup> (Juhász, Bartalos, Magyar and Farkas, 2024) and, like Goldbach’s conjecture, it is open. Proving it would give the three-primes theorem at once, because 2q is q + q.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
