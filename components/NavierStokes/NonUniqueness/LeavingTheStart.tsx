'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { logClockSolution, peanoNumerical, peanoSolution } from '@/lib/navier-stokes/nonuniqueness';
import { LineChart, fmt, type Series } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Two small equations whose solutions are not fixed by where they start. In the second the branching
 * happens at t = 0 and only shows on a logarithmic clock, as in the Navier–Stokes results.
 */

type Kind = 'root' | 'clock';
const END = 3;
const LOG_START = -7;

export function LeavingTheStart() {
  const [kind, setKind] = useState<Kind>('root');
  const [wait, setWait] = useState(10);
  const [branch, setBranch] = useState(0);
  const [nudge, setNudge] = useState(0);
  const c = wait / 10;
  const C = branch === -9 ? 0 : 10 ** (branch / 3);
  const y0 = nudge === 0 ? 0 : 10 ** (nudge - 13);
  const solve = (t: number) => (kind === 'root' ? peanoSolution(c, t) : logClockSolution(C, t));
  const computer = useMemo(() => (kind === 'root' ? peanoNumerical(y0, END, 1500) : []), [kind, y0]);

  const ts = Array.from({ length: 241 }, (_, i) => (i * END) / 240);
  const logs = Array.from({ length: 241 }, (_, i) => LOG_START + (i * (Math.log(END) - LOG_START)) / 240);
  const others = kind === 'root' ? [0, 0.5, 1.5, 2] : [0.1, 0.4, 2, 10];
  const value = (p: number, t: number) => (kind === 'root' ? peanoSolution(p, t) : logClockSolution(p, t));
  const faint = (grid: number[], at: (g: number) => number): Series[] => others.map((p) => ({ points: grid.map((g) => [g, value(p, at(g))] as [number, number]), color: 'rgba(148, 163, 184, 0.45)', width: 1.3 }));
  const top = kind === 'root' ? 9 : 1.1;
  const leave = kind === 'root' ? c : C > 0 ? 0.1 / C / Math.sqrt(0.99) : Infinity;

  const callout =
    kind === 'root'
      ? `This solution waits at zero until t = ${c.toFixed(1)} and then leaves. It obeys the equation at every moment, and so do all the grey ones. ${
          y0 === 0 ? 'A computer started at exactly zero never moves.' : `A computer started at ${fmt(y0, 1)} leaves at once and reaches ${fmt(computer[computer.length - 1].y)} by t = ${END}: rounding picks a branch, the equation does not.`
        }`
      : C === 0
        ? 'This is the solution that stays at zero. Move the slider and another one leaves it, from the same starting value at the same starting time.'
        : `This solution starts at zero, like all the others, and reaches a tenth at t = ${fmt(leave, 2)}. On the logarithmic clock every branch is the same curve, shifted: zero is an unstable state that the solution has been leaving since time minus infinity.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Solutions against ordinary time."
          series={[
            ...faint(ts, (t) => t),
            { points: ts.map((t) => [t, 0] as [number, number]), color: INK.energy, label: 'stays at zero' },
            { points: ts.map((t) => [t, solve(t)] as [number, number]), color: INK.flow, width: 3, label: 'your solution' },
            ...(kind === 'root' ? [{ points: computer.filter((_, i) => i % 100 === 0).map((p) => [p.t, p.y] as [number, number]), color: INK.enstrophy, dots: true, line: false, label: 'computer' }] : []),
          ]}
          xDomain={[0, END]}
          yDomain={[-top * 0.03, top]}
          height={270}
          xLabel="time t"
        />
        <LineChart
          label="The same solutions against the logarithm of time."
          series={[
            ...faint(logs, Math.exp),
            { points: logs.map((s) => [s, 0] as [number, number]), color: INK.energy },
            { points: logs.map((s) => [s, solve(Math.exp(s))] as [number, number]), color: INK.flow, width: 3, label: 'your solution' },
          ]}
          xDomain={[LOG_START, Math.log(END)]}
          yDomain={[-top * 0.03, top]}
          height={270}
          xLabel="logarithmic clock, ln t"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Equation"
          options={[
            { value: 'root', label: 'y′ = 2√y' },
            { value: 'clock', label: 'y′ = (y − y³)/t' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        {kind === 'root' ? (
          <>
            <LabeledSlider label="How long your solution waits" value={wait} min={0} max={30} displayValue={c.toFixed(1)} onValueChange={(v) => setWait(Math.round(v))} />
            <LabeledSlider label="Nudge given to the computer’s start" value={nudge} min={0} max={12} displayValue={y0 === 0 ? 'none' : fmt(y0, 1)} onValueChange={(v) => setNudge(Math.round(v))} />
          </>
        ) : (
          <LabeledSlider label="Which solution (a constant C)" value={branch} min={-9} max={6} displayValue={C === 0 ? '0' : fmt(C, 2)} onValueChange={(v) => setBranch(Math.round(v))} />
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value="0" label="Every solution starts at" />
          <DemoStat value={fmt(solve(END))} label={`Yours at t = ${END}`} tone="purple" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Solutions of the first: zero until c, then (t − c)². Of the second: y = Ct/√(1 + C²t²). Both equations break the usual condition for uniqueness at the start, the first
          because √y is too steep at zero and the second because 1/t is infinite there.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
