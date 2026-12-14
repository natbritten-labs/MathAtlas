'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { C_STEPS_PER_LOG, T_STEPS_PER_LOG, sampleMagnitude, type MagnitudeSample } from '@/lib/collatz/heuristic';
import { Axes, PixelSvg, linear, niceTicks } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * The heuristic's prediction against data: random starts with 1 to 300 digits, run to 1 exactly in
 * BigInt (in chunks between frames), with the mean steps at each size plotted against ln n beside
 * the predicted lines 6.95 ln n (steps of T) and 10.43 ln n (steps of the Collatz map itself).
 */

type Count = 'T' | 'C';
const TOPS = [50, 150, 300] as const;
const LEVELS = 24;

interface Run {
  levels: number[];
  per: number;
  seed: number;
  done: MagnitudeSample[];
}

const advance = (r: Run): Run => {
  const d = r.levels[r.done.length];
  return { ...r, done: [...r.done, sampleMagnitude(d, r.per, r.seed * 1009 + d)] };
};
const running = (r: Run) => r.done.length < r.levels.length;

function levelsUpTo(top: number): number[] {
  const out = new Set<number>();
  for (let i = 0; i < LEVELS; i++) out.add(Math.max(1, Math.round(1 + (i * (top - 1)) / (LEVELS - 1))));
  return [...out];
}

export function PredictedStoppingTimes({ tops = TOPS, per = 12 }: { tops?: readonly number[]; per?: number }) {
  const [top, setTop] = useState<number>(tops[1] ?? tops[0]);
  const [count, setCount] = useState<Count>('T');
  const [seed, setSeed] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo<Run>(() => ({ levels: levelsUpTo(top), per, seed, done: [] }), [top, per, seed]);
  const run = usePausableRun(box, start, advance, running, 30);
  const slope = count === 'T' ? T_STEPS_PER_LOG : C_STEPS_PER_LOG;

  const points = run.done.map((s) => ({ x: s.log, y: count === 'T' ? s.meanT : s.meanC, lo: count === 'T' ? s.minT : null, hi: count === 'T' ? s.maxT : null }));
  // Least-squares slope through the origin, over starts of at least 10 digits where the drift dominates.
  const big = points.filter((p) => p.x > 10 * Math.LN10);
  const fitted = big.length ? big.reduce((a, p) => a + p.x * p.y, 0) / big.reduce((a, p) => a + p.x * p.x, 0) : null;
  const xMax = top * Math.LN10;
  const yMax = Math.max(slope * xMax, ...points.map((p) => p.hi ?? p.y)) * 1.05;

  const callout = !points.length
    ? 'Sampling…'
    : `${running(run) ? `So far ${run.done.length} of ${run.levels.length} sizes` : `All ${run.levels.length} sizes`}, ${per} random starts each. ${
        fitted !== null
          ? `The best line through the measured means has slope ${fitted.toFixed(2)}; the coin-flip heuristic predicts ${slope.toFixed(2)}, a difference of ${(100 * Math.abs(fitted / slope - 1)).toFixed(1)}%.`
          : 'The slope is fitted once starts of ten or more digits are in.'
      } ${count === 'T' ? 'Each step of T is one halving, or one 3n + 1 together with the halving that must follow it.' : 'Counting the Collatz map’s own steps multiplies by 3/2: a step of T is two of them when odd, one when even, and half are odd.'}`;

  return (
    <DemoFrame>
      <div ref={box} className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(280, Math.max(210, w * 0.5))} label={`Mean steps to reach 1 against ln n, with the prediction ${slope.toFixed(2)} ln n.`}>
          {(w, h) => {
            const b = { left: 50, right: w - 10, top: 12, bottom: h - 34 };
            const x = linear(0, xMax, b.left, b.right);
            const y = linear(0, yMax, b.bottom, b.top);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={niceTicks(0, xMax, w < 420 ? 4 : 6)} yTicks={niceTicks(0, yMax, 4)} xLabel="ln n" yLabel={count === 'T' ? 'steps of T' : 'Collatz steps'} />
                <line x1={x(0)} y1={y(0)} x2={x(xMax)} y2={y(slope * xMax)} stroke={INK.model} strokeWidth={2} strokeDasharray="6 4" />
                {points.map((p, i) => (
                  <g key={i}>
                    {p.lo !== null && p.hi !== null && <line x1={x(p.x)} x2={x(p.x)} y1={y(p.lo)} y2={y(p.hi)} stroke={INK.orbit} strokeOpacity={0.45} strokeWidth={2} />}
                    <circle cx={x(p.x)} cy={y(p.y)} r={3.5} fill={INK.orbit} />
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Count"
          options={[
            { value: 'T', label: 'Steps of T (6.95 ln n)' },
            { value: 'C', label: 'Collatz steps (10.43 ln n)' },
          ]}
          value={count}
          onValueChange={setCount}
        />
        <OptionGroup aria-label="Largest start" options={tops.map((t) => ({ value: t, label: `up to ${t} digits` }))} value={top} onValueChange={setTop} />
        <ActionButton onClick={() => setSeed((k) => k + 1)}>New random starts</ActionButton>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={fitted !== null ? fitted.toFixed(2) : '—'} label="Measured steps per unit of ln n" />
          <DemoStat value={slope.toFixed(2)} label="Predicted" tone="fuchsia" />
          <DemoStat value={`${run.done.length} / ${run.levels.length}`} label="Sizes sampled" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Blue dots: the mean over random starts of each size, run exactly in BigInt; bars show the fewest and most steps among them (for steps of T). Dashed pink: the
          prediction. Sampling runs in chunks and pauses while the demo is off screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
