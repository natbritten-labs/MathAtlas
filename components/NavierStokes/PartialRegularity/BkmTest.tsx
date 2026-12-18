'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Flow2D } from '@/lib/navier-stokes/flow2d';
import { clmExact } from '@/lib/navier-stokes/models1d';
import { bkmIntegral, trapezoid } from '@/lib/navier-stokes/regularity';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { startFlow } from '../TheProblem/StirTheFluid';

/**
 * The Beale–Kato–Majda criterion as a test to run on a history of max|ω|: on made-up growth rates,
 * on a computed 2D flow and on the Constantin–Lax–Majda model, which does blow up.
 */

type Source = 'rate' | 'flow' | 'clm';
type Sample = { t: number; value: number };

function flowHistory(n: number): Sample[] {
  const f = new Flow2D({ n, nu: 0.002, dtMax: 0.05 });
  const s = startFlow('eddies', n);
  if (s.kind === 'vorticity') f.setVorticity(s.w);
  const out = [{ t: 0, value: f.maxVorticity() }];
  for (let i = 1; i <= 50; i++) {
    f.advance(0.1, 60);
    out.push({ t: f.t, value: f.maxVorticity() });
  }
  return out;
}

/** CLM from ω₀ = sin x, which blows up at t = 2: samples crowd towards the blow-up time. */
function clmHistory(): Sample[] {
  const n = 8192;
  const w0 = Float64Array.from({ length: n }, (_, j) => Math.sin((2 * Math.PI * j) / n));
  return Array.from({ length: 70 }, (_, i) => {
    const t = 2 - 2 * 10 ** (-i / 25);
    let m = 0;
    for (const v of clmExact(w0, t)) m = Math.max(m, Math.abs(v));
    return { t, value: m };
  });
}

export function BkmTest({ grid = 32 }: { grid?: number }) {
  const [source, setSource] = useState<Source>('rate');
  const [beta20, setBeta20] = useState(16);
  const [stop, setStop] = useState(60);
  const beta = beta20 / 20;
  const T = source === 'rate' ? 1 : source === 'clm' ? 2 : 5;
  const samples = useMemo<Sample[]>(() => {
    if (source === 'flow') return flowHistory(grid);
    if (source === 'clm') return clmHistory();
    return Array.from({ length: 101 }, (_, i) => {
      const t = 1 - 10 ** (-i / 25);
      return { t, value: (1 - t) ** -beta };
    });
  }, [source, beta, grid]);
  const upto = Math.max(1, Math.round((stop / 100) * (samples.length - 1)));
  const shown = samples.slice(0, upto + 1);
  const now = shown[shown.length - 1];
  const integral = source === 'rate' ? bkmIntegral(beta, 1, now.t) : trapezoid(shown);
  const running = shown.map((s, i) => [s.t, source === 'rate' ? bkmIntegral(beta, 1, s.t) : trapezoid(shown.slice(0, i + 1))] as [number, number]);
  const limit = source === 'rate' ? bkmIntegral(beta, 1, 1) : source === 'clm' ? Infinity : NaN;
  const top = source === 'rate' ? Math.max(4, Math.min(30, integral * 1.4)) : Math.max(1, integral * 1.4);

  let callout: string;
  if (source === 'flow')
    callout = `For this two-dimensional flow the largest vorticity never rises, so its integral up to t = ${now.t.toFixed(1)} is ${fmt(integral)}, no more than the starting value times the time. It is finite at every time, and the criterion confirms what the two-dimensional theorem says.`;
  else if (source === 'clm')
    callout = `This one-dimensional model does blow up, at t = 2. By t = ${now.t.toPrecision(5)} the largest vorticity is ${fmt(now.value)} and the integral is ${fmt(integral)}. The vorticity grows like 1/(2 − t), the slowest power that makes the integral infinite, so it climbs without limit but slowly.`;
  else if (beta < 1)
    callout = `If the vorticity grew like (T − t)^−${fmt(beta)}, it would become infinite at T, yet its integral would stop at ${fmt(limit)}. The theorem says that cannot be a real breakdown: the flow stays smooth, so the vorticity cannot have become infinite. Growth this slow never happens.`;
  else
    callout = `Growth like (T − t)^−${fmt(beta)} makes the integral infinite, so the criterion allows it: it has reached ${fmt(integral)} and has no limit. The criterion cannot say such a flow exists, only what it would have to look like.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart label="Largest vorticity against time." series={[{ points: shown.map((s) => [s.t, s.value]), color: INK.positive, label: 'largest vorticity' }]} xDomain={[0, T]} yDomain={[0, source === 'flow' ? samples[0].value * 1.2 : 30]} height={230} xLabel="time" />
        <LineChart
          label="Running integral of the largest vorticity."
          series={[
            { points: running, color: INK.flow, label: 'integral so far' },
            ...(Number.isFinite(limit)
              ? [
                  {
                    points: [
                      [0, limit],
                      [T, limit],
                    ] as [number, number][],
                    color: INK.exact,
                    dashed: true,
                    label: 'its limit',
                  },
                ]
              : []),
          ]}
          xDomain={[0, T]}
          yDomain={[0, Number.isFinite(limit) ? Math.max(top, Math.min(25, limit * 1.15)) : top]}
          height={230}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Where the vorticity comes from"
          options={[
            { value: 'rate', label: 'A growth rate you choose' },
            { value: 'flow', label: 'A computed 2D flow' },
            { value: 'clm', label: 'A model that blows up' },
          ]}
          value={source}
          onValueChange={setSource}
        />
        {source === 'rate' && <LabeledSlider label="Growth rate β, in (T − t)^−β" value={beta20} min={2} max={40} displayValue={beta.toFixed(2)} onValueChange={(v) => setBeta20(Math.round(v))} />}
        <LabeledSlider label={source === 'flow' ? 'Time' : 'How close to the blow-up time'} value={stop} min={2} max={100} displayValue={`t = ${now.t.toPrecision(4)}`} onValueChange={(v) => setStop(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(now.value)} label="Largest vorticity now" tone="orange" />
          <DemoStat value={fmt(integral)} label="∫ max|ω| dt so far" />
          <DemoStat value={source === 'flow' ? 'finite' : Number.isFinite(limit) ? fmt(limit) : '∞'} label="Integral up to the end" tone={Number.isFinite(limit) || source === 'flow' ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The integral is exact for the chosen rate and a trapezoid sum for the other two. The computed flow is a {grid} × {grid} run of the solver with ν = 0.002; the
          model is Constantin, Lax and Majda’s, from its exact solution.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
