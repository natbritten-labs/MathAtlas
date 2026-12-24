'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FEW_PRIMES } from '@/lib/goldbach/status';
import { Board, Key, Plot, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const COVERS = { all: 'every number above 1', odd: 'every odd number above 1', even: 'every even number', large: 'every large number' } as const;

/** How many primes are always enough, year by year. */
export function DownToFour() {
  const [i, setI] = useState(0);
  const f = FEW_PRIMES[i];

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={320}
          left={62}
          x={[1925, 2020]}
          y={[0.35, 6.1]}
          xTicks={[1930, 1950, 1970, 1990, 2010]}
          yTicks={[Math.log10(3), 1, 2, 3, 4, 5, 6]}
          formatX={String}
          formatY={(v) => whole(Math.round(10 ** v))}
          xLabel="year"
          yLabel="this many primes are always enough"
          label={`${f.who}, ${f.year}: ${f.count} primes are enough for ${COVERS[f.covers]}.`}
        >
          {({ x, y, box }) => (
            <>
              <line x1={box.left} x2={box.right} y1={y(Math.log10(3))} y2={y(Math.log10(3))} stroke={INK.bad} strokeWidth={2} strokeDasharray="6 4" />
              <path d={FEW_PRIMES.map((g, j) => `${j ? `H${x(g.year)}V` : `M${x(g.year)},`}${y(Math.log10(g.count))}`).join('')} fill="none" stroke={INK.good} strokeWidth={2.5} />
              {FEW_PRIMES.map((g, j) => <circle key={g.year} cx={x(g.year)} cy={y(Math.log10(g.count))} r={j === i ? 8 : 5.5} fill={j === i ? INK.picked : INK.good} onClick={() => setI(j)} style={{ cursor: 'pointer' }} />)}
            </>
          )}
        </Plot>
        <Key items={[[INK.good, 'proved'], [INK.bad, 'three: what Goldbach’s conjecture would give'], [INK.picked, 'your choice']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Result" value={i + 1} displayValue={`${f.who}, ${f.year}`} min={1} max={FEW_PRIMES.length} onValueChange={(v) => setI(v - 1)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${i === 0 ? 'under ' : ''}${whole(f.count)}`} label="primes" tone="emerald" />
          <DemoStat value={COVERS[f.covers]} label="covers" className="[&>div:first-child]:whitespace-normal [&>div:first-child]:text-sm" />
        </div>
        <DemoCallout>{f.note}</DemoCallout>
        <DemoNote>Three is the least that could work: 27 is not prime, and 25 is not prime either, so 27 is no sum of two.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
