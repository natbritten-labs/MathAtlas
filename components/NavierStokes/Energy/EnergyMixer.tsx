'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { sampleGrid } from '@/lib/navier-stokes/flow2d';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * One unit of energy shared out between eddies of different sizes: the energy stays 1 while the
 * enstrophy, the largest spin and the lifetime change by factors of hundreds.
 */

const SCALES = [1, 2, 4, 8, 16];
const NU = 0.005;
const GRID = 96;
const PRESETS: { label: string; mix: number[] }[] = [
  { label: 'All in large eddies', mix: [10, 0, 0, 0, 0] },
  { label: 'Spread evenly', mix: [5, 5, 5, 5, 5] },
  { label: 'All in small eddies', mix: [0, 0, 0, 0, 10] },
  { label: 'Like turbulence', mix: [10, 6, 4, 2, 1] },
];
/** Directions and phases, so the eddy sizes do not line up. */
const PHASE = [0.3, 1.1, 2.3, 0.7, 1.9];

export function EnergyMixer() {
  const [mix, setMix] = useState<number[]>(PRESETS[3].mix);
  const total = mix.reduce((a, b) => a + b, 0);
  const share = mix.map((m) => (total > 0 ? m / total : 0));
  const enstrophy = share.reduce((s, e, i) => s + e * SCALES[i] ** 2, 0);
  const key = mix.join(',');
  const field = useMemo(() => {
    const sh = key.split(',').map(Number);
    const tot = sh.reduce((a, b) => a + b, 0) || 1;
    // ψ = a (cos kx + cos ky)/k has speed² averaging a², so energy a²/2; its vorticity is a k (cos kx + cos ky).
    return sampleGrid(GRID, (x, y) =>
      sh.reduce((s, e, i) => s + Math.sqrt((2 * e) / tot) * SCALES[i] * (Math.cos(SCALES[i] * x + PHASE[i]) + Math.cos(SCALES[i] * y + 2 * PHASE[i])), 0),
    );
  }, [key]);
  const peak = field.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const energyAt = (t: number) => share.reduce((s, e, i) => s + e * Math.exp(-2 * NU * SCALES[i] ** 2 * t), 0);
  // Half-life by bisection on the decreasing sum of exponentials.
  let half = NaN;
  if (total > 0) {
    let lo = 0;
    let hi = 1e4;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (energyAt(mid) > 0.5) lo = mid;
      else hi = mid;
    }
    half = hi;
  }
  const END = 60;

  const callout =
    total === 0
      ? 'There is no energy to share out. Turn up at least one slider.'
      : `The energy is exactly 1 however you set the sliders. The enstrophy is ${fmt(enstrophy)}, which could be anything from 1 to 256 with these five sizes, and with smaller eddies there is no upper limit. Knowing the energy tells you nothing about how sharp the motion is. At this viscosity half the energy would be gone after ${fmt(half)} time units.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas field={field} nx={GRID} scale={Math.max(2, peak * 0.8)} maxHeight={340} label="Vorticity of the mixture of eddies." />
        <LineChart
          label="Energy left against time as viscosity acts on this mixture."
          series={[{ points: Array.from({ length: 121 }, (_, i) => [(i * END) / 120, energyAt((i * END) / 120)] as [number, number]), color: INK.energy, label: 'energy left' }]}
          xDomain={[0, END]}
          yDomain={[0, 1.05]}
          markers={half < END ? [{ x: half, color: INK.dissipation, label: 'half gone' }] : []}
          height={(w) => Math.min(320, Math.max(220, w * 0.65))}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setMix(p.mix)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        {SCALES.map((k, i) => (
          <LabeledSlider
            key={k}
            label={k === 1 ? 'Eddies as big as the box' : `Eddies 1/${k} of that size`}
            value={mix[i]}
            min={0}
            max={10}
            displayValue={`${(100 * share[i]).toFixed(0)}% of the energy`}
            onValueChange={(v) => setMix((cur) => cur.map((c, j) => (j === i ? Math.round(v) : c)))}
          />
        ))}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={total > 0 ? '1' : '0'} label="Energy" tone="emerald" />
          <DemoStat value={fmt(enstrophy)} label="Enstrophy Σ k²E(k)" tone="amber" />
          <DemoStat value={fmt(peak)} label="Largest vorticity" tone="orange" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each size is a pattern of waves with wavenumber k = 1, 2, 4, 8 or 16. The decay curve is viscosity alone (ν = {NU}), where each size loses energy at the rate
          2νk²; advection would also move energy between sizes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
