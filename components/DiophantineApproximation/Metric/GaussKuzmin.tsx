'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { createSampler, gaussKuzmin, KHINCHIN, type MetricSample } from '@/lib/diophantine/metric';
import { INK, drawAxes, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Pick random numbers in (0, 1) to 80 digits, expand each into its certain partial quotients, and
 * tally them. Teal bars are the observed shares of 1, 2, …, 9 and “10 or more”; white ticks are the
 * Gauss–Kuzmin law P(a = k) = log₂(1 + 1/(k(k + 2))). Sampling runs in chunks between frames.
 */

const MAX_K = 10;
const DIGITS = 80;
const PREDICTED = Array.from({ length: MAX_K }, (_, i) => (i < MAX_K - 1 ? gaussKuzmin(i + 1) : 1 - sumGK(MAX_K - 1)));

function sumGK(n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += gaussKuzmin(k);
  return s;
}

interface Tally {
  counts: number[];
  total: number;
  logSum: number;
  numbers: number;
}

const empty = (): Tally => ({ counts: new Array(MAX_K).fill(0), total: 0, logSum: 0, numbers: 0 });

export function GaussKuzmin() {
  const [target, setTarget] = useState(1000);
  const [seed, setSeed] = useState(1);
  const sampler = useRef<() => MetricSample>(createSampler(1, DIGITS));
  const tally = useRef<Tally>(empty());
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const resample = () => {
    const next = seed + 1;
    setSeed(next);
    sampler.current = createSampler(next, DIGITS);
    tally.current = empty();
    setRunning(true);
  };

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      const t = tally.current;
      while (t.numbers < target && performance.now() - t0 < budget) {
        for (const a of sampler.current().terms) {
          t.counts[Math.min(a, MAX_K) - 1]++;
          t.total++;
          t.logSum += Math.log(a);
        }
        t.numbers++;
      }
      setTick((x) => (x + 1) % 1_000_000);
      const more = t.numbers < target;
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const t = tally.current;
  const share1 = t.total ? t.counts[0] / t.total : 0;
  const gm = t.total ? Math.exp(t.logSum / t.total) : 0;
  const maxDev = t.total ? Math.max(...t.counts.map((c, i) => Math.abs(c / t.total - PREDICTED[i]))) : 0;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, MAX_K], [0, 0.45], { left: 44, right: 10, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [], [0, 0.1, 0.2, 0.3, 0.4], { xLabel: 'partial quotient a', fmtY: (v) => `${Math.round(v * 100)}%` });
      const w = plot.width / MAX_K;
      for (let i = 0; i < MAX_K; i++) {
        const x0 = plot.left + i * w;
        if (t.total) {
          const top = plot.y(t.counts[i] / t.total);
          ctx.fillStyle = INK.convergent;
          ctx.fillRect(x0 + w * 0.18, top, w * 0.64, plot.y(0) - top);
        }
        ctx.strokeStyle = INK.target;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x0 + w * 0.08, plot.y(PREDICTED[i]));
        ctx.lineTo(x0 + w * 0.92, plot.y(PREDICTED[i]));
        ctx.stroke();
        label(ctx, i < MAX_K - 1 ? String(i + 1) : '10+', x0 + w / 2, plot.y(0) + 12, INK.dim, 'center');
      }
    },
    [t.total, t.numbers]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="Histogram of partial quotients of random numbers against the Gauss–Kuzmin law" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={t.numbers.toLocaleString('en-US')} label="random numbers expanded" />
          <DemoStat value={t.total.toLocaleString('en-US')} label="certain partial quotients" />
          <DemoStat value={`${(share1 * 100).toFixed(2)}%`} label={`share of 1s (law: ${(PREDICTED[0] * 100).toFixed(2)}%)`} tone="teal" />
          <DemoStat value={gm ? gm.toFixed(4) : '—'} label={`geometric mean (Khinchin: ${KHINCHIN.toFixed(4)})`} />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="random numbers to expand"
          min={20}
          max={4000}
          step={20}
          value={target}
          displayValue={target.toLocaleString('en-US')}
          onValueChange={(v) => {
            const next = Math.round(v);
            // Fewer numbers than already drawn: start this sample again from its first number.
            if (next < tally.current.numbers) {
              sampler.current = createSampler(seed, DIGITS);
              tally.current = empty();
            }
            setTarget(next);
            setRunning(true);
          }}
        />
        <div className="flex gap-2">
          <ActionButton primary onClick={resample}>
            Resample
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.convergent}>observed share</Key>
          <Key colour={INK.target}>Gauss–Kuzmin law</Key>
        </Legend>
        <DemoCallout tone={t.numbers >= 500 ? 'teal' : undefined}>
          {t.numbers < 100
            ? `Only ${t.numbers} numbers so far, and the bars are still rough. Slide the count up.`
            : `Across ${t.total.toLocaleString('en-US')} partial quotients, every bar is within ${(maxDev * 100).toFixed(2)} percentage points of the law. About 41.5% of all partial quotients are 1, and large ones are rare but not negligible: “10 or more” takes ${(PREDICTED[MAX_K - 1] * 100).toFixed(1)}%. The geometric mean, ${gm.toFixed(3)}, is heading for Khinchin’s constant.`}
        </DemoCallout>
        <DemoNote>
          Each number is a uniformly random 80-digit decimal, expanded only as far as its digits determine (about 77 terms). Seeded generator, sample{' '}
          {seed}. The geometric mean converges slowly, because rare huge partial quotients pull it about.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
