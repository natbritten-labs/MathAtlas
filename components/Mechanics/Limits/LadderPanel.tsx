'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  BOLTZMANN,
  OSCILLATORS,
  levelPopulation,
  levelSpacing,
  oscillatorHeatCapacity,
  oscillatorLevel,
  stepsAgainstHeat,
} from '@/lib/mechanics/limits';
import { INK, disc, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, line, plotCurve } from '../Action/shared';
import { horizontalAt, power, verticalAt } from './shared';

/** The energy ladder of an oscillator: a few wide steps for a molecule, a ramp for a swing. */

export function LadderPanel() {
  const [id, setId] = useState('nitrogen');
  const [temperature, setTemperature] = useState(300);
  const [zoom, setZoom] = useState(0);
  const oscillator = OSCILLATORS.find((o) => o.id === id) ?? OSCILLATORS[0];
  const { frequency } = oscillator;
  const molecule = oscillator.energy === null;
  const step = levelSpacing(frequency);
  const heat = BOLTZMANN * temperature;
  const energy = oscillator.energy ?? heat;
  const steps = energy / step;
  /** Enough zoom to show the steps of any of them. */
  const deepest = molecule ? 1 : Math.ceil(Math.log10(steps)) + 0.5;
  const shown = Math.min(zoom, deepest);
  const top = molecule ? Math.max(6 * step, 5 * heat) : 2 * energy;
  const span = top / 10 ** shown;
  // Energies are measured from zero for a molecule and from the present energy otherwise, or the steps would be lost to rounding.
  const low = molecule ? 0 : -span / 2;
  const inView = span / step;

  const ladderRef = useCanvas(
    (ctx, width, height) => {
      const left = 84;
      const right = width - 16;
      const base = height - 26;
      const ceiling = 24;
      const y = (e: number) => base - ((e - low) / span) * (base - ceiling);
      line(ctx, left, base, left, ceiling, INK.axis, 1.5);
      label(ctx, 'energy', left - 8, ceiling - 10, INK.dim, 'right');
      const px = (step / span) * (base - ceiling);
      if (px < 2.5) {
        const ramp = ctx.createLinearGradient(0, base, 0, ceiling);
        ramp.addColorStop(0, 'rgba(52, 211, 153, 0.12)');
        ramp.addColorStop(1, 'rgba(52, 211, 153, 0.42)');
        ctx.fillStyle = ramp;
        ctx.fillRect(left, ceiling, right - left, base - ceiling);
        label(ctx, `${sig(inView, 2)} steps in this picture: a ramp`, (left + right) / 2, ceiling + 22, INK.text, 'center');
      } else if (molecule) {
        const total = right - left - 90;
        for (let n = 0; oscillatorLevel(n, frequency) <= low + span && n < 400; n++) {
          const yy = y(oscillatorLevel(n, frequency));
          line(ctx, left, yy, right, yy, INK.conserved, 1.5);
          const share = levelPopulation(n, frequency, temperature);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.75)';
          const bar = Math.max(share > 1e-4 ? 2 : 0, share * total);
          const thick = Math.min(9, px * 0.6);
          ctx.fillRect(left + 1, yy - thick, bar, thick);
          if (px > 13) {
            label(ctx, `n = ${n}`, right - 4, yy - 7, INK.dim, 'right');
            if (share > 1e-4) label(ctx, `${sig(share * 100, 2)}%`, left + bar + 8, yy - 7, INK.kinetic);
          }
        }
        line(ctx, left - 12, y(0), left - 12, y(Math.min(heat, span)), INK.heat, 4);
        label(ctx, 'kT', left - 20, y(Math.min(heat, span) / 2), INK.heat, 'right');
      } else {
        const from = Math.ceil(low / step - 0.5);
        for (let k = from; k <= from + inView + 1; k++) {
          const yy = y((k + 0.5) * step);
          if (yy <= base && yy >= ceiling) line(ctx, left, yy, right, yy, INK.conserved, 1.5);
        }
      }
      if (!molecule) {
        const yy = y(0);
        line(ctx, left, yy, right, yy, INK.kinetic, 2, [7, 5]);
        label(ctx, `its energy now: ${sig(energy, 3)} J`, left + 8, yy - 9, INK.kinetic);
      }
      if (px >= 2.5 && px < (base - ceiling) / 2.6) {
        const x = right - (molecule ? 64 : 20);
        const y0 = molecule ? y(oscillatorLevel(1, frequency)) : y(0.5 * step);
        line(ctx, x, y0, x, y0 - px, INK.text, 1.5);
        label(ctx, 'one step, hf', x - 6, y0 - px / 2, INK.text, 'right');
      }
      label(ctx, shown === 0 ? '0' : `magnified ${power(shown)} times`, left, height - 10, INK.dim);
    },
    [id, temperature, shown],
  );

  const heatRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.5, 4], [0, 1.15], { left: 50, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4], [0, 0.5, 1], {
        xLabel: 'temperature, kelvin',
        yLabel: 'heat soaked up, in units of k',
        fmtX: (v) => (v === 1 ? '10' : power(v)),
        fmtY: (v) => fixed(v, 1),
      });
      horizontalAt(ctx, plot, 1, INK.other, [7, 5], 1.75);
      label(ctx, 'classical: 1 at every temperature', plot.left + 6, plot.y(1) - 10, INK.other);
      const curve: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const u = 0.5 + (3.5 * i) / 160;
        curve.push([u, oscillatorHeatCapacity(frequency, 10 ** u)]);
      }
      plotCurve(ctx, plot, curve, INK.body, 2.5);
      verticalAt(ctx, plot, Math.log10(temperature), INK.muted);
      disc(ctx, plot.x(Math.log10(temperature)), plot.y(oscillatorHeatCapacity(frequency, temperature)), 5, INK.body);
    },
    [id, temperature],
  );

  const ratio = stepsAgainstHeat(frequency, temperature);

  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={ladderRef} className="h-[320px] w-full" role="img" aria-label={`Allowed energies of ${oscillator.about}`} />
        <canvas ref={heatRef} className="h-[260px] w-full md:h-[320px]" role="img" aria-label="Heat capacity of the oscillator against temperature, quantum and classical" />
      </div>
      <DemoControls>
        <OptionGroup
          options={OSCILLATORS.map((o) => ({ value: o.id, label: o.name }))}
          value={id}
          onValueChange={(next: string) => {
            setId(next);
            setZoom(0);
          }}
          aria-label="Oscillator"
        />
        <LabeledSlider
          label="Magnify the ladder"
          value={shown}
          displayValue={shown === 0 ? '× 1' : `× ${sig(10 ** shown, 2)}`}
          min={0}
          max={deepest}
          step={molecule ? 0.05 : 0.25}
          onValueChange={setZoom}
        />
        <LabeledSlider
          label="Temperature"
          value={Math.log10(temperature)}
          displayValue={`${fixed(temperature, 0)} K`}
          min={1}
          max={4}
          step={0.01}
          onValueChange={(u) => setTemperature(Math.round(10 ** u))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(frequency, 3)} Hz`} label="frequency f" tone="orange" />
          <DemoStat value={`${sig(step, 3)} J`} label="one step of energy, hf" tone="emerald" />
          <DemoStat value={`${sig(energy, 3)} J`} label={molecule ? 'thermal energy kT at this temperature' : 'energy it has now'} tone="amber" />
          <DemoStat value={sig(molecule ? ratio : steps, 3)} label={molecule ? 'hf ÷ kT: the price of one step, in units of kT' : 'steps between it and rest'} tone="blue" />
        </div>
        <DemoCallout>
          {id === 'nitrogen'
            ? ratio > 4
              ? `One step costs ${sig(ratio, 3)} times the typical thermal energy, so almost every molecule sits on the bottom rung and the vibration takes up no heat. Newton’s mechanics says it should. This puzzle about the heat capacities of gases was one of the first signs, in the 19th century, that something was wrong.`
              : 'Hot enough to afford the steps. The vibration wakes up, and the heat it takes climbs towards the classical value.'
            : id === 'iodine'
              ? ratio > 0.6
                ? `One step costs ${sig(ratio, 3)} kT: comparable with the thermal energy, so a handful of rungs are occupied and the classical answer is nearly right.`
                : 'Many rungs are occupied, the staircase is fine compared with kT, and the classical answer is close.'
              : shown > deepest - 1.6
                ? 'There are the steps, at last. No instrument could distinguish this rung from the next.'
                : `The steps are there too, each ${sig(step, 2)} joules. Keep magnifying: the ladder has ${sig(steps, 2)} of them between the motion and rest, and until the very end it looks like a smooth ramp.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.conserved}>allowed energies (n + ½)hf</Key>
          <Key colour={INK.kinetic}>{molecule ? 'share of molecules on each rung' : 'energy of its motion'}</Key>
          <Key colour={INK.heat}>kT</Key>
          <Key colour={INK.body}>quantum heat capacity</Key>
        </Legend>
        <DemoNote>
          Shown: {oscillator.about}. A perfect spring is assumed: real bonds and real swings have slightly unequal steps, and a molecule’s
          vibration also couples to its rotation. The lowest rung is not zero but ½hf. The heat capacity is for this one vibration only.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
