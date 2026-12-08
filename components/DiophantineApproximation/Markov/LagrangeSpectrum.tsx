'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { FREIMAN, markovLagrange, periodicLagrange } from '@/lib/diophantine/markov';
import { MARKOV_NUMBERS } from '@/lib/diophantine/oeis-data';
import { seededRandom } from '@/lib/diophantine/metric';
import { INK, disc, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The Lagrange spectrum: the Markov values √(9m² − 4)/m below 3, against the Lagrange values of
 * random periodic continued fractions with partial quotients at most B. Every sampled value below 3
 * is checked against the Markov values, which is Markov’s theorem.
 */

const MARKOV_VALUES = MARKOV_NUMBERS.map((m) => markovLagrange(m));
const X_MIN = 2;
const X_MAX = 6;
const BATCH = 200;
const MAX_SAMPLES = 4000;

interface Sample {
  word: number[];
  value: number;
  jitter: number;
}

function sampleBatch(seed: number, bound: number, maxPeriod: number): Sample[] {
  const rand = seededRandom(seed);
  const out: Sample[] = [];
  for (let i = 0; i < BATCH; i++) {
    const len = 1 + Math.floor(rand() * maxPeriod);
    const word = Array.from({ length: len }, () => 1 + Math.floor(rand() * bound));
    out.push({ word, value: periodicLagrange(word), jitter: rand() });
  }
  return out;
}

function isMarkovValue(v: number): boolean {
  return MARKOV_VALUES.some((m) => Math.abs(m - v) < 1e-9);
}

export function LagrangeSpectrum() {
  const [bound, setBound] = useState(2);
  const [period, setPeriod] = useState(8);
  const [samples, setSamples] = useState<Sample[]>(() => sampleBatch(1, 2, 8));
  const [seed, setSeed] = useState(2);

  const stats = useMemo(() => {
    const below = samples.filter((s) => s.value < 3 - 1e-9);
    const markov = below.filter((s) => isMarkovValue(s.value));
    const hall = samples.filter((s) => s.value >= FREIMAN).length;
    const min = samples.length ? Math.min(...samples.map((s) => s.value)) : Number.NaN;
    const max = samples.length ? Math.max(...samples.map((s) => s.value)) : Number.NaN;
    return { below: below.length, markov: markov.length, hall, min, max };
  }, [samples]);

  const more = () => {
    setSamples((s) => [...s, ...sampleBatch(seed, bound, period)].slice(-MAX_SAMPLES));
    setSeed((v) => v + 1);
  };
  const change = (b: number, p: number) => {
    setBound(b);
    setPeriod(p);
    setSamples(sampleBatch(seed, b, p));
    setSeed((v) => v + 1);
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [X_MIN, X_MAX], [0, 1], { left: 12, right: 12, top: 28, bottom: 36 });
      drawAxes(ctx, plot, [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6], [], { xLabel: 'Lagrange value L(α)', fmtX: (v) => String(v) });
      // Hall's ray, from Freiman's constant on
      ctx.fillStyle = 'rgba(251, 146, 60, 0.15)';
      ctx.fillRect(plot.x(FREIMAN), plot.top, plot.x(X_MAX) - plot.x(FREIMAN), plot.height);
      label(ctx, 'Hall’s ray', plot.x(FREIMAN) + 4, plot.top + 10, INK.data, 'left');
      // Markov values
      const yM = plot.y(0.82);
      ctx.strokeStyle = INK.convergent;
      ctx.lineWidth = 1;
      for (const v of MARKOV_VALUES) {
        ctx.beginPath();
        ctx.moveTo(plot.x(v), yM - 9);
        ctx.lineTo(plot.x(v), yM + 9);
        ctx.stroke();
      }
      label(ctx, '√5', plot.x(Math.sqrt(5)), yM - 18, INK.convergent, 'center');
      label(ctx, '√8', plot.x(Math.sqrt(8)) - 6, yM + 20, INK.convergent, 'center');
      label(ctx, '3', plot.x(3) + 4, yM - 18, INK.convergent, 'center');
      // samples
      for (const s of samples) {
        if (!Number.isFinite(s.value) || s.value > X_MAX) continue;
        disc(ctx, plot.x(s.value), plot.y(0.08 + 0.55 * s.jitter), 2, s.value < 3 - 1e-9 ? INK.convergent : INK.semi);
      }
    },
    [samples]
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="The Lagrange spectrum with sampled values" />
      <div className="grid grid-cols-2 gap-3 px-4 pb-2 sm:grid-cols-4">
        <DemoStat value={samples.length.toLocaleString('en-US')} label="periodic continued fractions sampled" />
        <DemoStat value={`${stats.markov} of ${stats.below}`} label="values below 3 that are Markov values" tone="emerald" />
        <DemoStat value={Number.isFinite(stats.min) ? stats.min.toFixed(6) : '—'} label="smallest value sampled" />
        <DemoStat value={stats.hall.toLocaleString('en-US')} label={`values in Hall’s ray (≥ ${FREIMAN.toFixed(4)})`} />
      </div>
      <DemoControls>
        <LabeledSlider label="largest partial quotient B" min={1} max={4} value={bound} onValueChange={(b) => change(b, period)} />
        <LabeledSlider label="longest period" min={1} max={12} value={period} onValueChange={(p) => change(bound, p)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={more} disabled={samples.length >= MAX_SAMPLES}>
            Sample {BATCH} more
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.convergent}>Markov values √(9m² − 4)/m, and sampled values below 3</Key>
          <Key colour={INK.semi}>sampled values from 3 up</Key>
          <Key colour={INK.data}>Hall’s ray, where the spectrum is a whole interval</Key>
        </Legend>
        <SpectrumCallout bound={bound} {...stats} />
        <DemoNote>
          Each dot is a periodic continued fraction with partial quotients from 1 to B; its Lagrange value, the best constant L with infinitely many
          |α − p/q| &lt; 1/(L·q²), is the largest [aₖ; aₖ₊₁, …] + [0; aₖ₋₁, aₖ₋₂, …] around the period. Markov numbers from OEIS A002559 (OEIS
          Foundation, CC BY-SA 4.0); Freiman’s constant from Freiman (1975).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SpectrumCallout({ bound, below, markov, hall, min, max }: { bound: number; below: number; markov: number; hall: number; min: number; max: number }) {
  if (bound === 1) {
    return (
      <DemoCallout>
        With only 1s allowed, every period gives φ’s continued fraction, and every dot lands on √5 = {Math.sqrt(5).toFixed(6)}: the very bottom of
        the spectrum.
      </DemoCallout>
    );
  }
  if (bound === 2) {
    return (
      <DemoCallout tone="emerald">
        With 1s and 2s, {below} values fall below 3, and {markov === below ? 'every one of them' : `${markov} of them`} is a Markov value √(9m² − 4)/m.
        That is Markov’s theorem (1879–80): below 3 the spectrum is exactly these values, a discrete set climbing to 3. Everything above 3 here comes
        from periods that are not Cohn words.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      With partial quotients up to {bound}, the values reach {max.toFixed(3)}{hall > 0 ? `, and ${hall} land in Hall’s ray` : ''}. Every value is
      finite because the partial quotients are bounded: these are badly approximable numbers. The smallest is still {min.toFixed(4)}, and below 3 only
      Markov values ever appear ({markov} of {below}).
    </DemoCallout>
  );
}
