'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Dyadic, geometricLimit } from '@/lib/navier-stokes/shells';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * Energy handed down a ladder of scales, each half the size of the one above and quicker to pass it
 * on. The arrival times pile up at a finite moment.
 */

const SHELLS = 20;
/** Long enough for the slowest setting (λ = 1.5 with the most friction) to reach the last scale. */
const UNTIL = 4.2;
const NUS = [0, 0.01, 0.02, 0.05, 0.1];
const ALPHA = 0.2;
const MAX_STEPS = 260_000;

interface Run {
  d: Dyadic;
  steps: number;
  energies: [number, number][];
}

export function DyadicCascade({ shells = SHELLS, pace = 0.35 }: { shells?: number; pace?: number }) {
  const [nuIndex, setNuIndex] = useState(0);
  const [ratio10, setRatio10] = useState(20);
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const nu = NUS[nuIndex];
  const lambda = ratio10 / 10;
  const run = useMemo<Run>(() => {
    void version;
    const d = new Dyadic({ shells, lambda, nu, alpha: ALPHA });
    return { d, steps: 0, energies: [[0, d.energy()]] };
  }, [shells, lambda, nu, version]);
  const allowance = useRef(0);
  const advance = useCallback(() => {
    const { d } = run;
    if (d.t >= UNTIL || run.steps >= MAX_STEPS || allowance.current <= 0) return false;
    allowance.current -= d.step(Math.min(d.stableDt(), 0.01));
    run.steps++;
    if (d.t - run.energies[run.energies.length - 1][0] > 0.01) run.energies.push([d.t, d.energy()]);
    return true;
  }, [run]);
  useStepper(box, running, advance, 8, (dt) => {
    allowance.current = Math.min(0.1 * pace, allowance.current + pace * dt);
  });
  const { d } = run;
  const arrivals = Array.from(d.arrival);
  const reached = arrivals.filter((t) => Number.isFinite(t)).length;
  const limit = geometricLimit(arrivals.slice(0, -1));
  const start = run.energies[0][1];
  const through = d.escaped > 1e-6 * start;
  const finished = d.t >= UNTIL || run.steps >= MAX_STEPS;
  const share = Array.from(d.a, (v, n) => [n, Math.max(1e-12, (v * v) / 2 / start)] as [number, number]);

  let callout: string;
  if (!through && !finished)
    callout = `The front has reached scale ${reached - 1}, where the eddies are ${fmt(lambda ** (reached - 1))} times smaller than at the top. ${reached > 3 ? 'Each step takes less time than the one before.' : 'The first steps are slow.'}`;
  else if (through)
    callout = `Energy ran down all ${shells} scales by t = ${fmt(arrivals[shells - 1])}. The arrival times close in on t = ${fmt(limit)}, so even infinitely many scales would be crossed by then. ${fmt((100 * d.escaped) / start, 2)}% of the energy has now left through the bottom${nu > 0 ? ` and friction has taken ${fmt((100 * d.dissipated) / start, 2)}%` : ', although there is no friction at all'}.`;
  else callout = 'Friction took the energy before it could reach the bottom of the ladder.';

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Share of the starting energy held at each scale, on a logarithmic scale."
          series={[{ points: share.slice(0, -1), color: INK.energy, dots: true, label: 'share of energy at each scale' }]}
          logY
          xDomain={[0, shells - 1]}
          yDomain={[1e-6, 2]}
          height={270}
          xLabel="scale n (smaller eddies to the right)"
        />
        <LineChart
          label="Time at which the cascade reached each scale."
          series={[
            { points: arrivals.slice(0, -1).map((t, n) => [n, t] as [number, number]), color: INK.flow, dots: true, label: 'arrival time' },
            ...(Number.isFinite(limit) && reached > 8 ? [{ points: [[0, limit], [shells - 1, limit]] as [number, number][], color: INK.dissipation, dashed: true, label: `limit, t = ${fmt(limit)}` }] : []),
          ]}
          xDomain={[0, shells - 1]}
          yDomain={[0, Math.max(3, Number.isFinite(limit) ? Math.min(UNTIL, limit * 1.1) : 0)]}
          height={270}
          xLabel="scale n"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Friction ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <LabeledSlider label="How many times smaller each scale is, λ" value={ratio10} min={15} max={25} displayValue={lambda.toFixed(1)} onValueChange={(v) => setRatio10(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => setVersion((v) => v + 1)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={d.t.toFixed(3)} label="Time" />
          <DemoStat value={`${fmt((100 * d.energy()) / start, 3)}%`} label="Energy left" tone="emerald" />
          <DemoStat value={`${fmt((100 * d.escaped) / start, 2)}%`} label="Gone through the bottom" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Arrival means reaching a tenth of the height of the settled profile. The bottom scale is not computed: it is held at its settled height beside its neighbour, in place of the
          endless smaller scales a computer cannot hold, and the energy that enters it counts as gone. Friction here acts as νλ<sup>0.4n</sup>, weaker than in a real fluid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
