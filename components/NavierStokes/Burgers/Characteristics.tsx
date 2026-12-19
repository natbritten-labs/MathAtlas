'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { characteristicCurve, fourierProfile, inviscidMaxSlope, shockTime } from '@/lib/navier-stokes/burgers';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Burgers' equation without viscosity: each point of the wave travels at its own height's speed,
 * so fast parts catch slow ones and the wave folds at exactly T* = 1/max(−u₀′).
 */

const TAU = 2 * Math.PI;
const PRESETS: { label: string; a: number; b: number; c: number }[] = [
  { label: 'One hump', a: 10, b: 0, c: 0 },
  { label: 'Two waves', a: 6, b: 5, c: 0 },
  { label: 'Ripples', a: 4, b: 0, c: 5 },
  { label: 'Gentle', a: 3, b: 0, c: 0 },
];

export function Characteristics() {
  const [a, setA] = useState(10);
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const [pct, setPct] = useState(0);
  const [running, setRunning] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const profile = useMemo(() => fourierProfile(a / 10, b / 10, c / 10), [a, b, c]);
  const shock = useMemo(() => shockTime(profile), [profile]);
  const flat = !Number.isFinite(shock.time) || shock.time > 1e6;
  const end = flat ? 4 : shock.time * 1.6;
  const t = (pct / 100) * end;
  useLoop(box, running, (dt) => {
    setPct((p) => {
      const next = p + dt * 18;
      if (next >= 100) setRunning(false);
      return Math.min(100, next);
    });
  });
  const curve = useMemo(() => characteristicCurve(profile, t, 400).map((p) => [p.x, p.u] as [number, number]), [profile, t]);
  const start = useMemo(() => characteristicCurve(profile, 0, 200).map((p) => [p.x, p.u] as [number, number]), [profile]);
  const lines = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => {
        const xi = (i * TAU) / 24;
        return [
          [xi, 0],
          [xi + profile.u(xi) * end, end],
        ] as [number, number][];
      }),
    [profile, end],
  );
  const folded = !flat && t >= shock.time;
  const slope = folded ? Infinity : inviscidMaxSlope(profile, t, 2000);
  const amp = Math.max(0.3, ...start.map((p) => Math.abs(p[1])));

  let callout: string;
  if (flat) callout = 'The wave is flat, so every point moves at the same speed and nothing ever steepens.';
  else if (folded)
    callout = `The lines have crossed. Past t = ${fmt(shock.time)} the curve folds over and would give the wave three heights at one place, which makes no sense for a velocity. The smooth solution ended when the slope became infinite.`;
  else
    callout = `The steepest slope has grown from ${fmt(inviscidMaxSlope(profile, 0, 2000))} to ${fmt(slope)}. The steepest falling part of the starting wave has slope ${fmt(-1 / shock.time)}, so it will break at exactly t = 1 ÷ ${fmt(1 / shock.time)} = ${fmt(shock.time)}.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="The wave now and at the start."
          series={[
            { points: start, color: INK.dim, dashed: true, label: 'start' },
            { points: curve, color: folded ? INK.dissipation : INK.flow, width: 2.5, label: 'now' },
          ]}
          xDomain={[0, TAU]}
          yDomain={[-amp * 1.15, amp * 1.15]}
          height={260}
          xLabel="position x"
          yLabel="velocity u"
        />
        <LineChart
          label="Paths of points of the wave in space and time. They cross at the breaking time."
          series={[
            ...lines.map((l) => ({ points: l, color: INK.flow, width: 1 })),
            {
              points: [
                [0, t],
                [TAU, t],
              ] as [number, number][],
              color: INK.highlight,
              label: 'now',
            },
            ...(flat ? [] : [{ points: [[shock.at + profile.u(shock.at) * shock.time, shock.time]] as [number, number][], color: INK.dissipation, dots: true, line: false, label: 'first crossing' }]),
          ]}
          xDomain={[0, TAU]}
          yDomain={[0, end]}
          height={260}
          xLabel="position x"
          yLabel="time"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setA(p.a);
                setB(p.b);
                setC(p.c);
                setPct(0);
                setRunning(true);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="Long wave, sin x" value={a} min={-10} max={10} displayValue={(a / 10).toFixed(1)} onValueChange={(v) => setA(Math.round(v))} />
        <LabeledSlider label="Half-length wave, sin 2x" value={b} min={-10} max={10} displayValue={(b / 10).toFixed(1)} onValueChange={(v) => setB(Math.round(v))} />
        <LabeledSlider label="Third-length wave, cos 3x" value={c} min={-10} max={10} displayValue={(c / 10).toFixed(1)} onValueChange={(v) => setC(Math.round(v))} />
        <LabeledSlider
          label="Time"
          value={pct}
          min={0}
          max={100}
          step={0.5}
          displayValue={fmt(t)}
          onValueChange={(v) => {
            setRunning(false);
            setPct(v);
          }}
        />
        <ActionButton
          primary
          onClick={() => {
            if (!running && pct >= 100) setPct(0);
            setRunning((r) => !r);
          }}
        >
          {running ? 'Pause' : pct >= 100 ? 'Run again' : 'Run'}
        </ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(t)} label="Time" />
          <DemoStat value={folded ? '∞' : fmt(slope)} label="Steepest slope" tone="amber" />
          <DemoStat value={flat ? 'never' : fmt(shock.time)} label="Breaking time T* = 1/max(−u_{0}′)" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The wave is drawn exactly, by moving each starting point ξ to ξ + u<sub>0</sub>(ξ)t. Parts of the wave above zero move right and parts below move left; the picture
          repeats every 2π.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
