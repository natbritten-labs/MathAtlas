'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Model1D, extrapolateBlowUp } from '@/lib/navier-stokes/models1d';
import { LineChart, fmt } from '../shared/LineChart';
import { INK, seriesColour } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * The Hou–Luo model run until each grid gives out. Finer grids follow the same curve closer to the
 * singularity, and the estimate of its time settles: evidence, and an honest picture of its limits.
 */

const GRIDS = [128, 256, 512, 1024] as const;
const OUTRUN = 1e-8;
/** When each grid gives out, from running them all: used only to show how far a run has got. */
export const GIVES_OUT: Record<number, number> = { 128: 1.34, 256: 1.52, 512: 1.65, 1024: 1.75 };
const TAU = 2 * Math.PI;

interface Run {
  n: number;
  m: Model1D;
  history: { t: number; max: number }[];
  done: boolean;
}

function makeRun(n: number): Run {
  const m = new Model1D({ n, kind: 'hou-luo' });
  m.set(() => 0, Math.cos);
  return { n, m, history: [{ t: 0, max: 0 }], done: false };
}

/** The blow-up time suggested by the last twelve samples, where the growth has settled into its trend. */
const estimate = (run: Run) => extrapolateBlowUp(run.history, 12);

export function HouLuoRace({ grid = 256 }: { grid?: (typeof GRIDS)[number] }) {
  const [n, setN] = useState<number>(grid);
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  // The finest grid takes a phone many seconds, so narrow screens stop at 512 points.
  const grids = useMemo(() => (typeof window !== 'undefined' && window.innerWidth < 640 ? GRIDS.slice(0, 3) : GRIDS), []);
  const box = useRef<HTMLDivElement>(null);
  const finished = useRef<Map<number, Run>>(new Map());
  const run = useMemo(() => {
    void version;
    return makeRun(n);
  }, [n, version]);
  const allowance = useRef(0);
  const advance = useCallback(() => {
    if (run.done || allowance.current <= 0) return false;
    allowance.current -= run.m.step(0.01);
    const last = run.history[run.history.length - 1];
    if (run.m.t - last.t >= 0.01) {
      run.history.push({ t: run.m.t, max: run.m.maxOmega() });
      if (run.m.tailShare() > OUTRUN || run.m.t > 4) {
        run.done = true;
        finished.current.set(run.n, run);
      }
    }
    return true;
  }, [run]);
  useStepper(box, running, advance, 10, (dt) => {
    allowance.current = Math.min(0.05, allowance.current + 0.4 * dt);
  });
  const { m } = run;
  const max = m.maxOmega();
  const shown = [...new Map([...finished.current, [n, run] as const]).values()].sort((p, q) => p.n - q.n);
  const guesses = shown.filter((r) => r.done).map((r) => ({ n: r.n, t: estimate(r), stop: r.m.t }));
  const colour = (g: number) => seriesColour(GRIDS.indexOf(g as 128));
  const percent = run.done ? 100 : Math.min(99, Math.floor((100 * m.t) / GIVES_OUT[n]));
  const line = (w: ArrayLike<number>) => Array.from({ length: n + 1 }, (_, j) => [(j * TAU) / n, w[j % n]] as [number, number]);

  let callout: string;
  if (!run.done) callout = `Temperature differences drive the vorticity, and the vorticity sharpens the temperature differences. The tallest vorticity is ${fmt(max)} at t = ${m.t.toFixed(2)}.`;
  else if (guesses.length === 1)
    callout = `${n} points gave out at t = ${m.t.toFixed(2)}, when the vorticity was only ${fmt(max)}. Extending the trend puts the blow-up near t = ${fmt(estimate(run))}. Try other grids and see whether they agree.`;
  else {
    const times = guesses.map((g) => g.t).filter(Number.isFinite);
    const spread = times.length > 1 ? `They differ by ${fmt(Math.max(...times) - Math.min(...times), 2)}, and` : 'So far';
    callout = `Your ${guesses.length} grids estimate the blow-up at ${guesses.map((g) => fmt(g.t)).join(', ')}, from coarse to fine. ${spread} each finer grid follows the curve for longer. For this model the blow-up has been proved, so here the trend can be trusted.`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Vorticity and temperature along the wall now."
          series={[
            { points: line(m.omega), color: INK.flow, width: 2.5, label: 'vorticity ω' },
            { points: line(m.theta), color: INK.positive, label: 'temperature θ' },
          ]}
          xDomain={[0, TAU]}
          yDomain={[-3, 3]}
          height={270}
          xLabel="position along the wall"
        />
        <LineChart
          label="One over the largest vorticity against time, for every grid tried. Reaching zero means blow-up."
          series={shown.flatMap((r) => {
            const points = r.history.filter((h) => h.max > 0.2).map((h) => [h.t, 1 / h.max] as [number, number]);
            const T = r.done ? estimate(r) : NaN;
            const solid = { points, color: colour(r.n), label: `${r.n} points` };
            return Number.isFinite(T) ? [solid, { points: [[r.m.t, 1 / r.m.maxOmega()], [T, 0]] as [number, number][], color: colour(r.n), dashed: true }] : [solid];
          })}
          xDomain={[0, 3]}
          yDomain={[0, 2.5]}
          height={270}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Grid points" options={grids.map((g) => ({ value: String(g), label: `${g} points` }))} value={String(n)} onValueChange={(g) => setN(Number(g))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => setVersion((v) => v + 1)}>Start again</ActionButton>
        </div>
        <div className="space-y-1">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Progress of the run with ${n} points`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            {run.done ? `The run with ${n} points has finished.` : `Computing with ${n} points: ${percent}% done. ${n > 512 ? 'This one takes a few seconds; pause it or choose another grid at any time.' : ''}`}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={m.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(max)} label="Largest vorticity" tone="purple" />
          <DemoStat value={run.done ? fmt(estimate(run)) : '…'} label="Blow-up estimate" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          ω<sub>t</sub> + u ω<sub>x</sub> = θ<sub>x</sub> and θ<sub>t</sub> + u θ<sub>x</sub> = 0, with u<sub>x</sub> the Hilbert transform of ω, starting from ω = 0 and θ = cos x. The right-hand chart plots 1 ÷ max|ω|: if vorticity
          grows like 1/(T − t), this is a straight line that reaches zero at T.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
