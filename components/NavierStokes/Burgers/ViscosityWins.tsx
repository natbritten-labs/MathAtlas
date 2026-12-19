'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Burgers1D, coleHopf } from '@/lib/navier-stokes/burgers';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Burgers with viscosity: the steepest slope rises to a finite peak instead of infinity, and the
 * solver is checked against the exact Cole–Hopf solution.
 */

const NUS = [0.02, 0.03, 0.05, 0.1, 0.2, 0.5, 1];
const SINE = { id: 'sine', label: 'sine', u: Math.sin, du: Math.cos };
const N = 512;
const END = 4;
const FRAMES = 80;

interface Run {
  frames: Float64Array[];
  slopes: [number, number][];
}

function solve(nu: number): Run {
  const b = new Burgers1D({ n: N, nu, dtMax: 0.01 });
  b.set(SINE);
  const frames = [b.values()];
  const slopes: [number, number][] = [[0, 1]];
  for (let k = 1; k <= FRAMES; k++) {
    b.advance((k * END) / FRAMES - b.t, 2000);
    frames.push(b.values());
    slopes.push([b.t, b.maxSlope()]);
  }
  return { frames, slopes };
}

export function ViscosityWins() {
  const [nuIndex, setNuIndex] = useState(2);
  const [frame, setFrame] = useState(30);
  const nu = NUS[nuIndex];
  const run = useMemo(() => solve(nu), [nu]);
  const t = (frame * END) / FRAMES;
  const xs = useMemo(() => Array.from({ length: 65 }, (_, i) => Math.floor((i * N) / 64) % N).map((j, i) => (i === 64 ? 2 * Math.PI : (j * 2 * Math.PI) / N)), []);
  const exact = useMemo(() => coleHopf(SINE, nu, t, xs), [nu, t, xs]);
  const u = run.frames[frame];
  let gap = 0;
  for (let i = 0; i < 64; i++) gap = Math.max(gap, Math.abs(u[Math.floor((i * N) / 64)] - exact[i]));
  const peak = run.slopes.reduce((m, p) => (p[1] > m[1] ? p : m), [0, 0]);
  const inviscid = Array.from({ length: 60 }, (_, i) => (i / 60) * 0.99).map((s) => [s, 1 / (1 - s)] as [number, number]);

  const callout =
    peak[0] < 0.05
      ? `With ν = ${nu} viscosity wins from the start: the steepest slope only falls.`
      : `Without viscosity the slope is infinite at t = 1. With ν = ${nu} it peaks at ${fmt(peak[1])} near t = ${peak[0].toFixed(2)} and then falls. Halve the viscosity and the peak roughly doubles, but it is always finite: the largest |u| cannot grow, and that is strong enough to control everything else.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="The viscous wave from the solver, with the exact solution as dots."
          series={[
            { points: Array.from({ length: N + 1 }, (_, j) => [(j * 2 * Math.PI) / N, u[j % N]] as [number, number]), color: INK.flow, width: 2.5, label: 'solver' },
            { points: xs.map((x, i) => [x, exact[i]]), color: INK.exact, dots: true, line: false, label: 'exact formula' },
          ]}
          xDomain={[0, 2 * Math.PI]}
          yDomain={[-1.1, 1.1]}
          height={260}
          xLabel="position x"
        />
        <LineChart
          label="Steepest slope against time, with and without viscosity."
          series={[
            { points: inviscid, color: INK.dissipation, dashed: true, label: 'no viscosity' },
            { points: run.slopes, color: INK.enstrophy, label: `ν = ${nu}` },
            { points: [run.slopes[frame]], color: INK.highlight, dots: true, line: false, label: 'now' },
          ]}
          xDomain={[0, END]}
          yDomain={[0, Math.max(6, peak[1] * 1.25)]}
          markers={[{ x: 1, color: INK.dissipation, label: 'T* = 1' }]}
          height={260}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Viscosity ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <LabeledSlider label="Time" value={frame} min={0} max={FRAMES} displayValue={t.toFixed(2)} onValueChange={(v) => setFrame(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(run.slopes[frame][1])} label="Steepest slope now" tone="amber" />
          <DemoStat value={fmt(peak[1])} label="Steepest it ever gets" tone="rose" />
          <DemoStat value={gap < 5e-5 ? '< 0.0001' : fmt(gap, 2)} label="Largest gap, solver to formula" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Start: u = sin x. The solver is pseudo-spectral with {N} points. The dots are the Cole–Hopf formula, evaluated separately by adding up Gaussian integrals at 64
          places.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
