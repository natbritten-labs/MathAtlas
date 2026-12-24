'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { failures, randomWorld } from '@/lib/goldbach/model';
import { Board, Key, Plot, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const N = 4000;
const WORLDS = 16;

/** Sixteen worlds whose “primes” are chosen by lottery, and the even numbers each one fails to split. */
export function CoinFlipPrimes() {
  const [keep, setKeep] = useState(45);
  const [seed, setSeed] = useState(1);
  const worlds = useMemo(() => Array.from({ length: WORLDS }, (_, i) => failures(randomWorld(N, 1000 * seed + i, keep / 100), N)), [keep, seed]);
  const clean = worlds.filter((w) => w.length === 0).length;
  const lasts = worlds.filter((w) => w.length).map((w) => w[w.length - 1]);
  const last = lasts.length ? Math.max(...lasts) : 0;
  const total = worlds.reduce((s, w) => s + w.length, 0);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={340}
          x={[Math.log10(6), Math.log10(N)]}
          y={[0, WORLDS + 1]}
          xTicks={[1, 2, 3]}
          yTicks={[1, 4, 8, 12, 16]}
          formatX={(v) => `10${superscript(v)}`}
          xLabel="even number"
          yLabel="random world"
          label={`${WORLDS} random worlds. In all, ${total} even numbers up to ${N} could not be split; the largest was ${last || 'none'}.`}
        >
          {({ x, y, box }) => worlds.map((w, i) => (
            <g key={i}>
              <line x1={box.left} x2={box.right} y1={y(i + 1)} y2={y(i + 1)} stroke={w.length ? INK.faint : INK.good} strokeWidth={w.length ? 1 : 2} />
              {w.map((n) => <circle key={n} cx={x(Math.log10(n))} cy={y(i + 1)} r={3} fill={INK.bad} opacity={0.85} />)}
            </g>
          ))}
        </Plot>
        <Key items={[[INK.bad, 'an even number with no split'], [INK.good, 'a world with none']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="How many winning tickets, compared with real primes" value={keep} displayValue={`${keep}%`} min={15} max={100} step={5} onValueChange={setKeep} />
        <ActionButton primary onClick={() => setSeed((seed % 999) + 1)}>Sixteen new worlds</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${clean} of ${WORLDS}`} label="worlds where every even number splits" tone="emerald" />
          <DemoStat value={whole(total)} label="failures in all" tone="rose" />
          <DemoStat value={last ? whole(last) : 'none'} label="largest failure" tone="rose" />
        </div>
        <DemoCallout>
          {total === 0
            ? `With this many winners nothing fails in any of the ${WORLDS} worlds. If primes behaved like lottery numbers, Goldbach’s conjecture would be a near certainty.`
            : last >= N * 0.9
              ? `At ${keep}% the winners are so thin that failures run right up to the edge of the picture. Further out they would still stop, because the number of possible pairs keeps growing.`
              : `Even with only ${keep}% as many winners as there are primes, the failures bunch up among small numbers and then stop. The last one here is ${whole(last)}.`}
        </DemoCallout>
        <DemoNote>Each odd number m wins with probability 2/log m, which matches how common primes are among odd numbers near m. Checked up to {whole(N)}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
