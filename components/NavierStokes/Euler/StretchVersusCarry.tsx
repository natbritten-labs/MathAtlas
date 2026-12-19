'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Model1D, clmBlowUpTime, clmExact, extrapolateBlowUp } from '@/lib/navier-stokes/models1d';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * ω_t + a u ω_x = u_x ω on a circle: stretching against carrying, with the reader's hand on a.
 * At a = 0 the exact Constantin–Lax–Majda solution is drawn on top of the solver's.
 */

const OUTRUN = 1e-8;
const UNTIL = 8;
const TAU = 2 * Math.PI;

interface Run {
  m: Model1D;
  start: Float64Array;
  history: { t: number; max: number }[];
  peak: number;
  done: 'running' | 'finished' | 'outrun';
}

export function StretchVersusCarry({ n = 512 }: { n?: number }) {
  const [a10, setA10] = useState(0);
  const [lop10, setLop10] = useState(0);
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const a = a10 / 10;
  const lop = lop10 / 10;
  const run = useMemo<Run>(() => {
    void version;
    const m = new Model1D({ n, kind: 'osw', a });
    m.set((x) => Math.sin(x) + lop * Math.sin(2 * x));
    return { m, start: Float64Array.from(m.omega), history: [{ t: 0, max: m.maxOmega() }], peak: m.maxOmega(), done: 'running' };
  }, [n, a, lop, version]);
  const allowance = useRef(0);
  const advance = useCallback(() => {
    if (run.done !== 'running' || allowance.current <= 0) return false;
    allowance.current -= run.m.step(0.02);
    const last = run.history[run.history.length - 1];
    const max = run.m.maxOmega();
    if (run.m.t - last.t > UNTIL / 400 || max > last.max * 1.05) {
      run.history.push({ t: run.m.t, max });
      run.peak = Math.max(run.peak, max);
      if (run.m.tailShare() > OUTRUN) run.done = 'outrun';
      else if (run.m.t >= UNTIL) run.done = 'finished';
    }
    return true;
  }, [run]);
  useStepper(box, running, advance, 9, (dt) => {
    allowance.current = Math.min(0.06, allowance.current + 0.7 * dt);
  });
  const { m } = run;
  const max = m.maxOmega();
  const start = run.history[0].max;
  const exactT = a === 0 ? clmBlowUpTime(run.start) : NaN;
  const guess = extrapolateBlowUp(run.history);
  const exact = a === 0 && m.t < exactT * 0.999 ? clmExact(run.start, m.t) : null;
  const line = (w: ArrayLike<number>, stride = 1) => Array.from({ length: Math.floor(n / stride) + 1 }, (_, j) => [(j * stride * TAU) / n, w[(j * stride) % n]] as [number, number]);
  const still = a === 1 && lop === 0;

  let callout: string;
  if (still) callout = 'At a = 1 the curve sin x is an exact standstill: what stretching adds, carrying takes away. Make the start lopsided, or lower a, to disturb the balance.';
  else if (run.done === 'running')
    callout = `${a < 0 ? 'Carrying now helps the stretching.' : a === 0 ? 'Stretching acts alone.' : 'Carrying sweeps the vorticity away from where it is being stretched.'} The tallest point is ${fmt(max)}, ${max > start * 1.02 ? 'higher than' : max < start * 0.98 ? 'lower than' : 'about the same as'} at the start.`;
  else if (run.done === 'outrun' && (max > start * 1.5 || a === 0))
    callout =
      a === 0
        ? `The curve grew too sharp for ${n} points at t = ${m.t.toFixed(2)}. The exact formula says it becomes infinite at t = ${fmt(exactT)}, and here there is a proof behind the number.`
        : `The curve grew too sharp for ${n} points at t = ${m.t.toFixed(2)}. Extending the trend puts the blow-up near t = ${fmt(guess)}. That is an estimate, not a proof.`;
  else if (run.done === 'outrun' && max > start * 1.1) callout = `The curve grew too sharp for ${n} points at t = ${m.t.toFixed(2)}, when it had risen only from ${fmt(start)} to ${fmt(max)}. It was still rising, and this run cannot say where that would end.`;
  else if (run.done === 'outrun') callout = `The curve has folded into a layer too thin for ${n} points, but it is not tall: its highest point is ${fmt(max)}, and it began at ${fmt(start)}. Sharp is not the same as infinite.`;
  else callout = `The run reached t = ${UNTIL} with its tallest point at ${fmt(max)}. Carrying won.`;

  const top = Math.max(1.5, Math.min(40, max * 1.1));
  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Vorticity around the circle now, with its starting shape."
          series={[
            { points: line(run.start, 4), color: INK.dim, dashed: true, label: 'start' },
            { points: line(m.omega), color: INK.flow, width: 2.5, label: 'solver' },
            ...(exact ? [{ points: line(exact, 16), color: INK.exact, dots: true, line: false, label: 'exact (a = 0)' }] : []),
          ]}
          xDomain={[0, TAU]}
          yDomain={[-top, top]}
          height={260}
          xLabel="position on the circle"
        />
        <LineChart
          label="One over the tallest vorticity, against time. Reaching zero means blow-up."
          series={[
            { points: run.history.map((h) => [h.t, 1 / h.max] as [number, number]), color: INK.dissipation, label: '1 ÷ tallest ω' },
            ...(run.done === 'outrun' && max > start * 1.5 && Number.isFinite(guess) ? [{ points: [[m.t, 1 / max], [guess, 0]] as [number, number][], color: INK.dissipation, dashed: true, label: 'trend' }] : []),
          ]}
          markers={Number.isFinite(exactT) ? [{ x: exactT, color: INK.exact, label: 'exact blow-up' }] : []}
          xDomain={[0, Math.max(4, Math.min(UNTIL, m.t * 1.2))]}
          yDomain={[0, 1.6]}
          height={260}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Strength of carrying, a" value={a10} min={-10} max={10} displayValue={a.toFixed(1).replace('-', '−')} onValueChange={(v) => setA10(Math.round(v))} />
        <LabeledSlider label="Lopsided start: add this much of sin 2x" value={lop10} min={0} max={10} displayValue={lop.toFixed(1)} onValueChange={(v) => setLop10(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => setVersion((v) => v + 1)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={m.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(max)} label="Tallest now" tone="rose" />
          <DemoStat value={a === 0 ? fmt(exactT) : '—'} label="Exact blow-up time" tone="purple" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          ω<sub>t</sub> + a u ω<sub>x</sub> = u<sub>x</sub> ω, with u<sub>x</sub> the Hilbert transform of ω. The run stops once a hundred-millionth of the curve’s energy has reached the finest waves the {n} points
          can hold.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
