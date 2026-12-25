'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Bar, Board, Caption, Key, useLoop, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Cayley's hyperdeterminant of a 2 × 2 × 2 array t[4i + 2j + k]: real rank 2 when positive, 3 when negative. */
export function hyperdeterminant(t: readonly number[]): number {
  const [a, b, c, d, e, f, g, h] = t;
  return (
    a * a * h * h + b * b * g * g + c * c * f * f + d * d * e * e
    - 2 * (a * b * g * h + a * c * f * h + a * d * e * h + b * c * f * g + b * d * e * g + c * d * e * f)
    + 4 * (a * d * f * g + b * c * e * h)
  );
}

const normal = (rand: () => number) => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());

/** Draw random real 2 × 2 × 2 tensors and count how many need two blocks and how many need three. */
export function RandomRank() {
  const rand = useRef(makeRandom(11));
  const [tally, setTally] = useState({ two: 0, three: 0 });
  const [last, setLast] = useState<number[]>([1, 0, 0, 1, 0, 1, -1, 0]);
  const [running, setRunning] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  useLoop(box, running && tally.two + tally.three < 200_000, () => {
    let { two, three } = tally;
    let t: number[] = last;
    for (let i = 0; i < 500; i++) {
      t = Array.from({ length: 8 }, () => normal(rand.current));
      if (hyperdeterminant(t) > 0) two++;
      else three++;
    }
    setLast(t);
    setTally({ two, three });
  });
  const n = tally.two + tally.three;
  const share = n ? tally.two / n : 0;
  const margin = n ? 1.96 * Math.sqrt((share * (1 - share)) / n) : 0;
  const det = hyperdeterminant(last);
  const fmt = (v: number) => v.toFixed(2).replace('-', '−');

  return (
    <DemoFrame>
      <div ref={box}>
        <Board>
          <Caption>The latest tensor, as its two 2 × 2 slices. Its rank is decided by the sign of one polynomial in its eight numbers, Cayley’s hyperdeterminant.</Caption>
          <div className="flex flex-wrap gap-4 font-mono text-xs">
            {[0, 1].map((s) => (
              <div key={s} className="grid grid-cols-2 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="rounded px-2 py-1 text-right" style={{ background: INK.panel, color: s ? INK.b : INK.a }}>{fmt(last[4 * s + i])}</span>
                ))}
              </div>
            ))}
            <span className="self-center">hyperdeterminant {fmt(det)}: rank {det > 0 ? 2 : 3}</span>
          </div>
          <div className="space-y-2">
            <Bar share={share} colour={INK.c} label="rank 2: two blocks" value={whole(tally.two)} />
            <Bar share={1 - share} colour={INK.product} label="rank 3: three blocks" value={whole(tally.three)} />
          </div>
          <Key items={[[INK.a, 'first slice'], [INK.b, 'second slice'], [INK.c, 'rank 2'], [INK.product, 'rank 3']]} />
        </Board>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>{running ? 'Pause' : 'Run'}</ToggleButton>
          <ActionButton onClick={() => setTally({ two: 0, three: 0 })}>Start the count again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(n)} label="random tensors" />
          <DemoStat value={n ? `${(100 * share).toFixed(2)}%` : '–'} label="with rank 2" tone="emerald" />
          <DemoStat value={`${(100 * Math.PI / 4).toFixed(2)}%`} label="π/4, the exact chance" tone="violet" />
        </div>
        <DemoCallout>
          {n
            ? `${(100 * share).toFixed(1)}% ± ${(100 * margin).toFixed(1)}% of the tensors so far have rank 2, against π/4 = ${(100 * Math.PI / 4).toFixed(1)}%. The rest have rank 3, and neither kind is rare: over the real numbers a tensor’s rank is not one number that almost every tensor shares, as the rank of a matrix is.`
            : 'Press Run to draw random tensors.'}
        </DemoCallout>
        <DemoNote>
          Each entry is drawn from a standard normal distribution. The exact chance π/4 is due to Bergqvist and Forrester (2011). Over the complex numbers almost every 2 × 2 × 2 tensor has rank 2. Margins are 95% intervals.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
