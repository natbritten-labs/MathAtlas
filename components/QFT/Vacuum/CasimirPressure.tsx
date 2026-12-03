'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ATMOSPHERE_PA, C_SI, HBAR_SI, casimirPressure } from '@/lib/qft/vacuum';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { CasimirHeading } from './CasimirHeading';
import { sig, verticalMarker } from './plot';

/**
 * Casimir's pressure between two perfect mirrors in three dimensions,
 * π²ħc/(240 d⁴), in everyday units.
 */

const MARGIN = { left: 64, right: 14, top: 26, bottom: 40 };
const PREFIXES: Array<[number, string]> = [
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'µ'],
  [1e-9, 'n'],
  [1e-12, 'p'],
];

function withPrefix(value: number, unit: string, digits = 3): string {
  const [scale, prefix] = PREFIXES.find(([s]) => Math.abs(value) >= s) ?? PREFIXES[PREFIXES.length - 1];
  return `${Number((value / scale).toPrecision(digits))} ${prefix}${unit}`;
}

export function CasimirPressure() {
  /** log₁₀ of the separation in metres. */
  const [logD, setLogD] = useState(-6);
  const d = 10 ** logD;
  const pressure = casimirPressure(d);
  const atmospheres = pressure / ATMOSPHERE_PA;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-8, -5], [-7.6, 6.4], MARGIN);
      drawAxes(ctx, plot, [-8, -7, -6, -5], [-6, -3, 0, 3, 6], {
        xLabel: 'separation d between the mirrors',
        yLabel: 'pressure',
        fmtX: (v) => ['10 nm', '100 nm', '1 µm', '10 µm'][v + 8],
        fmtY: (v) => ({ '-6': '1 µPa', '-3': '1 mPa', '0': '1 Pa', '3': '1 kPa', '6': '1 MPa' })[String(v)] ?? '',
      });
      const atm = Math.log10(ATMOSPHERE_PA);
      drawCurve(ctx, plot, [[-8, atm], [-5, atm]], INK.dim, 1.25, [5, 4]);
      label(ctx, 'one atmosphere', plot.left + plot.width - 6, plot.y(atm) - 10, INK.dim, 'right');
      drawCurve(
        ctx,
        plot,
        [-8, -5].map((x) => [x, Math.log10(casimirPressure(10 ** x))] as [number, number]),
        INK.exact,
        2.5,
      );
      verticalMarker(ctx, plot, logD, INK.accent, []);
      disc(ctx, plot.x(logD), plot.y(Math.log10(pressure)), 5, INK.exact);
      label(ctx, 'π^2 ħc/(240 d^4), perfect mirrors', plot.left + 2, plot.top - 13, INK.exact);
    },
    [logD, pressure],
  );

  return (
    <>
      <CasimirHeading step="4" title="The real thing">
        In three dimensions, for the electromagnetic field between two perfectly reflecting plates, the same
        calculation gives an attractive pressure π<sup>2</sup>ħc/(240 d<sup>4</sup>). Slide the separation to see it
        in pascals.
      </CasimirHeading>
      <canvas
        ref={ref}
        className="h-[240px] w-full"
        style={{ background: INK.background }}
        role="img"
        aria-label={`Casimir pressure against plate separation on logarithmic axes. At ${withPrefix(d, 'm')} it is ${withPrefix(pressure, 'Pa')}.`}
      />
      <DemoControls>
        <LabeledSlider
          label="Separation d (logarithmic, 10 nm to 10 µm)"
          value={logD}
          displayValue={`d = ${withPrefix(d, 'm')}`}
          min={-8}
          max={-5}
          step={0.01}
          onValueChange={setLogD}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withPrefix(d, 'm')} label="separation of the mirrors" />
          <DemoStat value={withPrefix(pressure, 'Pa')} label="Casimir pressure pulling them together" tone="emerald" />
          <DemoStat value={sig(atmospheres, 3)} label="as a fraction of atmospheric pressure" tone="emerald" />
          <DemoStat value={withPrefix(pressure * 1e-4, 'N')} label="force on plates 1 cm × 1 cm" tone="emerald" />
        </div>
        <DemoCallout tone="violet">
          {atmospheres >= 1
            ? 'At this separation the ideal formula exceeds the pressure of the air around you. Real metals stop behaving as perfect mirrors at such distances, and the true force is smaller.'
            : `The pressure falls as the fourth power of the distance: halve d and it grows sixteenfold. At this separation it is ${sig(1 / atmospheres, 2)} times weaker than atmospheric pressure. The force was first measured precisely in the late 1990s.`}
        </DemoCallout>
        <DemoNote>
          SI units, with ħ = {sig(HBAR_SI, 4)} J s and c = {C_SI.toLocaleString('en-US')} m/s, so ħc ={' '}
          {sig(HBAR_SI * C_SI, 4)} J m. One atmosphere is {ATMOSPHERE_PA.toLocaleString('en-US')} Pa. This is Casimir’s
          1948 formula for ideal mirrors at zero temperature; real plates have finite conductivity, roughness and a
          temperature, and the finite conductivity matters most at the short end of the range.
        </DemoNote>
      </DemoControls>
    </>
  );
}
