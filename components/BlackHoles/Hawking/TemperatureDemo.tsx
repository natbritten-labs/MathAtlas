'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CMB_TEMPERATURE, MASS_AT_CMB_TEMPERATURE, MASS_EVAPORATING_NOW, entropyInKB, evaporationTime, hawkingTemperature, peakWavelength } from '@/lib/black-holes/hawking';
import { M_EARTH, M_SUN, formatDuration, formatLength, schwarzschildRadius, sci, trim } from '@/lib/black-holes/units';
import { EHT_RINGS } from '@/lib/black-holes/data/eht-rings';
import { CanvasBox, INK, Key, Legend, decades, disc, drawAxes, drawCurve, label, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * Hawking temperature, entropy and photon-only lifetime against mass, on log scales from a
 * mountain-sized hole to a supermassive one. The CMB line marks where a hole is as hot as the sky.
 */

const LO = 8;
const HI = 41;
const SGR = EHT_RINGS.find((r) => r.name === 'Sgr A*')!;

const MARKS: { name: string; kg: number }[] = [
  { name: 'evaporating now', kg: MASS_EVAPORATING_NOW },
  { name: 'Earth', kg: M_EARTH },
  { name: 'Sun', kg: M_SUN },
  { name: 'Sgr A*', kg: SGR.mass * M_SUN },
];

/** The band a blackbody peak wavelength falls in. */
function band(lambda: number): string {
  if (lambda < 1e-11) return 'gamma rays';
  if (lambda < 1e-8) return 'X-rays';
  if (lambda < 3.8e-7) return 'ultraviolet';
  if (lambda < 7.5e-7) return 'visible light';
  if (lambda < 1e-3) return 'infrared';
  return 'radio waves';
}

export function TemperatureDemo() {
  const [logM, setLogM] = useState(Math.log10(M_SUN));
  const m = 10 ** logM;
  const T = hawkingTemperature(m);
  const S = entropyInKB(m);
  const life = evaporationTime(m);
  const lambda = peakWavelength(m);
  const hotter = T > CMB_TEMPERATURE;

  const ref = useCanvas(
    (ctx, width, height) => {
      const yLo = Math.floor(Math.log10(hawkingTemperature(10 ** HI)));
      const yHi = Math.ceil(Math.log10(hawkingTemperature(10 ** LO)));
      const plot = makePlot(width, height, [LO, HI], [yLo, yHi], { left: 58, right: 14, top: 16, bottom: 40 });
      drawAxes(ctx, plot, decades(10 ** LO, 10 ** HI, width < 500 ? 8 : 4), decades(10 ** yLo, 10 ** yHi, 4), {
        xLabel: 'mass (kg)',
        yLabel: 'temperature (K)',
        fmtX: pow10,
        fmtY: pow10,
      });
      const cmb = Math.log10(CMB_TEMPERATURE);
      drawCurve(ctx, plot, [[LO, cmb], [HI, cmb]], INK.data, 1.4, [6, 4]);
      label(ctx, 'microwave background', plot.left + plot.width - 4, plot.y(cmb) - 6, INK.data, 'right');
      const pts: [number, number][] = [];
      for (let x = LO; x <= HI + 1e-9; x += 0.25) pts.push([x, Math.log10(hawkingTemperature(10 ** x))]);
      drawCurve(ctx, plot, pts, INK.light, 2.4);
      for (const mark of MARKS) {
        const x = Math.log10(mark.kg);
        const y = Math.log10(hawkingTemperature(mark.kg));
        disc(ctx, plot.x(x), plot.y(y), 3.5, INK.dim);
        label(ctx, mark.name, plot.x(x) + 6, plot.y(y) - 6, INK.dim);
      }
      disc(ctx, plot.x(logM), plot.y(Math.log10(T)), 6, INK.light);
    },
    [logM],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label={`A black hole of ${sci(m, 2)} kilograms has a Hawking temperature of ${sci(T, 2)} kelvin`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Mass" aria-label="Mass of the black hole, as a power of ten in kilograms" value={logM} displayValue={`${sci(m, 2)} kg`} min={LO} max={HI} step={0.01} onValueChange={setLogM} />
        <div className="flex flex-wrap gap-2">
          {MARKS.map((mark) => (
            <ActionButton key={mark.name} onClick={() => setLogM(Math.log10(mark.kg))}>
              {mark.name === 'evaporating now' ? 'Lasts the age of the universe' : `Mass of ${mark.name}`}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setLogM(Math.log10(MASS_AT_CMB_TEMPERATURE))}>As hot as the sky</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(T, 3)} K`} label="Hawking temperature" tone="amber" />
          <DemoStat value={sci(S, 3)} label={<>entropy, in units of k<sub>B</sub></>} tone="teal" />
          <DemoStat className="col-span-2 sm:col-span-1" value={formatLength(schwarzschildRadius(m))} label="horizon radius" />
          <DemoStat className="col-span-2 sm:col-span-1" value={formatDuration(life)} label="lifetime, photons only" />
        </div>
        <DemoCallout>
          {hotter ? (
            <>
              At {sci(T, 2)} K this hole is hotter than the microwave background, so it loses more than it absorbs. Its radiation peaks in {band(lambda)}, at a wavelength of about{' '}
              {formatLength(lambda)}: {trim(lambda / schwarzschildRadius(m))} times its own horizon radius, whatever the mass.
            </>
          ) : (
            <>
              At {sci(T, 2)} K this hole is {trim(CMB_TEMPERATURE / T)} times colder than the microwave background. Today it absorbs more radiation than it emits and grows; it can start to evaporate
              only once the universe has cooled below {sci(T, 2)} K.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.light}>
            T = ħc³/(8πGMk<sub>B</sub>)
          </Key>
          <Key colour={INK.data} dashed>
            cosmic microwave background, {CMB_TEMPERATURE} K
          </Key>
        </Legend>
        <DemoNote>
          Temperature falls as 1/M, entropy grows as M², and the lifetime grows as M³. The lifetime treats the hole as a blackbody emitting only photons; counting every particle it can emit, and the
          way curved space filters the spectrum, shortens it by a factor of a few to tens (Page, 1976).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
