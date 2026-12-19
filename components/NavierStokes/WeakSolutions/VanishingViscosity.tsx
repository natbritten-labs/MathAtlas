'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { coleHopf, sineShockEnergy, sineViscousEnergy } from '@/lib/navier-stokes/burgers';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Dissipation that survives without viscosity: the energy lost by time t, as ν → 0, goes to zero
 * before the shock and to a fixed amount after it.
 */

const NUS = [0.1, 0.05, 0.02, 0.01, 0.005, 0.002];
const E0 = Math.PI / 2;
const XS = Array.from({ length: 241 }, (_, i) => (i * 2 * Math.PI) / 240);

export function VanishingViscosity() {
  const [t10, setT10] = useState(20);
  const [k, setK] = useState(2);
  const t = t10 / 10;
  const nu = NUS[k];
  const lost = useMemo(() => NUS.map((v) => [1 / v, E0 - sineViscousEnergy(v, t, 160)] as [number, number]), [t]);
  const limit = E0 - sineShockEnergy(t).energy;
  const u = useMemo(() => coleHopf({ id: 'sine', label: '', u: Math.sin, du: Math.cos }, nu, t, XS), [nu, t]);
  const here = lost[k][1];

  const callout =
    t <= 1
      ? `At t = ${t.toFixed(1)} the wave has not yet broken. The energy lost at ν = ${nu} is ${fmt(here)}, and it shrinks towards zero as the fluid gets thinner, as you would expect.`
      : `After the wave breaks at t = 1, thinning the fluid no longer saves energy. At ν = ${nu} the loss is ${fmt(here)}, and as ν goes to zero it tends to ${fmt(limit)}, not to zero. The shock just gets thinner, and goes on destroying energy at the rate Δ³/12, where Δ is the size of the jump.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="The wave at the chosen time and viscosity."
          series={[
            { points: XS.map((x) => [x, Math.sin(x)]), color: INK.dim, dashed: true, label: 'start' },
            { points: XS.map((x, i) => [x, u[i]]), color: INK.flow, label: `ν = ${nu}` },
          ]}
          xDomain={[0, 2 * Math.PI]}
          yDomain={[-1.1, 1.1]}
          height={240}
          xLabel="x"
          yLabel="u"
        />
        <LineChart
          label="Energy lost by the chosen time against one over the viscosity."
          series={[
            {
              points: [
                [8, limit],
                [600, limit],
              ],
              color: INK.exact,
              dashed: true,
              label: 'limit as ν → 0',
            },
            { points: lost, color: INK.dissipation, dots: true, label: 'energy lost' },
            { points: [lost[k]], color: INK.highlight, dots: true, line: false, label: 'your ν' },
          ]}
          logX
          xDomain={[8, 600]}
          yDomain={[0, Math.max(0.25, ...lost.map((p) => p[1] * 1.15))]}
          height={240}
          xLabel="1/ν: thinner fluid to the right"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Time" value={t10} min={1} max={40} displayValue={t.toFixed(1)} onValueChange={(v) => setT10(Math.round(v))} />
        <LabeledSlider label="Viscosity ν" value={k} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(E0)} label="Energy at the start, π/2" tone="emerald" />
          <DemoStat value={fmt(here)} label="Lost by now" tone="rose" />
          <DemoStat value={fmt(limit)} label="Lost in the limit ν → 0" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Burgers’ equation from u = sin x. The viscous energies come from the exact Cole–Hopf solution, and the limit from following characteristics into the shock, a
          separate calculation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
