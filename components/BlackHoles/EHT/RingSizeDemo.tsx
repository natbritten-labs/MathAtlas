'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { EHT_RINGS } from '@/lib/black-holes/data/eht-rings';
import { MICROARCSEC, WAVELENGTH, massAngle, ringFirstNull, ringVisibility } from '@/lib/black-holes/eht';
import { sci } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, drawAxes, drawCurve, fmt, label, makePlot, useCanvas } from '../shared/kit';

/**
 * Why the ring is the size it is. A black hole's shadow has diameter 2√27 GM/c², so its angular
 * size is set by mass over distance. A thin ring of diameter d has visibility J₀(πdρ) at baseline ρ
 * (in wavelengths), with its first null at 2.405/(πd): the EHT's baselines reach past it. Choose a
 * mass and compare the predicted shadow with the measured ring.
 */

const SRC = [
  { value: 0, label: 'M87*' },
  { value: 1, label: 'Sgr A*' },
] as const;
const RHO_MAX = 10e9;
const EARTH = (2 * 6.371e6) / WAVELENGTH;

export function RingSizeDemo() {
  const [which, setWhich] = useState<0 | 1>(0);
  const ringData = EHT_RINGS[which];
  const [logM, setLogM] = useState(Math.log10(EHT_RINGS[0].mass));
  const M = 10 ** logM;
  const predicted = (2 * Math.sqrt(27) * massAngle(M, ringData.distancePc)) / MICROARCSEC;
  const measured = ringData.diameterMicroarcsec;
  const perSolar = (2 * Math.sqrt(27) * massAngle(1, ringData.distancePc)) / MICROARCSEC;
  const massFromRing = measured / perSolar;
  const nullPred = ringFirstNull(predicted * MICROARCSEC);
  const nullMeas = ringFirstNull(measured * MICROARCSEC);
  const range = which === 0 ? [8.5, 10.5] : [5.5, 7.5];

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, RHO_MAX / 1e9], [0, 1], { left: 46, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'baseline (billions of wavelengths)', yLabel: '|visibility|', fmtY: (v) => fmt(v, 2) });
      drawCurve(ctx, plot, [[EARTH / 1e9, 0], [EARTH / 1e9, 1]], INK.muted, 1, [4, 4]);
      label(ctx, 'Earth', plot.x(EARTH / 1e9) - 4, plot.top + 10, INK.dim, 'right');
      const curve = (d: number) => Array.from({ length: 401 }, (_, k) => [(k / 400) * (RHO_MAX / 1e9), Math.abs(ringVisibility(d * MICROARCSEC, (k / 400) * RHO_MAX))] as [number, number]);
      drawCurve(ctx, plot, curve(measured), INK.data, 1.8, [6, 4]);
      drawCurve(ctx, plot, curve(predicted), INK.gr, 2.4);
    },
    [measured, predicted],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[280px] w-full"
          role="img"
          aria-label={`Visibility amplitude of a ring against baseline: predicted ring ${fmt(predicted, 1)} microarcseconds, measured ${measured}`}
        />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Black hole"
          options={SRC}
          value={which}
          onValueChange={(v) => {
            setWhich(v);
            setLogM(Math.log10(EHT_RINGS[v].mass));
          }}
        />
        <LabeledSlider label="Mass" value={logM} displayValue={`${sci(M, 3)} M☉`} min={range[0]} max={range[1]} step={0.001} onValueChange={setLogM} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLogM(Math.log10(massFromRing))}>Weigh it from its ring</ActionButton>
          <ActionButton onClick={() => setLogM(Math.log10(ringData.mass))}>{which === 0 ? 'EHT mass' : 'Mass from stellar orbits'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(predicted, 1)} µas`} label="shadow diameter 2√27 GM/(c²D)" tone="teal" />
          <DemoStat value={`${measured} ± ${ringData.error} µas`} label="ring measured by the EHT" tone="rose" />
          <DemoStat value={`${fmt(nullPred / 1e9, 2)} Gλ`} label="first null, predicted" />
          <DemoStat value={`${fmt((nullMeas * WAVELENGTH) / 1000, 0)} km`} label="baseline for the measured null" />
        </div>
        <DemoCallout>
          {Math.abs(predicted / measured - 1) < ringData.error / measured ? (
            <>
              A mass of {sci(M, 2)} M☉ at {ringData.distancePc > 1e6 ? `${fmt(ringData.distancePc / 1e6, 1)} Mpc` : `${fmt(ringData.distancePc / 1e3, 2)} kpc`} predicts a shadow of {fmt(predicted, 1)} µas, within the measured {measured} ± {ringData.error} µas.{' '}
              {which === 1
                ? 'For Sgr A* the mass comes independently from the orbits of stars like S2, so the ring is a test of general relativity, and it passes.'
                : 'For M87* the EHT turned this round and weighed the hole from its ring, calibrating the small gap between the bright ring and the shadow’s edge with simulations.'}
            </>
          ) : (
            <>
              At {sci(M, 2)} M☉ the predicted shadow is {fmt(predicted, 1)} µas, {predicted > measured ? 'larger' : 'smaller'} than the ring. The teal curve’s first dip moves {predicted > measured ? 'in' : 'out'}{' '}
              with the size; match it to the rose curve.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>thin ring the size of the predicted shadow</Key>
          <Key colour={INK.data} dashed>
            thin ring the size of the measured ring
          </Key>
          <Key colour={INK.muted} dashed>
            the Earth’s diameter
          </Key>
        </Legend>
        <DemoNote>
          Measured rings: M87* {EHT_RINGS[0].diameterMicroarcsec} ± {EHT_RINGS[0].error} µas (EHT, published {EHT_RINGS[0].published}); Sgr A* {EHT_RINGS[1].diameterMicroarcsec} ±{' '}
          {EHT_RINGS[1].error} µas (EHT, {EHT_RINGS[1].published}). Comparison masses: {EHT_RINGS[0].massSource}; {EHT_RINGS[1].massSource}. A thin ring’s visibility is J₀(πdρ); real rings have width, which
          damps the curve at long baselines.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
