'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { beamAngles, DAVISSON_GERMER, gratingPattern, NICKEL_ROWS } from '@/lib/quantum-mechanics/diffraction';
import { DALTON, deBroglie, NEUTRON_DALTON, PROTON } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, fmt, label, line, sci, useCanvas } from '../shared/kit';

/** Particles of any kind sent straight at a nickel crystal, whose rows of atoms act as a grating. */

const ROWS = 8;
/** Slider positions are powers of ten of the energy in eV. */
const THINGS = {
  electron: { label: 'Electron', mass: 1, lo: 1, hi: 3, start: 1.6 },
  neutron: { label: 'Neutron', mass: NEUTRON_DALTON * DALTON, lo: -3, hi: 1, start: -1.6 },
  helium: { label: 'Helium atom', mass: 4.002602 * DALTON, lo: -3, hi: 1, start: -1.6 },
  c60: { label: 'C₆₀ molecule', mass: 720 * DALTON, lo: -3, hi: 1, start: -1 },
  dust: { label: 'Speck of dust', mass: PROTON * 6e14, lo: -3, hi: 1, start: 0 },
} as const;
type Thing = keyof typeof THINGS;
const energyText = (eV: number) => (eV < 1 ? `${fmt(eV * 1000, eV < 0.01 ? 1 : 0)} meV` : `${fmt(eV, eV < 10 ? 1 : 0)} eV`);
const DEG = 180 / Math.PI;

export function DiffractionDemo() {
  const [thing, setThing] = useState<Thing>('electron');
  const [power, setPower] = useState<number>(THINGS.electron.start);
  const { mass, lo, hi, label: name } = THINGS[thing];
  const E = 10 ** power;
  const wave = deBroglie(E, mass);
  const angles = beamAngles(NICKEL_ROWS, wave);
  const merged = wave < NICKEL_ROWS / 45;
  const nearVolts = thing === 'electron' && Math.abs(E - DAVISSON_GERMER.volts) < 1.6;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height - 46;
      const R = Math.min(width / 2 - 30, height - 96);
      for (let d = -90; d <= 90; d += 30) {
        const a = d / DEG;
        line(ctx, cx, cy, cx + R * Math.sin(a), cy - R * Math.cos(a), INK.grid);
        label(ctx, `${Math.abs(d)}°`, cx + (R + 14) * Math.sin(a), cy - (R + 12) * Math.cos(a), INK.dim, 'center');
      }
      ctx.beginPath();
      const steps = 2400;
      for (let i = 0; i <= steps; i++) {
        const a = -Math.PI / 2 + (Math.PI * i) / steps;
        const v = merged ? 0.35 : gratingPattern(a, NICKEL_ROWS, wave, ROWS);
        const r = R * (0.04 + 0.96 * v);
        const px = cx + r * Math.sin(a);
        const py = cy - r * Math.cos(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = INK.probSoft;
      ctx.fill();
      ctx.strokeStyle = INK.prob;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (thing === 'electron') {
        for (const s of [-1, 1]) {
          const a = (s * DAVISSON_GERMER.degrees) / DEG;
          line(ctx, cx + R * 0.86 * Math.sin(a), cy - R * 0.86 * Math.cos(a), cx + R * 1.02 * Math.sin(a), cy - R * 1.02 * Math.cos(a), INK.data, 3);
        }
      }
      // The crystal's surface rows, enlarged.
      const gap = Math.min(24, width / 18);
      for (let i = -7; i <= 7; i++) disc(ctx, cx + i * gap, cy + 14, 5, INK.wall);
      label(ctx, `rows of nickel atoms, ${NICKEL_ROWS} nm apart (enlarged)`, cx, cy + 34, INK.dim, 'center');
    },
    [thing, wave, merged],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[330px] w-full" role="img" aria-label={`Beams of wavelength ${sci(wave)} nanometres scattered from nickel${angles.length && !merged ? `, strongest at ${angles.map((a) => fmt(a * DEG, 0)).join(', ')} degrees` : ''}`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="What is sent at the crystal"
          options={(Object.keys(THINGS) as Thing[]).map((k) => ({ value: k, label: THINGS[k].label }))}
          value={thing}
          onValueChange={(v) => {
            setThing(v);
            setPower(THINGS[v].start);
          }}
        />
        <LabeledSlider label="Energy of each one" value={power} displayValue={energyText(E)} min={lo} max={hi} step={0.01} onValueChange={setPower} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${sci(wave, 2)} nm`} label="de Broglie wavelength" />
          <DemoStat value={merged ? thing === 'dust' ? 'too close to tell apart' : 'too close to draw' : angles.length ? angles.slice(0, 3).map((a) => `${fmt(a * DEG, 1)}°`).join(', ') + (angles.length > 3 ? ', …' : '') : 'none'} label="beams away from the straight-back one" />
          <DemoStat value={fmt(NICKEL_ROWS / wave, wave > 0.02 ? 1 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, wave > 0.02 ? '' : ',')} label="wavelengths between rows" />
        </div>
        <DemoCallout>
          {nearVolts ? (
            <>
              At 54 volts the wave leaves strongly near {fmt(angles[0] * DEG, 0)}°. Clinton Davisson and Lester Germer found the beam at 50° in 1927. The electrons speed up a little on entering the metal, which
              this simple grating leaves out.
            </>
          ) : merged ? (
            <>
              {thing === 'dust'
                ? `The wavelength is ${sci(wave)} nm. The beams would lie closer together than any instrument could separate, so the speck bounces like a ball. This is why nobody sees the wave of anything you can hold.`
                : `The wavelength is ${sci(wave)} nm, so short beside the gap between rows that the beams are too close together to draw here. ${thing === 'c60' ? 'A grating with far wider gaps and a distant detector can part them: a group in Vienna saw the interference of C₆₀ in 1999.' : 'Lower the energy and they separate.'}`}
            </>
          ) : angles.length === 0 ? (
            <>The wave is longer than the gap between rows, so no beam but the straight-back one can form. Raise the energy to shorten it.</>
          ) : thing === 'electron' ? (
            <>More energy means a shorter wave, and the beams swing in towards the middle. Slide to 54 eV, the setting at which the beam was found in 1927.</>
          ) : (
            <>The same rule works for {thing === 'c60' ? 'a molecule of sixty carbon atoms' : `a ${name.toLowerCase()}`}: λ = h/p. Beams of this kind have been made in the laboratory, and neutron and helium beams are everyday tools for studying crystals.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>strength of the scattered wave in each direction</Key>
          {thing === 'electron' && <Key colour={INK.data}>beam found at 54 V, 1927</Key>}
        </Legend>
        <DemoNote>
          The strength is that of a grating of {ROWS} rows. Wavelengths include relativity. The speck of dust has a mass of 10⁻¹² kg, about a hundredth of a millimetre across. Real crystals have layers below the
          surface, which strengthen some beams and weaken others.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
