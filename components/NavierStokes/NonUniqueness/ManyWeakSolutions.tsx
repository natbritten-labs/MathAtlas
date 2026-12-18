'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { riemannSolution, weakResidual } from '@/lib/navier-stokes/burgers';
import { twoJumpSolution } from '@/lib/navier-stokes/nonuniqueness';
import { LineChart, fmt, type Series } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * One starting step, infinitely many weak solutions of Burgers' equation: the reader picks the
 * middle value. Each passes the weak test; only the fan creates no energy.
 */

const REACH = 5;

/** The corners of a piecewise linear profile at time t. */
function profile(kind: 'fan' | 'jumps', uL: number, uR: number, m: number, t: number): [number, number][] {
  if (kind === 'fan') return [[-REACH, uL], [uL * t, uL], [uR * t, uR], [REACH, uR]];
  const [s1, s2] = twoJumpSolution(uL, uR, m).speeds;
  return [[-REACH, uL], [s1 * t, uL], [s1 * t, m], [s2 * t, m], [s2 * t, uR], [REACH, uR]];
}

export function ManyWeakSolutions() {
  const [kind, setKind] = useState<'fan' | 'jumps'>('jumps');
  const [m10, setM10] = useState(0);
  const [rise10, setRise10] = useState(10);
  const [t10, setT10] = useState(15);
  const uR = rise10 / 10;
  const uL = -uR;
  const m = m10 / 10;
  const t = t10 / 10;
  const two = twoJumpSolution(uL, uR, m);
  const worst = useMemo(() => {
    const u = kind === 'fan' ? riemannSolution(uL, uR, 'entropy') : twoJumpSolution(uL, uR, m).u;
    return Math.max(...[-1.5, 0, 0.8, 1.6].map((x0) => Math.abs(weakResidual(u, { x0, t0: 1.5, a: 1, b: 0.9 }, 140))));
  }, [kind, uL, uR, m]);
  const creation = kind === 'fan' ? 0 : two.creation;
  const series: Series[] = [
    { points: [[-REACH, uL], [0, uL], [0, uR], [REACH, uR]], color: INK.dim, dashed: true, label: 'start' },
    { points: profile('fan', uL, uR, m, t), color: INK.energy, width: kind === 'fan' ? 3 : 1.5, label: 'fan' },
    ...(kind === 'jumps' ? [{ points: profile('jumps', uL, uR, m, t), color: INK.flow, width: 3, label: 'your solution' }] : []),
  ];
  const callout =
    kind === 'fan'
      ? 'The fan spreads the step out smoothly and makes no energy. It is what you get by adding a little viscosity and then letting it go to zero.'
      : `${Math.abs(m) === uR ? 'One jump, standing still at the average of the two sides.' : `Two jumps, moving at ${fmt(two.speeds[0])} and ${fmt(two.speeds[1])}, each the average of its two sides.`} The start is the same as the fan’s and the weak equation holds, yet the jumps create energy from nothing at the rate ${fmt(creation)}. Every middle value gives another solution.`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="The starting step, the fan and the chosen solution at the chosen time."
          series={series}
          xDomain={[-REACH, REACH]}
          yDomain={[-3.2, 3.2]}
          height={(w) => Math.min(320, Math.max(240, w * 0.5))}
          xLabel="position x"
          yLabel="u"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Solution"
          options={[
            { value: 'jumps', label: 'Choose a middle value' },
            { value: 'fan', label: 'The fan' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <LabeledSlider
          label="Middle value m"
          value={m10}
          min={-30}
          max={30}
          displayValue={fmt(m)}
          onValueChange={(v) => {
            setKind('jumps');
            setM10(Math.round(v));
          }}
        />
        <LabeledSlider label="Height of the step (from −h to h)" value={rise10} min={2} max={20} displayValue={fmt(uR)} onValueChange={(v) => setRise10(Math.round(v))} />
        <LabeledSlider label="Time" value={t10} min={0} max={20} displayValue={t.toFixed(1)} onValueChange={(v) => setT10(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={worst < 0.02 ? '≈ 0' : fmt(worst, 2)} label="Worst of four weak tests (should be 0)" tone="emerald" />
          <DemoStat value={creation === 0 ? '0' : `+${fmt(creation)}`} label="Energy created per unit time" tone={creation === 0 ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Equation: ∂u/∂t + ∂(u²/2)/∂x = 0. A jump that rises by r from left to right creates energy at the rate r³/12, and one that falls by r destroys it at that rate.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
