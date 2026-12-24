'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestGuessScore } from '@/lib/goldbach/sieve';
import { Board, Key, Plot, pathThrough, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const FROM = 1_000_000;
const COUNT = 1500;
const ZS = [2, 3, 5, 7, 11, 17, 29, 47, 73, 113, 199, 317, 499, 701, 1009];

/** Odd or even number of prime factors? The best guess when only small factors are visible. */
export function GuessTheParity() {
  const [i, setI] = useState(4);
  const scores = useMemo(() => ZS.map((z) => bestGuessScore(FROM, COUNT, z)), []);
  const s = scores[i];
  const z = ZS[i];

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={300}
          x={[Math.log10(2), Math.log10(1100)]}
          y={[0.4, 1.03]}
          xTicks={[2, 5, 10, 30, 100, 300, 1000].map(Math.log10)}
          yTicks={[0.5, 0.6, 0.7, 0.8, 0.9, 1]}
          formatX={(v) => String(Math.round(10 ** v))}
          formatY={(v) => `${Math.round(100 * v)}%`}
          xLabel="prime factors you may see: up to z"
          yLabel="guesses right, at best"
          label={`Seeing prime factors up to ${z}, the best guess is right ${(100 * s.right).toFixed(1)} percent of the time.`}
        >
          {({ x, y, box }) => (
            <>
              <line x1={box.left} x2={box.right} y1={y(0.5)} y2={y(0.5)} stroke={INK.bad} strokeWidth={2} strokeDasharray="6 4" />
              <path d={pathThrough(scores.map((q, j) => [x(Math.log10(ZS[j])), y(q.right)] as const))} fill="none" stroke={INK.sum} strokeWidth={3} />
              {scores.map((q, j) => <circle key={j} cx={x(Math.log10(ZS[j]))} cy={y(q.right)} r={j === i ? 7 : 3.5} fill={j === i ? INK.picked : INK.sum} />)}
            </>
          )}
        </Plot>
        <Key items={[[INK.sum, 'best possible guess'], [INK.bad, 'tossing a coin'], [INK.picked, 'your z']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="You may see prime factors up to" value={i} displayValue={z} min={0} max={ZS.length - 1} onValueChange={setI} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${(100 * s.right).toFixed(1)}%`} label="of guesses right" />
          <DemoStat value={`${(100 * s.settled).toFixed(0)}%`} label="of numbers where nothing is left to guess" tone="emerald" />
        </div>
        <DemoCallout>
          {s.right > 0.999
            ? 'Now you can see every prime factor up to the square root, so whatever is left is 1 or a prime. That is full factoring, not a sieve.'
            : s.right < 0.56
              ? `Knowing every factor up to ${z} is barely better than a coin. The part you cannot see could have one more prime factor or one fewer, and that flips the answer.`
              : `At ${z} you beat the coin, because for ${(100 * s.settled).toFixed(0)}% of these numbers the unseen part is too small to split. For the rest you are still tossing a coin.`}
        </DemoCallout>
        <DemoNote>The {whole(COUNT)} numbers from {whole(FROM)} on. The score sorts them by the parity of the factors you see and by how many more could be hidden, and in each group uses whichever guess turned out better. No rule built on those two facts can beat it here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
