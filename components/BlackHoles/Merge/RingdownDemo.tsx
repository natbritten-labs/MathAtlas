'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { finalSpinEstimate, horizonAreaKm2, ringdown } from '@/lib/black-holes/inspiral';
import { trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, drawAxes, drawCurve, fmt, label, makePlot, useCanvas } from '../shared/kit';

/**
 * After the merger the new hole rings like a struck bell, at a frequency and damping time set only by
 * its mass and spin. Its horizon must also be larger than the two it came from (Hawking's area
 * theorem), which limits how much energy the waves can carry away.
 */

export function RingdownDemo() {
  const [m1, setM1] = useState(36);
  const [m2, setM2] = useState(29);
  const [radiated, setRadiated] = useState(3);
  const total = m1 + m2;
  const chi = finalSpinEstimate(m1, m2);
  const final = total - radiated;
  const ring = ringdown(final, chi);
  const before = horizonAreaKm2(m1, 0) + horizonAreaKm2(m2, 0);
  const after = horizonAreaKm2(final, chi);
  // The most that could be radiated: the final area equal to the initial.
  const maxRadiated = total - Math.sqrt(before / horizonAreaKm2(1, chi));
  const ok = after >= before;

  const ref = useCanvas(
    (ctx, width, height) => {
      const tMax = Math.max(2, Math.ceil(8 * ring.tau * 1000));
      const step = tMax <= 10 ? 2 : tMax <= 25 ? 5 : tMax <= 60 ? 10 : 20;
      const ticks = Array.from({ length: Math.floor(tMax / step) + 1 }, (_, k) => k * step);
      const plot = makePlot(width, height, [0, tMax], [-1.1, 1.1], { left: 40, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, ticks, [-1, 0, 1], { xLabel: 'ms after the peak', yLabel: 'strain', fmtX: (v) => fmt(v, 0) });
      const pts: [number, number][] = [];
      const env: [number, number][] = [];
      for (let k = 0; k <= 600; k++) {
        const t = (k / 600) * tMax;
        const e = Math.exp(-t / (ring.tau * 1000));
        pts.push([t, e * Math.cos(2 * Math.PI * ring.f * (t / 1000))]);
        env.push([t, e]);
      }
      drawCurve(ctx, plot, env, INK.muted, 1, [3, 4]);
      drawCurve(ctx, plot, pts, INK.gr, 2);
      label(ctx, `τ = ${fmt(ring.tau * 1000, 2)} ms`, plot.x(ring.tau * 1000) + 4, plot.y(Math.exp(-1)) - 6, INK.dim);
    },
    [ring.f, ring.tau],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[220px] w-full" role="img" aria-label={`Ringdown at ${fmt(ring.f, 0)} hertz with damping time ${fmt(ring.tau * 1000, 2)} milliseconds`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="First hole" value={m1} displayValue={`${fmt(m1, 1)} M☉`} min={5} max={100} step={0.1} onValueChange={setM1} />
        <LabeledSlider label="Second hole" value={m2} displayValue={`${fmt(m2, 1)} M☉`} min={5} max={100} step={0.1} onValueChange={setM2} />
        <LabeledSlider label="Energy radiated" value={radiated} displayValue={`${fmt(radiated, 1)} M☉c² (${fmt((radiated / total) * 100, 1)}%)`} min={0} max={0.35 * total} step={0.1} onValueChange={setRadiated} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setM1(36), setM2(29), setRadiated(3))}>GW150914</ActionButton>
          <ActionButton onClick={() => (setM1(33.6), setM2(32.2), setRadiated(Math.round(0.046 * (33.6 + 32.2) * 10) / 10))}>GW250114</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(chi, 2)} label="final spin, estimated" />
          <DemoStat value={`${fmt(ring.f, 0)} Hz`} label="ringdown frequency" tone="teal" />
          <DemoStat value={`${trim(before)} km²`} label="horizon area before" />
          <DemoStat value={`${trim(after)} km²`} label="horizon area after" tone={ok ? 'emerald' : 'rose'} alarming={!ok} />
        </div>
        <DemoCallout>
          {ok ? (
            <>
              The merged hole of {fmt(final, 1)} M☉ has a horizon {fmt((after / before - 1) * 100, 0)}% larger than the two before it, though it weighs less. Hawking’s area theorem allows the waves to carry away at
              most {fmt(maxRadiated, 1)} M☉c² here, {fmt((maxRadiated / total) * 100, 0)}% of the total; real mergers of this kind radiate about 5%.
            </>
          ) : (
            <>
              Radiating {fmt(radiated, 1)} M☉c² would leave a horizon smaller than the two it came from, which Hawking’s area theorem forbids. No merger can do this. Bring the radiated energy below{' '}
              {fmt(maxRadiated, 1)} M☉c².
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>ringdown of the dominant mode</Key>
          <Key colour={INK.muted} dashed>
            its decaying envelope
          </Key>
        </Legend>
        <DemoNote>
          The parents are taken as non-spinning. Final spin from the estimate of Buonanno, Kidder and Lehner (2008); ringdown frequency and damping from the fits of Berti, Cardoso and Will (2006). Areas
          8π(GM/c²)²(1 + √(1 − χ²)). GW150914: 36 + 29 → 62 M☉ (Abbott et al. 2016). GW250114: 33.6 + 32.2 M☉ with little spin; the LIGO–Virgo–KAGRA analysis found the area grew from about 240,000
          to about 400,000 km², the strongest test of the theorem yet (Phys. Rev. Lett. 135, 2025). Its radiated energy here is set to 4.6%, like GW150914, as an illustration.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
