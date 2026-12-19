'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Sabra, logSlope } from '@/lib/navier-stokes/shells';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useStepper } from '../shared/useStepper';

/**
 * A shell model of three-dimensional turbulence: stir the largest scale and watch the average
 * spectrum settle near Kolmogorov's −5/3 law, with the same energy flux through every scale.
 */

const SPIN_UP = 60;

/** Shells resolved for a given viscosity: well past the dissipation scale (ε/ν³)^{1/4}. */
function shellsFor(nu: number): number {
  return Math.min(26, Math.max(12, Math.round(4 + Math.log2((0.005 / nu ** 3) ** 0.25 / (1 / 16)) + 2)));
}

export function ShellCascade({ stepsPerTick = 20 }: { stepsPerTick?: number }) {
  const [lognu, setLognu] = useState(-60);
  const [push, setPush] = useState(5);
  const [running, setRunning] = useState(true);
  const [version, setVersion] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const nu = 10 ** (lognu / 10);
  const forcing = push * 1e-3;
  const model = useMemo(() => {
    void version;
    return new Sabra({ shells: shellsFor(nu), nu, forcing });
  }, [nu, forcing, version]);
  const advance = useCallback(() => {
    for (let i = 0; i < stepsPerTick; i++) {
      const h = model.step();
      if (model.t > SPIN_UP) model.accumulate(h);
    }
    return Number.isFinite(model.energy());
  }, [model, stepsPerTick]);
  useStepper(box, running, advance, 7);

  const settled = model.averagedTime > 5;
  const T = model.averagedTime || 1;
  const k = Array.from(model.k);
  const square = k.map((_, n) => (model.averagedTime > 0 ? model.meanSquare[n] / T : model.re[n] ** 2 + model.im[n] ** 2));
  const spectrum = k.map((kk, n) => [kk, square[n] / kk] as [number, number]);
  const flux = k.map((_, n) => model.meanFlux[n] / T);
  const supply = Math.max(...flux.slice(1), 1e-12);
  // The inertial range: from shell 3 to where viscosity has taken a tenth of the flux.
  let end = 3;
  while (end + 1 < k.length && flux[end + 1] > 0.9 * flux[3]) end++;
  const slope = settled && end >= 6 ? logSlope(k, spectrum.map((p) => p[1]), 3, end) : NaN;
  const ref = spectrum[4][1];

  let callout: string;
  if (model.t < SPIN_UP) callout = `Stirring the largest scale only. The motion is spreading from one size of eddy to the next, down to the smallest. Averages start at t = ${SPIN_UP}.`;
  else if (!settled || !Number.isFinite(slope))
    callout = settled ? 'The fluid is so viscous that energy is lost almost as soon as it is supplied, and there is no range of scales for a cascade. Make it thinner.' : 'Averages have begun. The cascade is restless, with quiet spells and bursts, so let it run.';
  else
    callout = `Over the ${end - 2} octaves between the stirring and the viscous cut-off, the spectrum falls as k to the power ${slope.toFixed(2).replace('-', '−')}. Kolmogorov predicted −5/3, about −1.67. The small extra steepness is real: it comes from bursts, called intermittency, which his argument ignored.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Energy spectrum of the shell model against wavenumber, with Kolmogorov’s power law."
          series={[
            { points: spectrum, color: INK.energy, dots: true, label: 'energy at each size' },
            { points: [spectrum[0][0], k[k.length - 1]].map((x) => [x, ref * (x / k[4]) ** (-5 / 3)] as [number, number]), color: INK.exact, dashed: true, label: 'slope −5/3' },
          ]}
          logX
          logY
          xDomain={[0.05, k[k.length - 1]]}
          yDomain={[Math.max(1e-16, ref * (k[k.length - 1] / k[4]) ** (-5 / 3) * 1e-3), Math.max(...spectrum.map((p) => p[1])) * 5]}
          height={280}
          xLabel="wavenumber k (small eddies to the right)"
        />
        <LineChart
          label="Average flow of energy past each scale."
          series={[{ points: settled ? k.map((kk, n) => [kk, (100 * flux[n]) / supply] as [number, number]) : [], color: INK.dissipation, dots: true, label: 'energy passed down, %' }]}
          logX
          xDomain={[0.05, k[k.length - 1]]}
          yDomain={[0, 115]}
          height={280}
          xLabel="wavenumber k"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Viscosity ν" value={lognu} min={-80} max={-20} step={5} displayValue={fmt(nu, 2)} onValueChange={(v) => setLognu(Math.round(v))} />
        <LabeledSlider label="Strength of stirring" value={push} min={1} max={20} onValueChange={(v) => setPush(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => setVersion((v) => v + 1)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={model.t.toFixed(0)} label="Time" />
          <DemoStat value={Number.isFinite(slope) ? slope.toFixed(2).replace('-', '−') : '—'} label="Measured slope (Kolmogorov: −1.67)" tone="emerald" />
          <DemoStat value={Number.isFinite(slope) ? String(end - 2) : '—'} label="Octaves in the cascade" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The Sabra shell model (L’vov and colleagues, 1998): one complex number for each octave of sizes, {k.length} in all, exchanging energy only with its
          neighbours. It is a caricature of three-dimensional flow with the same energy identity, not a solution of the Navier–Stokes equations.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
