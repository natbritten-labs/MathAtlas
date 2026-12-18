'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { concentratedReynolds } from '@/lib/navier-stokes/scaling';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Squeeze a fixed amount of energy into a smaller and smaller ball and compare how fast it is
 * carried about with how fast viscosity smooths it.
 */

const NU = 0.2;

export function ConcentrationGame() {
  const [dim, setDim] = useState<'2' | '3'>('3');
  const [k, setK] = useState(4);
  const d = Number(dim);
  const ell = 2 ** (-k / 2);
  const speed = ell ** (-d / 2);
  const turn = ell / speed;
  const visc = (ell * ell) / NU;
  const re = concentratedReynolds(1, ell, NU, d);
  const ells = Array.from({ length: 41 }, (_, i) => 2 ** (-i / 2));

  const callout =
    d === 2
      ? `In two dimensions the ball of size ${fmt(ell)} turns over in ${fmt(turn)} and is smoothed in ${fmt(visc)}. Both times shrink together, so the ratio stays at ${fmt(re)} at every size. Viscosity is never outpaced, and a flow too weak to win at one scale is too weak at all of them.`
      : `In three dimensions the ball of size ${fmt(ell)} turns over in ${fmt(turn)}, while viscosity needs ${fmt(visc)} to smooth it: the flow is ${fmt(re)} times quicker. Halving the size multiplies that lead by √2. Energy alone does not stop the squeeze, so nothing in the energy identity prevents a singularity.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={240} label="A ball of fluid holding one unit of energy, drawn at its size, with arrows for its speed.">
          {(w, h) => {
            const r = Math.max(2, ell * h * 0.42);
            const glow = Math.min(1, 0.35 + Math.log10(speed) * 0.25);
            return (
              <>
                <circle cx={w / 2} cy={h / 2} r={h * 0.42} fill="none" stroke={INK.grid} strokeDasharray="4 4" />
                <circle cx={w / 2} cy={h / 2} r={r} fill={INK.flow} opacity={glow} />
                {r > 14 &&
                  [0, 1, 2].map((i) => {
                    const a = (i * 2 * Math.PI) / 3;
                    const q = r * 0.65;
                    const x0 = w / 2 + q * Math.cos(a);
                    const y0 = h / 2 + q * Math.sin(a);
                    const x1 = w / 2 + q * Math.cos(a + 1.5);
                    const y1 = h / 2 + q * Math.sin(a + 1.5);
                    return <path key={i} d={`M ${x0} ${y0} A ${q} ${q} 0 0 1 ${x1} ${y1}`} stroke={INK.background} strokeWidth={2} fill="none" />;
                  })}
                <text x={8} y={16} fontSize={12} fill={INK.text}>
                  size {fmt(ell)}, speed {fmt(speed)}
                </text>
                <text x={8} y={h - 8} fontSize={11} fill={INK.dim}>
                  dashed: where it began
                </text>
              </>
            );
          }}
        </PixelSvg>
        <LineChart
          label="Reynolds number of the ball against its size, in two and three dimensions."
          series={[
            { points: ells.map((l) => [1 / l, concentratedReynolds(1, l, NU, 3)] as [number, number]), color: INK.dissipation, width: d === 3 ? 3 : 1.5, label: '3D' },
            { points: ells.map((l) => [1 / l, concentratedReynolds(1, l, NU, 2)] as [number, number]), color: INK.energy, width: d === 2 ? 3 : 1.5, label: '2D' },
            { points: [[1 / ell, re]], color: INK.highlight, dots: true, line: false, label: 'you' },
          ]}
          logX
          logY
          xDomain={[1, 2 ** 20]}
          yDomain={[1, 1e4]}
          height={240}
          xLabel="squeezed by a factor"
          yLabel="Reynolds number Uℓ/ν"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Dimension"
          options={[
            { value: '2', label: 'Two dimensions' },
            { value: '3', label: 'Three dimensions' },
          ]}
          value={dim}
          onValueChange={setDim}
        />
        <LabeledSlider label="Squeeze the ball" value={k} min={0} max={40} displayValue={`size ${fmt(ell)}`} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(turn)} label="Time to turn over, ℓ/U" tone="orange" />
          <DemoStat value={fmt(visc)} label="Time for viscosity to act, ℓ²/ν" tone="blue" />
          <DemoStat value={fmt(re)} label="Ratio: the Reynolds number" tone={d === 3 ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Order-of-magnitude reasoning, with numerical factors dropped: energy U²ℓᵈ = 1 gives the speed U = ℓ<sup>−d/2</sup>, and ν = {NU}. It shows what energy fails to
          forbid, not that a real flow would do it: squeezing fluid without losing energy needs the rest of the flow to cooperate.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
