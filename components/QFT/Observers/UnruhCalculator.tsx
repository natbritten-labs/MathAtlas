'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SI, circularProperAcceleration, laserFieldAcceleration, unruhTemperatureSI } from '@/lib/qft/bogoliubov';
import { sig } from '../Vacuum/plot';
import { PanelHeading } from './shared';

/** The Unruh temperature in everyday units, with presets computed from stated assumptions. */

const LHC_ENERGY_GEV = 6800;
const LHC_RADIUS = 4300;
const LASER_INTENSITY = 1e26; // W/m², i.e. 10²² W/cm²

const lhcGamma = LHC_ENERGY_GEV / SI.protonRestEnergyGeV;

interface Preset {
  id: string;
  name: string;
  acceleration: number;
  detail: string;
}

const PRESETS: Preset[] = [
  {
    id: 'earth',
    name: 'Earth’s gravity',
    acceleration: SI.earthGravity,
    detail: 'Standing on the ground you accelerate upwards at 9.81 m/s² relative to free fall.',
  },
  {
    id: 'lhc',
    name: 'Proton in the LHC',
    acceleration: circularProperAcceleration(lhcGamma, LHC_RADIUS),
    detail: `A 6.8 TeV proton (Lorentz factor γ ≈ ${Math.round(lhcGamma).toLocaleString('en-US')}) on a circle of radius 4.3 km. In the laboratory its acceleration is v²/r ≈ ${sig((SI.c * SI.c) / LHC_RADIUS, 2)} m/s²; the acceleration the proton itself feels is γ² times larger. The motion is circular, not straight, so the formula gives only the scale: the response of a circling detector is not exactly thermal.`,
  },
  {
    id: 'laser',
    name: 'Electron in a laser focus',
    acceleration: laserFieldAcceleration(LASER_INTENSITY),
    detail:
      'Assumes a peak intensity of 10²² W/cm², linear polarisation, and an electron momentarily at rest in the peak field E = √(2I/ε₀c), so that a = eE/m. The acceleration lasts femtoseconds and reverses every half cycle.',
  },
  {
    id: 'kelvin',
    name: 'One kelvin',
    acceleration: 1 / unruhTemperatureSI(1),
    detail: 'The acceleration needed for the vacuum to feel as warm as one kelvin.',
  },
];

export function UnruhCalculator() {
  const [logA, setLogA] = useState(Math.log10(SI.earthGravity));
  const [presetId, setPresetId] = useState<string | null>('earth');

  const preset = PRESETS.find((p) => p.id === presetId) ?? null;
  const acceleration = preset ? preset.acceleration : 10 ** logA;
  const temperature = unruhTemperatureSI(acceleration);

  return (
    <>
      <PanelHeading step="4" title="In everyday units">
        Put the constants back and the temperature is T = ħa/(2πc k<sub>B</sub>). Try the presets, or slide the
        acceleration across thirty powers of ten.
      </PanelHeading>
      <DemoControls className="border-t-0 pt-2">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              primary={p.id === presetId}
              onClick={() => {
                setPresetId(p.id);
                setLogA(Math.log10(p.acceleration));
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider
          label="Proper acceleration (logarithmic)"
          value={logA}
          min={0}
          max={30}
          step={0.1}
          displayValue={`${sig(acceleration, 3)} m/s²`}
          onValueChange={(v) => {
            setPresetId(null);
            setLogA(v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(temperature, 3)} K`} label="Unruh temperature" tone="emerald" />
          <DemoStat value={`${sig(acceleration, 3)} m/s²`} label="proper acceleration" />
          <DemoStat value={sig(acceleration / SI.earthGravity, 3)} label="the same in units of Earth’s gravity" />
          <DemoStat value={`${sig(unruhTemperatureSI(1), 3)} K`} label="temperature per m/s² of acceleration" tone="emerald" />
        </div>
        {preset && (
          <DemoCallout tone="amber">
            <strong>{preset.name}.</strong> {preset.detail}
          </DemoCallout>
        )}
        <DemoNote>
          Computed from ħ = 1.0546 × 10⁻³⁴ J s, c = 299,792,458 m/s and k<sub>B</sub> = 1.3806 × 10⁻²³ J/K. The effect
          has not been directly observed: for any acceleration a detector can survive for long enough to thermalise,
          the temperature is far below anything measurable.
        </DemoNote>
      </DemoControls>
    </>
  );
}
