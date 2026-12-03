'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SI, blackHole, massAtTemperature, massWithLifetime } from '@/lib/qft/bogoliubov';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { sig } from '../Vacuum/plot';
import { Legend, PanelHeading, powerOfTen } from './shared';

/** Hawking's formulas for a Schwarzschild black hole, in SI units, from constants in the library. */

const LOG_MIN = -8;
const LOG_MAX = Math.log10(1e10 * SI.solarMass);
const COLD_MASS = massAtTemperature(SI.cmbTemperature);
const ENDING_MASS = massWithLifetime(SI.ageOfUniverseYears);

const PRESETS: Array<{ id: string; name: string; mass: number }> = [
  { id: 'mountain', name: 'A mountain, 10¹² kg', mass: 1e12 },
  { id: 'moon', name: 'The Moon’s mass', mass: SI.moonMass },
  { id: 'sun', name: 'One solar mass', mass: SI.solarMass },
  { id: 'sgr', name: 'Sagittarius A*', mass: 4.3e6 * SI.solarMass },
];

function duration(seconds: number): string {
  const years = seconds / SI.year;
  if (years >= 1) return `${sig(years, 2)} years`;
  if (seconds >= 86400) return `${sig(seconds / 86400, 2)} days`;
  return `${sig(seconds, 2)} s`;
}

function length(metres: number): string {
  if (metres >= 9.4607e15) return `${sig(metres / 9.4607e15, 3)} light-years`;
  if (metres >= 1e3 && metres < 1e12) return `${sig(metres / 1e3, 3)} km`;
  return `${sig(metres, 3)} m`;
}

