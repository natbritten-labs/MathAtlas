'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { WALK, ksNormal, normalisedStoppingTime, shortcutStoppingTime } from '@/lib/collatz/benford';
import { meanVariance, randomWithDigits } from '@/lib/collatz/syracuse';
import { mulberry32, type Rng } from '@/lib/rl/random';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * Total stopping times against the random-walk model. Random starts with the chosen number of
 * digits are run to 1 under the shortcut map T, and (σ∞(n) − 6.952 ln n)/√ln n is histogrammed
 * against the normal curve with standard deviation 10.07 that the model's first-passage time
 * predicts. Sampling is chunked and pauses off screen.
 */

interface BellState {
  rng: Rng;
  digits: number;
  total: number;
  z: number[];
}

const advance = (s: BellState): BellState => {
  const n = randomWithDigits(s.rng, s.digits);
  const steps = shortcutStoppingTime(n) ?? 0;
  return { ...s, z: [...s.z, normalisedStoppingTime(n, steps)] };
};
const running = (s: BellState) => s.z.length < s.total;

const RANGE = 40;
const BINS = 32;

export function StoppingTimeBell({ sampleCount = 600 }: { sampleCount?: number }) {
  const [digits, setDigits] = useState(60);
  const [seed, setSeed] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo<BellState>(() => ({ rng: mulberry32(seed * 104_729 + digits), digits, total: sampleCount, z: [] }), [digits, seed, sampleCount]);
  const state = usePausableRun(box, start, advance, running);

  const stats = useMemo(() => {
    const { mean, variance } = meanVariance(state.z);
    const hist = new Array(BINS).fill(0);
    for (const z of state.z) {
      const i = Math.floor(((z + RANGE) / (2 * RANGE)) * BINS);
      if (i >= 0 && i < BINS) hist[i]++;
    }
    return { mean, sd: Math.sqrt(variance), hist, ks: ksNormal(state.z, 0, WALK.sdPerRootLog) };
  }, [state.z]);

  const n = state.z.length;
  const finished = n >= state.total;
  const callout =
    n < 20
      ? 'Sampling…'
      : digits < 8
        ? `With ${digits}-digit starts, ln n is small and the model is crude: mean ${stats.mean.toFixed(1)}, spread ${stats.sd.toFixed(1)}. The walk needs many steps before its average behaviour shows; move to 30 digits or more.`
        : `${n} random ${digits}-digit starts: the normalised stopping times have mean ${stats.mean.toFixed(1)} and spread ${stats.sd.toFixed(1)}, against 0 and ${WALK.sdPerRootLog.toFixed(2)} for the random walk (pink). The Kolmogorov–Smirnov distance is ${stats.ks.toFixed(3)}${
            stats.ks < 1.36 / Math.sqrt(n) ? ', within what sampling alone would produce at the 5% level' : ''
          }. The orbits are deterministic, yet their stopping times spread out exactly like a fair coin-flip walk's.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(200, w * 0.42))} label={`Histogram of normalised stopping times of ${n} random ${digits}-digit starts (blue), with the normal curve of the random-walk model (pink).`}>
          {(w, h) => {
            const b = { left: 44, right: w - 10, top: 14, bottom: h - 36 };
            const x = linear(-RANGE, RANGE, b.left, b.right);
            const width = (2 * RANGE) / BINS;
            const density = stats.hist.map((c) => c / Math.max(1, n) / width);
            const sd = WALK.sdPerRootLog;
            const peak = 1 / (sd * Math.sqrt(2 * Math.PI));
            const top = Math.max(peak, ...density) * 1.15;
            const y = linear(0, top, b.bottom, b.top);
            const bw = (b.right - b.left) / BINS;
            const curve: [number, number][] = [];
            for (let i = 0; i <= 120; i++) {
              const z = -RANGE + (i / 120) * 2 * RANGE;
              curve.push([x(z), y(peak * Math.exp(-((z / sd) ** 2) / 2))]);
            }
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={niceTicks(-RANGE, RANGE, w < 420 ? 4 : 8)} yTicks={[]} xLabel="(σ∞(n) − 6.952 ln n) / √(ln n)" />
                {density.map((d, i) => (
                  <rect key={i} x={b.left + i * bw + 0.5} y={y(d)} width={Math.max(0.5, bw - 1)} height={Math.max(0, b.bottom - y(d))} fill={INK.orbit} fillOpacity={0.85} />
                ))}
                <path d={pathThrough(curve)} stroke={INK.model} strokeWidth={2} fill="none" />
                <text x={b.right} y={b.top + 4} textAnchor="end" fontSize={FONT.tick} fill={INK.model}>
                  model: normal, sd {sd.toFixed(2)}
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${(100 * n) / Math.max(1, state.total)}%`, background: INK.orbit }} />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Digits of each start" value={digits} min={3} max={200} onValueChange={(v) => setDigits(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label="Starts run to 1" />
          <DemoStat value={n ? stats.mean.toFixed(2) : '—'} label="Mean (model 0)" />
          <DemoStat value={n ? stats.sd.toFixed(2) : '—'} label={`Spread (model ${WALK.sdPerRootLog.toFixed(2)})`} />
          <DemoStat value={n ? stats.ks.toFixed(3) : '—'} label="Distance from the model" tone="fuchsia" />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={!finished}>
          New sample
        </ActionButton>
        <DemoCallout tone={n >= 20 && digits >= 8 ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          σ∞(n) counts shortcut steps n ↦ n/2 or (3n + 1)/2 down to 1, computed exactly. The model treats each step as multiplying by 1/2 or 3/2 with equal chance: ln n
          falls by ½ ln(4/3) per step on average with variance (ln 3)²/4, so the first passage to 1 takes about 2 ln n / ln(4/3) ≈ 6.952 ln n steps with a spread of{' '}
          {WALK.sdPerRootLog.toFixed(2)}√(ln n).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
