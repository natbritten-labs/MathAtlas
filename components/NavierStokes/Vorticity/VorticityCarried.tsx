'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { gaussianVortices, type Flow2D, type Vortex } from '@/lib/navier-stokes/flow2d';
import { samplePeriodic } from '@/lib/navier-stokes/dye';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim } from '../shared/useFlowSim';
import { defaultGrid } from '../shared/useStepper';

/**
 * Drops of fluid followed through a 2D flow. Without viscosity each keeps the vorticity it started
 * with; the reader picks a drop up and puts it elsewhere.
 */

const TAU = 2 * Math.PI;
const COLOURS = ['#fde047', '#34d399', '#f472b6'];
const NAMES = ['yellow', 'green', 'pink'];
const SPOTS: [number, number][] = [
  [2.4, 3.3],
  [4.3, 2.2],
  [3.2, 4.9],
  [1.4, 1.6],
  [5.2, 4.4],
  [0.8, 3.6],
  [3.7, 3.1],
  [2.0, 0.9],
];

interface Drop {
  x: number;
  y: number;
  trail: [number, number][];
  record: [number, number][];
}

type Start = 'pair' | 'opposite' | 'three';
const STARTS: Record<Start, Vortex[]> = {
  pair: [
    { x: 2.3, y: Math.PI, strength: 3, radius: 0.8 },
    { x: 4.0, y: Math.PI, strength: 3, radius: 0.8 },
  ],
  opposite: [
    { x: 2.2, y: 2.4, strength: 3, radius: 0.75 },
    { x: 2.2, y: 3.9, strength: -3, radius: 0.75 },
  ],
  three: [
    { x: 2.2, y: 2.5, strength: 3, radius: 0.75 },
    { x: 4.2, y: 2.5, strength: 2, radius: 0.85 },
    { x: 3.2, y: 4.4, strength: -2.5, radius: 0.8 },
  ],
};
/** Without viscosity, stop once this share of the energy sits at the grid's finest scales. */
const OUTRUN = 5e-6;

