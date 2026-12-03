'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { K_B } from '@/lib/thermo/constants';
import { ATOMS, COLD_LADDER, inEv, peakWavelength, thermalWavelength } from '@/lib/thermo/quantum-gases';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { kelvin, metric } from './shared';

/** Temperatures from the Sun's core to the coldest atoms, on one logarithmic scale. */

const HI = 8;
const LO = -11.6;

export function LadderPanel() {
  const [u, setU] = useState(Math.log10(170e-9));
  const T = 10 ** u;
  const near = COLD_LADDER.reduce((a, b) => (Math.abs(Math.log10(b.kelvin) - u) < Math.abs(Math.log10(a.kelvin) - u) ? b : a));
  const close = Math.abs(Math.log10(near.kelvin) - u) < 0.35;
  const yOf = (h: number, v: number) => 16 + ((HI - v) / (HI - LO)) * (h - 32);

  const ref = useCanvas(
    (ctx, w, h) => {
      const x = Math.min(92, w * 0.24);
      for (let y = 16; y < h - 16; y++) {
        const v = HI - ((y - 16) / (h - 32)) * (HI - LO);
        const f = (v - LO) / (HI - LO);
        ctx.fillStyle = `hsl(${Math.round(250 - 250 * f)}, 80%, ${Math.round(28 + 34 * f)}%)`;
        ctx.fillRect(x - 7, y, 14, 1.2);
      }
      for (let v = -11; v <= 8; v++) {
        line(ctx, x - 12, yOf(h, v), x - 7, yOf(h, v), INK.axis);
        if (v % 2 !== 0) continue;
        label(ctx, `${power(v)} K`, x - 15, yOf(h, v), INK.dim, 'right', SMALL);
      }
      // Names, pushed apart where they crowd.
      let last = -Infinity;
      COLD_LADDER.forEach((r) => {
        const y = yOf(h, Math.log10(r.kelvin));
        const at = Math.max(y, last + 16);
        last = at;
        const on = r === near && close;
        line(ctx, x + 7, y, x + 24, at, on ? INK.accent : INK.axis, on ? 2 : 1);
        label(ctx, `${r.name}, ${kelvin(r.kelvin)}`, x + 28, at, on ? INK.accent : INK.text, 'left', SMALL);
      });
      disc(ctx, x, yOf(h, u), 8, INK.accent);
    },
    [u],
  );
  const drag = useDrag((_, y) => {
    const el = ref.current;
    if (el) setU(clamp(HI - ((y - 16) / (el.clientHeight - 32)) * (HI - LO), LO, HI));
  });

  return (
    <div>
      <canvas
        ref={ref}
        style={{ background: INK.background }}
        className="h-[440px] w-full cursor-ns-resize touch-none"
        role="img"
        aria-label="A logarithmic ladder of temperatures from the core of the Sun to the coldest atoms. Drag the marker."
        {...drag}
      />
      <DemoControls>
        <LabeledSlider label="Temperature (or drag the marker)" value={u} displayValue={kelvin(T)} min={LO} max={HI} step={0.02} onValueChange={setU} tone="rose" />
        <div className="flex flex-wrap items-center gap-2">
          {COLD_LADDER.filter((_, i) => i !== 1 && i !== 6).map((r) => (
            <ActionButton key={r.name} onClick={() => setU(Math.log10(r.kelvin))}>
              {r.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={metric(inEv(K_B * T), 'eV')} label="kT" tone="orange" />
          <DemoStat value={metric(peakWavelength(T), 'm')} label="peak of its thermal light" tone="rose" />
          <DemoStat value={metric(Math.sqrt((3 * K_B * T) / ATOMS.rubidium), 'm/s')} label="typical speed of a rubidium atom" />
          <DemoStat value={metric(thermalWavelength(ATOMS.rubidium, T), 'm')} label="its thermal wavelength" tone="amber" />
        </div>
        <DemoCallout>{close ? `${near.name}: ${near.note}` : 'Drag to a named mark. Each step of the scale is a factor of ten, and there are more steps below room temperature than above it: there is no bottom rung, because absolute zero is never reached.'}</DemoCallout>
        <DemoNote>
          Measured or estimated temperatures from published sources, rounded; the readouts are formulas, carried on past where they would describe anything real (no atom keeps its electrons at the Sun’s core). The coldest entries are effective temperatures: they give the spread of speeds left after the cloud was
          allowed to expand. Laser cooling and evaporation did the rest of the work.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
