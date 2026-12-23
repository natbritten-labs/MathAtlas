'use client';

import React, { useMemo, useRef, useState } from 'react';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { IRREGULAR_SHARE, expectedIndexShare, irregularIndices } from '@/lib/fermat/bernoulli';
import { primesUpTo } from '@/lib/langlands/arith';
import { num, percent } from '@/lib/fermat/text';
import { Axes, Board, Key, PixelSvg, linear, niceTicks, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Run {
  primes: number[];
  /** Number of irregular pairs of each prime done so far. */
  index: number[];
}
const advance = (s: Run): Run => ({ primes: s.primes, index: [...s.index, irregularIndices(s.primes[s.index.length]).length] });
const running = (s: Run) => s.index.length < s.primes.length;

/** Test prime after prime and compare the share of irregular ones with the heuristic. */
export function IrregularShare() {
  const [limit, setLimit] = useState(1500);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo<Run>(() => ({ primes: primesUpTo(limit).filter((p) => p > 2), index: [] }), [limit]);
  const run = usePausableRun(box, start, advance, running);
  const done = run.index.length;
  const irregular = run.index.filter((r) => r > 0).length;
  const share = done ? irregular / done : 0;
  const complete = done === run.primes.length;
  const curve = useMemo(() => {
    let bad = 0;
    return run.index.map((r, i): [number, number] => {
      if (r > 0) bad++;
      return [run.primes[i], bad / (i + 1)];
    });
  }, [run]);
  const tally = [0, 1, 2, 3].map((r) => (done ? run.index.filter((v) => v === r).length / done : 0));

  return (
    <DemoFrame>
      <div ref={box}>
        <Board>
          <PixelSvg height={230} label="Running share of irregular primes, with the predicted 39.3 percent.">
            {(w, h) => {
              const b = { left: 40, right: w - 12, top: 12, bottom: h - 34 };
              const x = linear(0, limit, b.left, b.right);
              const y = linear(0, 0.6, b.bottom, b.top);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={niceTicks(0, limit, 4)} yTicks={[0, 0.2, 0.4, 0.6]} formatY={(v) => percent(v, 0)} xLabel="odd primes tested up to" yLabel="share irregular" />
                  <line x1={b.left} x2={b.right} y1={y(IRREGULAR_SHARE)} y2={y(IRREGULAR_SHARE)} stroke={INK.data} strokeWidth={1.5} strokeDasharray="5 4" />
                  <path d={pathThrough(curve.map(([p, v]) => [x(p), y(Math.min(0.6, v))]))} fill="none" stroke={INK.fails} strokeWidth={2} />
                </>
              );
            }}
          </PixelSvg>
          <PixelSvg height={150} label="Share of primes with 0, 1, 2 and 3 irregular pairs, against the prediction.">
            {(w, h) => {
              const y = linear(0, 0.7, h - 22, 8);
              const step = w / 4;
              return tally.map((v, r) => (
                <g key={r}>
                  <rect x={step * r + step * 0.18} width={step * 0.3} y={y(v)} height={y(0) - y(v)} fill={r === 0 ? INK.z : INK.fails} />
                  <rect x={step * r + step * 0.52} width={step * 0.3} y={y(expectedIndexShare(r))} height={y(0) - y(expectedIndexShare(r))} fill={INK.data} opacity={0.75} />
                  <text x={step * (r + 0.5)} y={h - 6} textAnchor="middle" fontSize={11} fill={INK.text}>{r === 0 ? 'regular' : `${r} pair${r > 1 ? 's' : ''}`}</text>
                </g>
              ));
            }}
          </PixelSvg>
          <Key items={[[INK.fails, 'irregular, counted'], [INK.z, 'regular, counted'], [INK.data, 'predicted']]} />
        </Board>
      </div>
      <DemoControls>
        <LabeledSlider label="Test every odd prime up to" value={limit} min={500} max={4000} step={500} displayValue={num(limit)} onValueChange={setLimit} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={done} label={`of ${run.primes.length} primes tested`} />
          <DemoStat value={percent(share)} label="irregular so far" tone="rose" />
          <DemoStat value={percent(IRREGULAR_SHARE)} label="predicted, 1 − 1/√e" tone="amber" />
        </div>
        <DemoCallout tone="amber">
          {complete
            ? `Up to ${num(limit)}, ${irregular} of ${done} odd primes are irregular, ${percent(share)}. The prediction treats each of the (p − 3)/2 numerators as divisible by p with chance 1/p. About ${percent(1 - IRREGULAR_SHARE, 0)} of primes should then be regular for ever, yet nobody has proved that there are infinitely many.`
            : `Testing prime ${num(run.primes[Math.min(done, run.primes.length - 1)])}…`}
        </DemoCallout>
        <DemoNote>For comparison, William Hart, David Harvey and Wilson Ong tested every prime below 2³¹ and found 60.6590% regular (published 2017). The tests run in short bursts and pause when the demo is off screen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