export function VorticityCarried({ grid, until = 12 }: { grid?: number; until?: number }) {
  const n = useMemo(() => grid ?? defaultGrid(), [grid]);
  const [start, setStart] = useState<Start>('pair');
  const [viscous, setViscous] = useState(false);
  const [chosen, setChosen] = useState(0);
  const [running, setRunning] = useState(true);
  const [spot, setSpot] = useState(3);
  const box = useRef<HTMLDivElement>(null);
  const drops = useRef<Drop[]>([]);
  if (!drops.current.length) drops.current = SPOTS.slice(0, 3).map(([x, y]) => ({ x, y, trail: [], record: [] }));

  const onStep = useCallback((f: Flow2D, dt: number) => {
    const { u, v } = f.velocity();
    const w = f.vorticity();
    for (const d of drops.current) {
      const mx = d.x + (dt / 2) * samplePeriodic(u, f.n, d.x, d.y);
      const my = d.y + (dt / 2) * samplePeriodic(v, f.n, d.x, d.y);
      d.x += dt * samplePeriodic(u, f.n, mx, my);
      d.y += dt * samplePeriodic(v, f.n, mx, my);
      d.trail.push([d.x, d.y]);
      if (d.trail.length > 60) d.trail.shift();
      const last = d.record[d.record.length - 1];
      if (!last || f.t - last[0] >= 0.05) d.record.push([f.t, samplePeriodic(w, f.n, d.x, d.y)]);
    }
  }, []);

  const sim = useFlowSim(box, { n, nu: viscous ? 0.01 : 0, start: (m) => ({ kind: 'vorticity', w: gaussianVortices(m, STARTS[start]) }), until, dtMax: 0.03, onStep, stop: (f) => f.nu === 0 && f.tailShare() > OUTRUN, rate: 1.2 }, running);
  const { flow } = sim;
  const d = flow.diagnostics();
  const w = flow.vorticity();
  const first = sim.history[0];
  for (const dr of drops.current) if (!dr.record.length) dr.record.push([flow.t, samplePeriodic(w, n, dr.x, dr.y)]);

  const place = (k: number, x: number, y: number) => {
    drops.current[k] = { x, y, trail: [], record: [[flow.t, samplePeriodic(flow.vorticity(), n, x, y)]] };
  };
  const reset = () => {
    drops.current = drops.current.map((dr, k) => {
      const [x, y] = SPOTS[k];
      return { ...dr, x, y, trail: [], record: [] };
    });
    sim.reset();
  };
  const overlay = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const px = (x: number) => ((((x % TAU) + TAU) % TAU) / TAU) * width;
    const py = (y: number) => height - ((((y % TAU) + TAU) % TAU) / TAU) * height;
    drops.current.forEach((dr, k) => {
      ctx.strokeStyle = COLOURS[k];
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let lx = NaN;
      let ly = NaN;
      for (const [x, y] of dr.trail) {
        const a = px(x);
        const b = py(y);
        if (Math.hypot(a - lx, b - ly) < width / 2) ctx.lineTo(a, b);
        else ctx.moveTo(a, b);
        lx = a;
        ly = b;
      }
      ctx.stroke();
      ctx.fillStyle = COLOURS[k];
      ctx.beginPath();
      ctx.arc(px(dr.x), py(dr.y), 5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.stroke();
    });
  }, []);

  const dr = drops.current[chosen];
  const w0 = dr.record[0][1];
  const wNow = dr.record[dr.record.length - 1][1];
  const grad = flow.maxVorticityGradient();
  let callout = viscous
    ? `With viscosity on, neighbouring fluid shares its spin: the ${NAMES[chosen]} drop began with vorticity ${fmt(w0)} and now has ${fmt(wNow)}. The largest vorticity anywhere has gone from ${fmt(first.maxVorticity)} to ${fmt(d.maxVorticity)}. It can fall, never rise.`
    : `Without viscosity the ${NAMES[chosen]} drop keeps its vorticity wherever the flow takes it: ${fmt(w0)} when you dropped it, ${fmt(wNow)} now. The same is true of every drop, so the largest vorticity, ${fmt(d.maxVorticity)}, can never grow. Any change in the last digit is the grid’s doing.`;
  if (sim.stopped)
    callout += ' The run has stopped here because the layers of spin have become as thin as the grid can hold. Start again, or switch viscosity on and then start again to go further.';

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas
          field={w}
          nx={n}
          scale={Math.max(0.3, first.maxVorticity * 0.8)}
          revision={sim.tick}
          maxHeight={420}
          label="Vorticity with three marked drops of fluid. Tap to move the chosen drop."
          overlay={overlay}
          onPick={(x, y) => place(chosen, x, y)}
        />
        <LineChart
          label="Vorticity of each marked drop against time."
          series={drops.current.map((p, k) => ({ points: p.record, color: COLOURS[k], label: `${NAMES[k]} drop` }))}
          xDomain={[0, until]}
          yDomain={[start === 'pair' ? -0.8 : -first.maxVorticity * 1.1, first.maxVorticity * 1.1]}
          height={(wd) => Math.min(400, Math.max(230, wd * 0.7))}
          xLabel="time"
          yLabel="vorticity at the drop"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Viscosity"
          options={[
            { value: 'off', label: 'No viscosity' },
            { value: 'on', label: 'Viscosity ν = 0.01' },
          ]}
          value={viscous ? 'on' : 'off'}
          onValueChange={(v) => setViscous(v === 'on')}
        />
        <OptionGroup
          aria-label="Starting flow"
          options={[
            { value: 'pair', label: 'Two alike' },
            { value: 'opposite', label: 'Opposite spins' },
            { value: 'three', label: 'Three vortices' },
          ]}
          value={start}
          onValueChange={(s) => {
            setStart(s);
            setTimeout(reset, 0);
          }}
        />
        <OptionGroup aria-label="Drop to move" options={NAMES.map((l, k) => ({ value: k, label: `${l[0].toUpperCase()}${l.slice(1)} drop` }))} value={chosen} onValueChange={setChosen} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={reset}>Start again</ActionButton>
          <ActionButton
            onClick={() => {
              place(chosen, ...SPOTS[spot % SPOTS.length]);
              setSpot((k) => k + 1);
            }}
          >
            Move this drop
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={d.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(d.maxVorticity)} label={`Largest |ω| (began at ${fmt(first.maxVorticity)})`} tone="amber" />
          <DemoStat value={fmt(grad)} label="Steepest change |∇ω|" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap or drag on the picture to pick up the chosen drop. Computed on a {n} × {n} periodic grid up to t = {until}, or until the grid is too coarse. The vorticity itself is bounded, but its
          gradient is not: layers of different spin are drawn out ever thinner, which is the subject of Euler Singularities.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
