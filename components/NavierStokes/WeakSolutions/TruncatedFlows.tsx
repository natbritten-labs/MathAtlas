'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Flow2D, resolvedWavenumber, sampleGrid } from '@/lib/navier-stokes/flow2d';
import { samplePeriodic } from '@/lib/navier-stokes/dye';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * Hopf's construction, live: the same start solved with more and more Fourier waves. Each
 * truncation is an ordinary, smooth, everlasting system; the weak solution is their limit.
 */

const NUS = [0.002, 0.005, 0.01, 0.02, 0.05];
const SIZES = [16, 32, 64];
const COLOURS = [INK.dissipation, INK.enstrophy, INK.flow];

interface Trio {
  flows: Flow2D[];
  record: { t: number; energy: number[]; gap: number[] }[];
}

/** Smooth start made of waves that even the coarsest truncation keeps. */
const startVorticity = (n: number) => sampleGrid(n, (x, y) => 1.6 * Math.cos(x + 0.4) * Math.sin(2 * y) + 1.4 * Math.sin(2 * x - y) + 1.2 * Math.cos(x + y + 1) + Math.sin(3 * y - x));

function build(sizes: number[], nu: number): Trio {
  const flows = sizes.map((n) => {
    const f = new Flow2D({ n, nu, dtMax: 0.04 });
    f.setVorticity(startVorticity(n));
    return f;
  });
  const trio: Trio = { flows, record: [] };
  trio.record.push(measure(trio));
  return trio;
}

function measure(tr: Trio) {
  const finest = tr.flows[tr.flows.length - 1];
  const F = finest.velocity();
  const size = Math.sqrt(2 * finest.energy()) || 1;
  const gap = tr.flows.slice(0, -1).map((f) => {
    const V = f.velocity();
    const n = f.n;
    let s = 0;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const X = (2 * Math.PI * x) / n;
        const Y = (2 * Math.PI * y) / n;
        s += (V.u[y * n + x] - samplePeriodic(F.u, finest.n, X, Y)) ** 2 + (V.v[y * n + x] - samplePeriodic(F.v, finest.n, X, Y)) ** 2;
      }
    return Math.sqrt(s / (n * n)) / size;
  });
  return { t: finest.t, energy: tr.flows.map((f) => f.energy()), gap };
}

export function TruncatedFlows({ sizes = SIZES, until = 10 }: { sizes?: number[]; until?: number }) {
  const [nuIndex, setNuIndex] = useState(1);
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const nu = NUS[nuIndex];
  const key = sizes.join(',');
  const trio = useMemo(() => {
    void version;
    return build(key.split(',').map(Number), nu);
  }, [key, nu, version]);
  const allowance = useRef(0);
  const advance = useCallback(() => {
    const finest = trio.flows[trio.flows.length - 1];
    if (finest.t >= until || allowance.current <= 0) return false;
    const dt = finest.step();
    for (const f of trio.flows.slice(0, -1)) f.advance(finest.t - f.t, 40);
    allowance.current -= dt;
    if (finest.t - trio.record[trio.record.length - 1].t >= until / 100) trio.record.push(measure(trio));
    return true;
  }, [trio, until]);
  const tick = useStepper(box, running, advance, 9, (dt) => {
    allowance.current = Math.min(0.15, allowance.current + 1.2 * dt);
  });
  const last = trio.record[trio.record.length - 1];
  const waves = sizes.map((n) => resolvedWavenumber(n));

  const callout =
    last.t < 0.5
      ? 'All three runs start from the same flow, which even the coarsest one can hold exactly. Let them run.'
      : `By t = ${last.t.toFixed(1)} the run with waves up to ${waves[0]} is ${fmt(100 * last.gap[0], 2)}% away from the finest, and the run up to ${waves[1]} is ${fmt(100 * last.gap[1], 2)}% away. ${last.gap[1] < 0.01 ? 'Adding waves makes the answers settle down, as they must in two dimensions.' : 'At this viscosity fine detail matters, and more waves are needed before the answers settle.'} In three dimensions they always settle in the weak sense, at least along a subsequence, but there is no accepted proof that the limit keeps its smoothness.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="grid grid-cols-3 gap-2">
          {trio.flows.map((f, i) => (
            <div key={sizes[i]} className="min-w-0">
              <p className="mb-1 text-[11px] leading-tight" style={{ color: COLOURS[i] }}>
                waves up to {waves[i]}
              </p>
              <FieldCanvas field={f.vorticity()} nx={f.n} scale={4} revision={tick} maxHeight={300} label={`Vorticity computed with waves up to ${waves[i]}.`} />
            </div>
          ))}
        </div>
        <LineChart
          label="Distance of the coarser runs from the finest, against time."
          series={[
            { points: trio.record.map((r) => [r.t, 100 * r.gap[0]]), color: COLOURS[0], label: `up to ${waves[0]}, % off` },
            { points: trio.record.map((r) => [r.t, 100 * r.gap[1]]), color: COLOURS[1], label: `up to ${waves[1]}, % off` },
          ]}
          xDomain={[0, until]}
          yDomain={[0, Math.max(10, ...trio.record.map((r) => 110 * Math.max(...r.gap)))]}
          height={200}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Viscosity ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => setVersion((k) => k + 1)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {trio.flows.map((f, i) => (
            <DemoStat key={sizes[i]} value={fmt(last.energy[i])} label={`Energy, waves up to ${waves[i]}`} tone={i === 0 ? 'rose' : i === 1 ? 'amber' : 'purple'} />
          ))}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The same solver with grids of {sizes.join(', ')} points a side, which after removing aliasing keep waves up to {waves.join(', ')}. The energy of every
          truncation obeys the exact energy identity, and that shared bound is what Leray and Hopf used to take the limit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
