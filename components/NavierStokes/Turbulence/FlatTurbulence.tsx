'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { randomVorticity, resolvedWavenumber, type Flow2D } from '@/lib/navier-stokes/flow2d';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim } from '../shared/useFlowSim';

/**
 * Two-dimensional turbulence stirred at a chosen scale: energy climbs to larger eddies, the inverse
 * cascade, the opposite of what happens in three dimensions.
 */

type Scale = 4 | 8 | 12;
const DRAGS = [0.01, 0.02, 0.05, 0.1];

export function FlatTurbulence({ grid = 64 }: { grid?: number }) {
  const [scale, setScale] = useState<Scale>(8);
  const [dragIndex, setDragIndex] = useState(1);
  const [running, setRunning] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const average = useRef<{ sum: Float64Array; count: number }>({ sum: new Float64Array(grid), count: 0 });
  const drag = DRAGS[dragIndex];
  const forcing = useMemo(() => ({ kind: 'kolmogorov' as const, k: scale, amplitude: 0.5 }), [scale]);
  const start = useMemo(() => (m: number) => ({ kind: 'vorticity' as const, w: randomVorticity(m, 3, Math.min(scale, m / 4), 0.1) }), [scale]);
  // A fading average of the spectrum, so the chart follows the flow without flickering.
  const stop = (f: Flow2D) => {
    const E = f.spectrum();
    const a = average.current;
    for (let i = 0; i < E.length; i++) a.sum[i] = a.count === 0 ? E[i] : 0.97 * a.sum[i] + 0.03 * E[i];
    a.count++;
    return false;
  };
  const sim = useFlowSim(box, { n: grid, nu: 0.0008, drag, forcing, start, stop, dtMax: 0.04, rate: 4 }, running, 0.1, 10);
  const restart = () => {
    average.current = { sum: new Float64Array(grid), count: 0 };
    sim.reset();
  };
  const { flow } = sim;
  const d = flow.diagnostics();
  const E = average.current.count ? average.current.sum : flow.spectrum();
  const kmax = resolvedWavenumber(grid);
  const pts = Array.from({ length: kmax }, (_, i) => [i + 1, E[i + 1]] as [number, number]);
  const total = pts.reduce((s, p) => s + p[1], 0) || 1;
  const larger = pts.filter((p) => p[0] < scale - 0.5).reduce((s, p) => s + p[1], 0) / total;
  const anchor = E[Math.min(scale, kmax)] || 1e-6;

  const callout =
    d.t < 8
      ? `The stirring happens only in stripes ${scale} to a side. Watch where the energy goes: ${fmt(100 * larger, 2)}% of it is already in eddies larger than the stripes.`
      : `${fmt(100 * larger, 2)}% of the energy now sits in eddies larger than the ones you are stirring. In a flat flow small eddies merge into big ones and energy climbs the scales; enstrophy goes the other way. ${drag >= 0.05 ? 'Strong drag drains the large eddies before they can grow to fill the box.' : 'With this little drag the eddies can grow until they fill the box.'}`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas field={flow.vorticity()} nx={grid} scale={Math.max(1, d.maxVorticity * 0.6)} revision={sim.tick} maxHeight={360} label="Vorticity of stirred two-dimensional turbulence." />
        <LineChart
          label="Energy spectrum of the flow with the stirring scale marked."
          series={[
            { points: pts, color: INK.energy, label: 'energy at each size' },
            { points: [1, scale].map((k) => [k, anchor * (k / scale) ** (-5 / 3)] as [number, number]), color: INK.exact, dashed: true, label: 'slope −5/3' },
            { points: [scale, kmax].map((k) => [k, anchor * (k / scale) ** -3] as [number, number]), color: INK.negative, dashed: true, label: 'slope −3' },
          ]}
          logX
          logY
          xDomain={[1, kmax]}
          yDomain={[1e-5, 1]}
          markers={[{ x: scale, color: INK.dissipation, label: 'stirred here' }]}
          height={(w) => Math.min(340, Math.max(250, w * 0.75))}
          xLabel="wavenumber k (small eddies to the right)"
          formatX={(v) => String(Math.round(10 ** v))}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Stirring scale"
          options={[
            { value: 4, label: 'Wide stripes' },
            { value: 8, label: 'Medium stripes' },
            { value: 12, label: 'Narrow stripes' },
          ]}
          value={scale}
          onValueChange={(s) => {
            setScale(s);
            setTimeout(restart, 0);
          }}
        />
        <LabeledSlider label="Drag, as from the floor under a thin layer" value={dragIndex} min={0} max={DRAGS.length - 1} displayValue={String(drag)} onValueChange={(v) => setDragIndex(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={restart}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={d.t.toFixed(1)} label="Time" />
          <DemoStat value={fmt(d.energy)} label="Energy" tone="emerald" />
          <DemoStat value={`${fmt(100 * larger, 2)}%`} label="Energy in eddies larger than the stirring" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The same 2D solver, {grid} × {grid}, ν = 0.0008, pushed by a steady striped force. The dashed lines are Robert Kraichnan’s 1967 predictions, −5/3 for scales
          above the stirring and −3 below. A grid this small leaves too little room to measure either slope well.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