export function HawkingCalculator() {
  const [logMass, setLogMass] = useState(Math.log10(SI.solarMass));
  const [presetId, setPresetId] = useState<string | null>('sun');

  const preset = PRESETS.find((p) => p.id === presetId) ?? null;
  const mass = preset ? preset.mass : 10 ** logMass;
  const hole = blackHole(mass);
  const colder = hole.temperature < SI.cmbTemperature;
  const lifetimeRatio = hole.lifetimeYears / SI.ageOfUniverseYears;

  const ref = useCanvas(
    (ctx, width, height) => {
      const tOf = (lm: number) => Math.log10(blackHole(10 ** lm).temperature);
      const plot = makePlot(width, height, [LOG_MIN, LOG_MAX], [-20, 34], { left: 56, right: 14, top: 12, bottom: 38 });
      const cmb = Math.log10(SI.cmbTemperature);
      const cold = Math.log10(COLD_MASS);
      // Colder than the sky: absorbing more than it emits.
      ctx.fillStyle = 'rgba(45, 212, 191, 0.09)';
      ctx.fillRect(plot.x(cold), plot.top, plot.left + plot.width - plot.x(cold), plot.height);
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], [-20, -10, 0, 10, 20, 30], {
        xLabel: 'mass of the black hole (kg)',
        fmtX: (v) => (v === 0 ? '1' : powerOfTen(v)),
        fmtY: (v) => (v === 0 ? '1 K' : powerOfTen(v)),
      });
      drawCurve(ctx, plot, [[LOG_MIN, cmb], [LOG_MAX, cmb]], INK.ir, 1.5, [5, 4]);
      label(ctx, 'microwave background, 2.725 K', plot.left + 6, plot.y(cmb) + 11, INK.ir);
      drawCurve(ctx, plot, [[LOG_MIN, tOf(LOG_MIN)], [LOG_MAX, tOf(LOG_MAX)]], INK.exact, 2);
      for (const p of PRESETS) disc(ctx, plot.x(Math.log10(p.mass)), plot.y(tOf(Math.log10(p.mass))), 3, INK.muted);
      disc(ctx, plot.x(Math.log10(mass)), plot.y(Math.log10(hole.temperature)), 5.5, INK.accent);
      label(ctx, 'colder than the sky: growing', plot.left + plot.width - 6, plot.top + 10, INK.ir, 'right');
      label(ctx, 'Hawking temperature', plot.left + 6, plot.top + 10, INK.exact);
    },
    [mass, hole.temperature],
  );

  return (
    <>
      <PanelHeading step="2" title="The real formulas, as a calculator">
        The mirror’s κ becomes the surface gravity of the horizon, and the temperature follows from the mass alone.
        Slide the mass from a speck of dust to ten billion Suns.
      </PanelHeading>
      <canvas
        ref={ref}
        className="block h-[240px] w-full"
        role="img"
        aria-label="Hawking temperature against black-hole mass on logarithmic axes, with the microwave background marked"
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              primary={p.id === presetId}
              onClick={() => {
                setPresetId(p.id);
                setLogMass(Math.log10(p.mass));
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider
          label="Mass (logarithmic)"
          value={logMass}
          min={LOG_MIN}
          max={LOG_MAX}
          step={0.05}
          displayValue={`${sig(mass, 3)} kg = ${sig(mass / SI.solarMass, 3)} solar masses`}
          onValueChange={(v) => {
            setPresetId(null);
            setLogMass(v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${sig(hole.temperature, 3)} K`} label="Hawking temperature ħc³/(8πGMk_B)" tone="emerald" />
          <DemoStat value={length(hole.radius)} label="horizon radius 2GM/c²" />
          <DemoStat value={length(hole.peakWavelength)} label="peak wavelength of a black body that warm" />
          <DemoStat value={`${sig(hole.power, 3)} W`} label="power radiated ħc⁶/(15360πG²M²)" tone="amber" />
          <DemoStat value={duration(hole.lifetimeSeconds)} label="time to evaporate 5120πG²M³/(ħc⁴)" tone="amber" />
          <DemoStat value={`${sig(hole.entropy, 3)} k_B`} label="entropy: horizon area over four Planck areas" tone="violet" />
        </div>
        <DemoCallout tone={colder ? 'teal' : 'amber'}>
          {colder ? (
            <>
              <strong>Colder than the sky.</strong> At {sig(hole.temperature, 2)} K this black hole is colder than the
              2.725 K microwave background, so it absorbs more radiation than it emits and is growing, not
              evaporating. That is true of every black hole heavier than {sig(COLD_MASS, 2)} kg, a little less than
              the Moon’s {sig(SI.moonMass, 2)} kg, and so of every black hole astronomers have found.
            </>
          ) : (
            <>
              <strong>Hotter than the sky.</strong> A black hole this light would lose mass, heat up as it shrank, and
              radiate faster still. Left alone it would last {duration(hole.lifetimeSeconds)},{' '}
              {lifetimeRatio >= 1
                ? `${sig(lifetimeRatio, 2)} times the present age of the universe`
                : 'less than the present age of the universe'}
              . No black hole this small is known to exist.
            </>
          )}{' '}
          {presetId === 'mountain' && (
            <>
              For 10¹² kg the photons-only formula gives {sig(hole.lifetimeYears, 2)} years; the mass that would be
              finishing its evaporation today is {sig(ENDING_MASS, 2)} kg on the same assumption.
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.exact, label: 'Hawking temperature, proportional to 1/M' },
            { colour: INK.ir, label: 'cosmic microwave background', dashed: true },
            { colour: INK.accent, label: 'the mass selected' },
          ]}
        />
        <DemoNote>
          SI units, computed from ħ, c, G and k<sub>B</sub> with one solar mass = 1.988 × 10³⁰ kg and a year of 3.156 ×
          10⁷ s. For a non-rotating, uncharged black hole. Power and lifetime treat the hole as a perfect black body of
          the horizon’s area emitting photons only into empty space, with nothing falling in; greybody factors and other
          particle species change both by factors of order one, and far more once the hole is hot enough to emit
          massive particles. The peak wavelength uses Wien’s law. The slider’s lower end is near the Planck mass, 2.2 ×
          10⁻⁸ kg, where these formulas are not expected to hold.
        </DemoNote>
      </DemoControls>
    </>
  );
}
