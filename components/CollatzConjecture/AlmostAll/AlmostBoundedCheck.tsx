'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { shortNumber } from '@/lib/collatz/input';
import { SLOW_BOUNDS, firstPassage, logUniformBig, predictedPassage, slowBoundValue, type SlowBound } from '@/lib/collatz/syracuse';
import { mulberry32, type Rng } from '@/lib/rl/random';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * "Almost bounded", checked on real orbits. Starts N are drawn log-uniformly with the chosen number
 * of digits (Tao's logarithmic density), and each orbit is followed until it first falls below the
 * chosen slow bound f(N). The chart shows the share of the sample that has fallen below f(N) by each
 * step, against the random-walk prediction for that first passage. Work is chunked, one orbit at a
 * time, and pauses off screen.
 */

interface Sample {
  steps: number | null;
  predicted: number;
  f: bigint;
  landed: bigint;
}

interface CheckState {
  rng: Rng;
  bound: SlowBound;
  digits: number;
  total: number;
  samples: Sample[];
}

const MAX_STEPS = 200_000;

const advance = (s: CheckState): CheckState => {
  const n = logUniformBig(s.rng, s.digits - 1, s.digits);
  const f = slowBoundValue(s.bound, n);
  const p = firstPassage(n, f, MAX_STEPS);
  return { ...s, samples: [...s.samples, { steps: p.steps, predicted: predictedPassage(n, f), f, landed: p.value }] };
};
const running = (s: CheckState) => s.samples.length < s.total;

export function AlmostBoundedCheck({ sampleCount = 200 }: { sampleCount?: number }) {
  const [bound, setBound] = useState<SlowBound>('log-log');
  const [digits, setDigits] = useState(100);
  const [seed, setSeed] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo<CheckState>(
    () => ({ rng: mulberry32(seed * 7919 + digits), bound, digits, total: sampleCount, samples: [] }),
    [bound, digits, seed, sampleCount],
  );
  const state = usePausableRun(box, start, advance, running);
  const spec = SLOW_BOUNDS.find((b) => b.id === bound)!;

  const summary = useMemo(() => {
    const done = state.samples.filter((s) => s.steps !== null);
    const steps = done.map((s) => s.steps!).sort((a, b) => a - b);
    const predicted = state.samples.length ? state.samples.reduce((a, s) => a + s.predicted, 0) / state.samples.length : 0;
    const median = steps.length ? steps[Math.floor(steps.length / 2)] : 0;
    const fs = state.samples.map((s) => s.f);
    const fMin = fs.length ? fs.reduce((a, b) => (b < a ? b : a)) : BigInt(0);
    const fMax = fs.length ? fs.reduce((a, b) => (b > a ? b : a)) : BigInt(0);
    return { steps, predicted, median, landed: done.length, escaped: state.samples.length - done.length, fMin, fMax };
  }, [state.samples]);

  const count = state.samples.length;
  const finished = count >= state.total;
  const fText = summary.fMin === summary.fMax ? shortNumber(summary.fMin, 14) : `${shortNumber(summary.fMin, 10)} to ${shortNumber(summary.fMax, 10)}`;
  const small = bound === 'log-log' || bound === 'sqrt-log' || bound === 'log';
  const callout =
    count === 0
      ? 'Drawing starts…'
      : `${summary.landed} of ${count} sampled ${digits}-digit starts have fallen below ${spec.formula.replace(/^f\(N\) = /, '')}${small ? ` (here f(N) is ${fText})` : ''}${summary.escaped ? `; ${summary.escaped} had not within ${MAX_STEPS.toLocaleString('en-US')} steps` : ''}. The median first passage took ${summary.median} steps, ${
          summary.predicted >= 1
            ? `against ${Math.round(summary.predicted)} predicted by the random walk (pink).`
            : 'while the random walk, which only tracks the average drift, predicts almost none: the orbit has to fall below its own start, so the first few coin flips decide it.'
        } ${
          small
            ? `Below so small a bound every orbit is under 2⁷¹, where the conjecture is checked, so each of these starts reaches 1. Tao's theorem says the same holds for almost all N in logarithmic density, for any f tending to infinity; a sample can illustrate that, never prove it, and his theorem says nothing about any single N.`
            : `${bound === 'terras' ? 'Terras (1976) and Everett (1977) proved that almost every N falls below itself' : 'Korec (1994) proved that almost every N falls below N^0.7925'}; the passage is quick because the orbit only has to lose a fraction of its digits.`
        }`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(200, w * 0.42))} label={`Share of ${count} sampled starts whose orbits have fallen below f(N), by step, with the random-walk prediction.`}>
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 14, bottom: h - 36 };
            const maxX = Math.max(10, summary.steps[summary.steps.length - 1] ?? 0, summary.predicted * 1.3) * 1.05;
            const x = linear(0, maxX, b.left, b.right);
            const y = linear(0, 1, b.bottom, b.top);
            const pts: [number, number][] = [[x(0), y(0)]];
            summary.steps.forEach((s, i) => {
              pts.push([x(s), y(i / Math.max(1, count))]);
              pts.push([x(s), y((i + 1) / Math.max(1, count))]);
            });
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={niceTicks(0, maxX, w < 420 ? 4 : 6)} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel="Collatz steps" yLabel="share below f(N)" />
                {summary.predicted > 0 && (
                  <>
                    <line x1={x(summary.predicted)} x2={x(summary.predicted)} y1={b.top} y2={b.bottom} stroke={INK.model} strokeDasharray="5 4" />
                    <text x={x(summary.predicted) > b.right - 90 ? x(summary.predicted) - 4 : x(summary.predicted) + 4} y={b.top + 12} fontSize={FONT.tick} fill={INK.model} textAnchor={x(summary.predicted) > b.right - 90 ? 'end' : 'start'}>
                      model
                    </text>
                  </>
                )}
                <path d={pathThrough(pts)} stroke={INK.holds} strokeWidth={2} fill="none" />
              </>
            );
          }}
        </PixelSvg>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${(100 * count) / Math.max(1, state.total)}%`, background: INK.holds }} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Slow bound f(N)" options={SLOW_BOUNDS.map((b) => ({ value: b.id, label: b.label }))} value={bound} onValueChange={setBound} />
        <LabeledSlider label="Digits of each start N" value={digits} min={3} max={300} onValueChange={(v) => setDigits(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${summary.landed} / ${count}`} label="Fell below f(N)" tone="emerald" />
          <DemoStat value={summary.median} label="Median steps" />
          <DemoStat value={Math.round(summary.predicted)} label="Random-walk prediction" tone="fuchsia" />
          <DemoStat value={small ? fText : spec.label} label="f(N)" />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={!finished}>
          Draw new starts
        </ActionButton>
        <DemoCallout tone={summary.escaped ? 'rose' : finished ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          Starts are drawn with log₁₀ N uniform over the chosen number of digits, the logarithmic weighting of Tao’s theorem. The green curve climbs as orbits fall below f(N);
          the prediction is (ln N − ln f(N)) × 3/ln(4/3) ≈ 10.43 steps per unit of ln N. Each orbit is exact, in BigInt, and capped at {MAX_STEPS.toLocaleString('en-US')} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
