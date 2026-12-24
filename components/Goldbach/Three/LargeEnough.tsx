'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CHECKED_ODD_LOG10, THRESHOLDS } from '@/lib/goldbach/three';
import { Board, Key, Plot, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const NOTES = [
  'Vinogradov had proved the theorem for “sufficiently large” numbers in 1937. Borozdkin put a figure on it, though he does not seem to have published the proof. Written out, that number would have over four million digits.',
  'Down to 1,347 digits: a great improvement, and still far out of reach of any computer.',
  'Now the proof starts at 28 digits, below the point that the computer had already passed. The two halves meet, and every odd number above 5 is covered.',
];

/** How large is large enough? The proof comes down from above and the computer comes up from below. */
export function LargeEnough() {
  const [i, setI] = useState(0);
  const t = THRESHOLDS[i];
  const gap = t.log10 - CHECKED_ODD_LOG10;

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={320}
          x={[1935, 2020]}
          y={[0, 7.5]}
          xTicks={[1940, 1960, 1980, 2000, 2020]}
          yTicks={[0, 1, 2, 3, 4, 5, 6, 7]}
          formatX={String}
          formatY={(v) => (v < 4 ? String(10 ** v) : v < 6 ? `${10 ** (v - 3)}k` : `${10 ** (v - 6)}M`)}
          xLabel="year"
          yLabel="digits in the number where the proof starts"
          label={`${t.who} in ${t.year}: the proof works above ${t.text}. The computer check covers odd numbers up to about 8.9 times 10 to the 30.`}
        >
          {({ x, y, box }) => {
            const level = y(Math.log10(CHECKED_ODD_LOG10 + 1));
            return (
              <>
                <rect x={box.left} width={box.right - box.left} y={level} height={box.bottom - level} fill={INK.prime} opacity={0.2} />
                <line x1={box.left} x2={box.right} y1={level} y2={level} stroke={INK.prime} strokeWidth={2} />
                {THRESHOLDS.map((s, j) => {
                  const top = y(Math.log10(s.log10 + 1));
                  return (
                    <g key={s.who} onClick={() => setI(j)} style={{ cursor: 'pointer' }}>
                      <path d={`M${x(s.year)},${box.top}V${top}`} stroke={INK.good} strokeWidth={j === i ? 10 : 6} opacity={j === i ? 1 : 0.5} />
                      <circle cx={x(s.year)} cy={top} r={j === i ? 8 : 6} fill={j === i ? INK.picked : INK.good} />
                    </g>
                  );
                })}
              </>
            );
          }}
        </Plot>
        <Key items={[[INK.good, 'covered by the proof, all the way up'], [INK.prime, 'covered by computer'], [INK.picked, 'your choice']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Threshold" value={i} onValueChange={setI} options={THRESHOLDS.map((s, j) => ({ value: j, label: `${s.who}, ${s.year}` }))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={t.text} label="the proof covers every odd number above this" tone="emerald" />
          <DemoStat value={gap > 0 ? whole(Math.round(gap)) : 'none'} label="digits left between the proof and the computer check" tone={gap > 0 ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout>{NOTES[i]}</DemoCallout>
        <DemoNote>Source: {t.source}. The computer check to 8.875 × 10<sup>30</sup> is by Helfgott and Platt (2013).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
