'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { bitsAsFuel, szilardBest } from '@/lib/thermo/demon';
import { line } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { INK, disc, label, useCanvas } from '../shared/canvas';

/** What known bits are worth in joules, on a scale of familiar energies. */

const SIZES = [
  { value: 0, label: '1 bit' },
  { value: 3 + Math.log10(8), label: '1 kB' },
  { value: 9 + Math.log10(8), label: '1 GB' },
  { value: 15 + Math.log10(8), label: '1 PB' },
  { value: 21 + Math.log10(8), label: '1 ZB' },
];

/** Energies to compare with, J; all to the nearest factor of two or so. */
const MARKS: { energy: number; name: string }[] = [
  { energy: 6.2e-21, name: 'motion of one air molecule at 300 K' },
  { energy: 8e-20, name: 'one molecule of ATP, in a cell' },
  { energy: 1e-8, name: 'lifting a 1 mg grain of sand by 1 mm' },
  { energy: 1e-3, name: 'pressing a key' },
  { energy: 1, name: 'lifting an apple by 1 m' },
  { energy: 4184, name: 'warming a litre of water by 1 K' },
];
const LO = -22;
const HI = 4.5;

export function FuelPanel() {
  const [size, setSize] = useState(9 + Math.log10(8));
  const [T, setT] = useState(300);
  const [sure, setSure] = useState(1);
  const bits = 10 ** size;
  const share = szilardBest(1 - sure).work / Math.LN2;
  const energy = bitsAsFuel(bits, T) * share;
  const preset = SIZES.find((s) => Math.abs(s.value - size) < 0.005);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = 18;
      const bottom = h - 18;
      const x = 62;
      const py = (log: number) => bottom - ((log - LO) / (HI - LO)) * (bottom - top);
      line(ctx, x, top, x, bottom, INK.axis, 1.5);
      for (let e = -21; e <= 3; e += 3) {
        line(ctx, x - 5, py(e), x, py(e), INK.axis, 1);
        label(ctx, `10^{${e < 0 ? '−' : ''}${Math.abs(e)}} J`, x - 9, py(e), INK.dim, 'right', SMALL);
      }
      for (const mark of MARKS) {
        const y = py(Math.log10(mark.energy));
        disc(ctx, x, y, 3.5, INK.measured);
        label(ctx, mark.name, x + 14, y, INK.dim, 'left', SMALL);
      }
      if (energy > 0) {
        const y = py(Math.max(LO, Math.min(HI, Math.log10(energy))));
        ctx.fillStyle = INK.workSoft;
        ctx.fillRect(x - 3, y, 6, bottom - y);
        line(ctx, x - 10, y, w - 12, y, INK.work, 2);
        label(ctx, `your bits: ${sig(energy, 3)} J`, w - 14, y - 10, INK.work, 'right');
      }
    },
    [energy],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[400px] w-full" role="img" aria-label={`A scale of energies. These bits are worth ${sig(energy, 3)} joules.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Known bits</span>
          <OptionGroup options={SIZES} value={preset ? preset.value : -1} onValueChange={setSize} aria-label="How many bits are known" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Known bits" value={size} displayValue={size < 5 ? String(Math.round(bits)) : sig(bits, 2)} min={0} max={22} step={0.01} onValueChange={setSize} />
          <LabeledSlider label="Temperature of the one heat bath" value={T} displayValue={`${T} K`} min={1} max={1000} step={1} tone="rose" onValueChange={setT} />
          <LabeledSlider label="How sure you are of each bit" value={sure} displayValue={`${fixed(100 * sure, 0)}%`} min={0.5} max={1} step={0.01} onValueChange={setSure} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${sig(bitsAsFuel(1, T), 3)} J`} label={`kT ln 2 at ${T} K: one certain bit`} tone="teal" />
          <DemoStat value={`${sig(share, 3)} bit`} label="worth of each bit, being as sure as you are" />
          <DemoStat value={`${sig(energy, 3)} J`} label="the whole tape, as work" tone="amber" />
        </div>
        <DemoCallout>
          {share < 0.005
            ? 'A tape of coin tosses you have not seen is worth nothing. It holds just as many bits, but none of them is known.'
            : 'A tape whose bits you know is a fuel. Each lets one Szilard engine run once, turning heat of the surroundings into work, and leaves the tape with a bit that is no longer known. It is a very weak fuel.'}
        </DemoCallout>
        <DemoNote>
          Work available = N kT [ln 2 − H], with H the entropy of each bit to you. Landmarks are rounded: molecule 3/2 kT; ATP about 50 kJ per mole in a cell; apple 100 g. What matters
          is knowing the bits, not having them: a full disc of secrets you cannot read is worth no more than noise.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
