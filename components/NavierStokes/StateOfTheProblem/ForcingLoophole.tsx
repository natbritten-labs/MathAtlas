'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { forcingCurl, forcingNorms } from '@/lib/navier-stokes/forcing';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Any motion solves the forced equations if you may choose the force. A vortex is told to shrink to
 * a point at t = 1; the demo computes the force that would make it, and how badly that force behaves.
 */

const NUS = [0.001, 0.003, 0.01, 0.03, 0.1];
/** How close to the singular time the curves are drawn. */
const GAPS = Array.from({ length: 41 }, (_, i) => 10 ** (-4 * (i / 40)));

export function ForcingLoophole() {
  const [gamma20, setGamma20] = useState(10);
  const [nuIndex, setNuIndex] = useState(2);
  const [near, setNear] = useState(8);
  const gamma = gamma20 / 20;
  const nu = NUS[nuIndex];
  const gap = 10 ** (-near / 10);
  const curves = useMemo(() => {
    const at = GAPS.map((g) => ({ g, ...forcingNorms(1 - g, gamma, nu) }));
    return { force: at.map((p) => [1 / p.g, p.max] as [number, number]), spin: at.map((p) => [1 / p.g, p.peakVorticity] as [number, number]) };
  }, [gamma, nu]);
  const now = useMemo(() => forcingNorms(1 - gap, gamma, nu), [gap, gamma, nu]);
  const lambda = gap ** -gamma;
  const rs = Array.from({ length: 161 }, (_, i) => (i / 160) * 3);
  const spin = rs.map((r) => [r, (lambda * lambda * Math.exp(-((lambda * r) ** 2))) / Math.PI] as [number, number]);
  const force = rs.map((r) => [r, forcingCurl(r, 1 - gap, gamma, nu)] as [number, number]);
  // How fast the force grows over the last decade drawn.
  const tail = curves.force;
  const rate = (Math.log10(tail[40][1]) - Math.log10(tail[30][1]));

  const callout =
    gamma === 0
      ? `This vortex never shrinks. Left alone it would spread, so holding its shape takes a steady force of ${fmt(now.max, 2)}, and the force is smooth for ever.`
      : `With ${fmt(gap, 2)} time units to go, the vortex is ${fmt(lambda, 2)} times narrower than at the start and the force must be ${fmt(now.max, 2)} strong. Near the end the force grows like 1 ÷ (1 − t)^${fmt(rate, 2)}, without limit, so it is not a smooth force and proves nothing. In two dimensions it could not be otherwise: smooth forces keep flat flows smooth.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="The vortex and the force it needs, against distance from the centre."
          series={[
            { points: spin, color: INK.positive, width: 2.5, label: 'vorticity' },
            { points: force, color: INK.dissipation, label: 'force needed (its curl)' },
          ]}
          xDomain={[0, 3]}
          height={280}
          xLabel="distance from the centre"
        />
        <LineChart
          label="Strength of the vortex and of the force against one over the time left, on logarithmic scales."
          series={[
            { points: curves.spin, color: INK.positive, label: 'strongest vorticity' },
            { points: curves.force, color: INK.dissipation, label: 'strongest force (curl)' },
          ]}
          logX
          logY
          xDomain={[1, 1e4]}
          markers={[{ x: 1 / gap, color: INK.highlight, label: 'now' }]}
          height={280}
          xLabel="1 ÷ (time left)"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="How close to the singular moment" value={near} min={0} max={30} displayValue={`1 − t = ${fmt(gap, 2)}`} onValueChange={(v) => setNear(Math.round(v))} />
        <LabeledSlider label="How fast it shrinks: width = (1 − t) to the power γ" value={gamma20} min={0} max={20} displayValue={gamma.toFixed(2)} onValueChange={(v) => setGamma20(Math.round(v))} />
        <LabeledSlider label="Viscosity ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(now.peakVorticity, 2)} label="Strongest vorticity" tone="orange" />
          <DemoStat value={fmt(now.max, 2)} label="Strongest force (curl)" tone="rose" />
          <DemoStat value={fmt(1 / lambda, 2)} label="Width of the vortex" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The vortex is ω = (λ²/π) e<sup>−λ²r²</sup> with λ = (1 − t)<sup>−γ</sup>. A round vortex does not carry itself anywhere, so the curl of the force is exactly ∂ω/∂t − ν∇²ω.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
