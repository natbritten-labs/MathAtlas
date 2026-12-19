'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Burgers1D } from '@/lib/navier-stokes/burgers';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * Burgers' equation with weakened friction, ν|k|^{2α}: strong enough for α ≥ ½ that no wave ever
 * breaks, too weak below. The run stops, and says so, when the wave outruns the grid.
 */

const NUS = [0.05, 0.1, 0.2, 0.3, 0.4];
const OUTRUN = 1e-8;

interface Run {
  b: Burgers1D;
  slopes: [number, number][];
  done: 'running' | 'finished' | 'outrun';
}

export function FractalBurgers({ n = 1024, until = 3 }: { n?: number; until?: number }) {
  const [a20, setA20] = useState(8);
  const [nuIndex, setNuIndex] = useState(2);
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const alpha = a20 / 20;
  const nu = NUS[nuIndex];
  const run = useMemo<Run>(() => {
    void version;
    const b = new Burgers1D({ n, nu, alpha, dtMax: 0.01 });
    b.set(Math.sin);
    return { b, slopes: [[0, 1]], done: 'running' };
  }, [n, nu, alpha, version]);
  const allowance = useRef(0);
  const advance = useCallback(() => {
    if (run.done !== 'running' || allowance.current <= 0) return false;
    const dt = run.b.step();
    allowance.current -= dt;
    if (run.b.t - run.slopes[run.slopes.length - 1][0] > until / 200) {
      run.slopes.push([run.b.t, run.b.maxSlope()]);
      if (run.b.tailShare() > OUTRUN) run.done = 'outrun';
      else if (run.b.t >= until) run.done = 'finished';
    }
    return true;
  }, [run, until]);
  useStepper(box, running, advance, 9, (dt) => {
    allowance.current = Math.min(0.05, allowance.current + 0.6 * dt);
  });
  const u = run.b.values();
  const slope = run.slopes[run.slopes.length - 1][1];
  const peak = run.slopes.reduce((m, p) => Math.max(m, p[1]), 0);
  const side = alpha < 0.5 ? 'super' : alpha === 0.5 ? 'critical' : 'sub';

  let callout: string;
  if (run.done === 'running') callout = `Friction acts on a wave of wavenumber k at the rate ${nu} × k^${fmt(2 * alpha)}. Ordinary viscosity would be k². The steepest slope is ${fmt(slope)} and ${slope < peak ? 'falling' : 'rising'}.`;
  else if (run.done === 'finished')
    callout = `The wave never broke: its steepest slope peaked at ${fmt(peak)}. ${side === 'super' ? 'With α below ½ some waves do break, but this one was too weak compared with the friction. Lower ν or α.' : 'With α at least ½ this is guaranteed for every smooth start.'}`;
  else if (side === 'super')
    callout = `The slope passed ${fmt(slope)} at t = ${run.b.t.toFixed(2)} and the wave became sharper than ${n} points can show, so the run stopped. For α below ½ there is a theorem that waves like this really do reach an infinite slope in finite time.`;
  else
    callout = `The wave became sharper than ${n} points can show, so the run stopped at slope ${fmt(slope)}. It looks just like a blow-up, but it is not: for α at least ½ a theorem says the slope stays finite. A computer that runs out of resolution cannot tell the difference, and that is why claimed singularities need proofs.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="The wave now."
          series={[{ points: Array.from({ length: n + 1 }, (_, j) => [(j * 2 * Math.PI) / n, u[j % n]] as [number, number]), color: INK.flow, width: 2.5, label: 'wave' }]}
          xDomain={[0, 2 * Math.PI]}
          yDomain={[-1.1, 1.1]}
          height={250}
          xLabel="position x"
        />
        <LineChart
          label="Steepest slope against time on a logarithmic scale."
          series={[
            { points: Array.from({ length: 60 }, (_, i) => (i / 60) * 0.998).map((s) => [s, 1 / (1 - s)] as [number, number]), color: INK.dim, dashed: true, label: 'no friction' },
            { points: run.slopes, color: side === 'super' ? INK.dissipation : side === 'critical' ? INK.enstrophy : INK.energy, label: 'steepest slope' },
          ]}
          logY
          xDomain={[0, until]}
          yDomain={[0.3, 200]}
          height={250}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Strength of friction at small scales, α (½ is critical, 1 is ordinary viscosity)" value={a20} min={2} max={20} displayValue={alpha.toFixed(2)} onValueChange={(v) => setA20(Math.round(v))} />
        <LabeledSlider label="Amount of friction ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => setVersion((v) => v + 1)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.b.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(peak)} label="Steepest slope reached" tone="amber" />
          <DemoStat value={side === 'super' ? 'can break' : 'never breaks'} label="What the theorem says" tone={side === 'super' ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Start: u = sin x on {n} points. The run stops when a hundred-millionth of the energy has reached the finest waves. Theorem: Alexander Kiselev, Fedor Nazarov and
          Roman Shterenberg, 2008.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
