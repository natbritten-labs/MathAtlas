'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';
import { Board, Key, PixelSvg } from '../shared/Plot';
import { INK } from '../shared/palette';

const KS = [2, 3, 4, 5];

/** Powers of N: the main term against the best bound by size, for sums of k primes. */
export function HowManyPrimes() {
  const [d100, setD] = useState(20);
  const d = d100 / 100;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={KS.length * 66 + 6} label={`With a saving of ${d.toFixed(2)}, the main term beats the bound by a power of N of ${KS.map((k) => `${((k - 2) * d).toFixed(2)} for ${k} primes`).join(', ')}.`}>
          {(w) => {
            const unit = (w - 92) / 4;
            return KS.map((k, i) => {
              const y = 6 + i * 66;
              const main = k - 1;
              const bound = main - (k - 2) * d;
              return (
                <g key={k}>
                  <text x={4} y={y + 13} fontSize={13} fontWeight={600} fill={INK.text}>{k} primes</text>
                  <rect x={4} y={y + 20} width={unit * main} height={14} rx={2} fill={INK.good} />
                  <rect x={4} y={y + 37} width={unit * bound} height={14} rx={2} fill={INK.bad} />
                  <text x={unit * main + 10} y={y + 32} fontSize={12} fill={INK.dim}><SvgMathText>{`N^${main}`}</SvgMathText></text>
                  <text x={unit * main + 10} y={y + 49} fontSize={12} fill={INK.dim}><SvgMathText>{`N^${bound.toFixed(2).replace(/\.?0+$/, '')} log N`}</SvgMathText></text>
                </g>
              );
            });
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'main term'], [INK.bad, 'worst case for the minor arcs, by size alone']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Saving δ: on the minor arcs S(α) is at most N^(1 − δ)" value={d100} displayValue={d.toFixed(2)} min={0} max={50} onValueChange={setD} aria-label="Saving on the minor arcs" />
        <DemoCallout>
          {d === 0
            ? 'With no saving at all, the bound is larger than the main term by a logarithm for every number of primes.'
            : `${d100 === 50 ? 'This is the largest saving that could hold, square-root cancellation. ' : ''}From three primes on, the bound is smaller than the main term by N^${d.toFixed(2)}, and more for each extra prime. For two primes the saving has nothing to act on: the bound stays at N log N whatever δ is.`}
        </DemoCallout>
        <DemoNote>For k primes, k − 2 of the factors S(α) are bounded by their highest value and the last two by their energy, which is about N log N. Vinogradov’s own saving was a power of log N, smaller than any power of N and still enough for three.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
