'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { factorNumber } from '@/lib/abc/factor';
import { SHAPES } from '@/lib/goldbach/status';
import { omegaTable } from '@/lib/twin-primes/omega';
import { Board, Key, Plot, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 20_000;
const factorText = (m: number) => {
  const f = factorNumber(m).flatMap(([p, e]) => Array<number>(e).fill(p));
  return f.length === 1 ? 'prime' : f.join(' · ');
};

/** Fifty years of theorems of the shape “every large even number is a + b”. */
export function NinePlusNine() {
  const [i, setI] = useState(0);
  const [half, setHalf] = useState(3000);
  const n = 2 * half;
  const s = SHAPES[i];
  const omega = useMemo(() => omegaTable(MAX), []);
  // The pair that uses as many factors as the theorem allows, so that the shapes can be told apart.
  const { count, sample } = useMemo(() => {
    let count = 0;
    let sample: [number, number] = [0, 0];
    let best = -1;
    for (let m = 2; m <= n - 2; m++) {
      if (omega[m] > s.a || omega[n - m] > s.b) continue;
      count++;
      const size = omega[m] + omega[n - m];
      if (size > best) [best, sample] = [size, [m, n - m]];
    }
    return { count, sample };
  }, [n, s, omega]);

  return (
    <DemoFrame>
      <Board>
        <Plot height={330} left={30} x={[0.4, 9.6]} y={[0.4, 9.6]} xTicks={[1, 2, 3, 4, 5, 6, 7, 8, 9]} yTicks={[1, 2, 3, 4, 5, 6, 7, 8, 9]} formatX={String} formatY={String} xLabel="a: most prime factors in the first number" yLabel="b: most prime factors in the second" label={`${s.who}, ${s.year}: ${s.a} + ${s.b}.`}>
          {({ x, y }) => (
            <>
              <path d={SHAPES.map((t, j) => `${j ? 'L' : 'M'}${x(t.a)},${y(t.b)}`).join('')} fill="none" stroke={INK.good} strokeWidth={1.5} opacity={0.5} />
              {SHAPES.map((t, j) => (
                <g key={`${t.a}+${t.b}`} onClick={() => setI(j)} style={{ cursor: 'pointer' }}>
                  <circle cx={x(t.a)} cy={y(t.b)} r={j === i ? 9 : 6} fill={j === i ? INK.picked : INK.good} />
                  {(j === i || t.a > 3) && <text x={x(t.a) + 10} y={y(t.b) + 21} textAnchor="middle" fontSize={12} fill={INK.text}>{t.year}</text>}
                </g>
              ))}
              <circle cx={x(1)} cy={y(1)} r={8} fill="none" stroke={INK.bad} strokeWidth={2.5} strokeDasharray="3 3" />
              <text x={x(1) + 13} y={y(1) + 5} fontSize={12} fill={INK.bad}>Goldbach</text>
            </>
          )}
        </Plot>
        <p className="[overflow-wrap:anywhere]">{whole(n)} = {whole(sample[0])} + {whole(sample[1])} <span style={{ color: INK.dim }}>({factorText(sample[0])}; {factorText(sample[1])})</span></p>
        <Key items={[[INK.good, 'proved for large even numbers'], [INK.picked, 'your choice'], [INK.bad, '1 + 1, still open']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Theorem" value={i + 1} displayValue={`${s.a} + ${s.b}, ${s.who}, ${s.year}`} min={1} max={SHAPES.length} onValueChange={(v) => setI(v - 1)} />
        <LabeledSlider label="Even number to try it on" value={half} displayValue={whole(n)} min={50} max={MAX / 2} step={10} onValueChange={setHalf} />
        <DemoStat value={whole(count)} label={`ways to write ${whole(n)} as (at most ${s.a} prime ${s.a === 1 ? 'factor' : 'factors'}) + (at most ${s.b}), in order`} tone="emerald" />
        <DemoCallout>
          {s.a > 1
            ? `${s.a} + ${s.b}: both numbers may have several prime factors. The dots move towards the corner as the sieves improve.`
            : s.b > 2
              ? 'Now the first number is a true prime. That needed news about primes in arithmetic progressions, on top of better sieves.'
              : 'Chen’s theorem, one step from the corner. Nobody has moved the dot since 1973.'}
        </DemoCallout>
        <DemoNote>Dates and names follow Table 1 of arXiv 2306.17769. Rényi’s result of 1948, a prime plus a number with at most K factors for some unspecified K, does not fit on the chart.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
