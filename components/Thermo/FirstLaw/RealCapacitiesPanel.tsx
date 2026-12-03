'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { R_GAS } from '@/lib/thermo/constants';
import { REAL_GASES, REAL_SOLIDS, classicalCv, rigidFreedom } from '@/lib/thermo/first-law';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { line } from './shared';

/** Measured molar heat capacities against equal shares, counting whichever ways of moving the reader allows. */

type View = 'gases' | 'solids';
const VIEWS: { value: View; label: string }[] = [
  { value: 'gases', label: 'Gases' },
  { value: 'solids', label: 'Solids' },
];

/** Atoms in each molecule, for counting the ways it can flex: 3 × atoms less the rigid motions. */
const ATOMS: Record<string, number> = { He: 1, Ar: 1, 'H₂': 2, 'N₂': 2, 'O₂': 2, 'CO₂': 3, 'H₂O': 3, 'CH₄': 5 };

export function RealCapacitiesPanel() {
  const [view, setView] = useState<View>('gases');
  const [spin, setSpin] = useState(true);
  const [flex, setFlex] = useState(false);
  const [chosen, setChosen] = useState('N₂');

  const freedom = (formula: string) => {
    const gas = REAL_GASES.find((g) => g.formula === formula)!;
    const rigid = rigidFreedom(gas.shape);
    // Each way of flexing counts twice: energy of motion and energy of stretching.
    const flexing = 2 * (3 * ATOMS[formula] - rigid);
    return { fly: 3, spin: rigid - 3, flex: gas.shape === 'single atom' ? 0 : flexing };
  };
  const counted = (formula: string) => {
    const c = freedom(formula);
    return c.fly + (spin ? c.spin : 0) + (flex ? c.flex : 0);
  };

  const rows =
    view === 'gases'
      ? REAL_GASES.map((g) => ({ name: `${g.name}, ${g.formula}`, value: g.cv, predicted: classicalCv(counted(g.formula)) }))
      : REAL_SOLIDS.map((x) => ({ name: x.name, value: x.c, predicted: 3 * R_GAS }));

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = width < 480 ? 118 : 150;
      const right = width - 60;
      const max = Math.max(32, ...rows.map((r) => r.predicted)) * 1.04;
      const px = (v: number) => left + (v / max) * (right - left);
      const pitch = (height - 46) / rows.length;
      const step = max > 60 ? 20 : 10;
      for (let v = 0; v <= max; v += step) {
        line(ctx, px(v), 10, px(v), height - 34, INK.grid, 1);
        label(ctx, String(v), px(v), height - 24, INK.dim, 'center');
      }
      label(ctx, view === 'gases' ? 'heat capacity at constant volume, J/(mol K)' : 'heat capacity, J/(mol K)', (left + right) / 2, height - 9, INK.dim, 'center');
      rows.forEach((row, i) => {
        const y = 10 + pitch * (i + 0.5);
        label(ctx, row.name, left - 8, y, INK.text, 'right');
        ctx.fillStyle = INK.energy;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(left, y - pitch * 0.28, px(row.value) - left, pitch * 0.56);
        ctx.globalAlpha = 1;
        line(ctx, px(row.predicted), y - pitch * 0.45, px(row.predicted), y + pitch * 0.45, INK.exact, 3, [5, 2]);
        label(ctx, fixed(row.value, 1), width - 10, y, INK.energy, 'right');
      });
    },
    [view, spin, flex],
  );

  const gas = REAL_GASES.find((g) => g.formula === chosen)!;
  const c = freedom(chosen);
  const f = counted(chosen);
  const predicted = classicalCv(f);
  const off = (100 * (predicted - gas.cv)) / gas.cv;
  return (
    <>
      <canvas
        ref={ref}
        className="h-[340px] w-full"
        role="img"
        aria-label={
          view === 'gases'
            ? 'Bars of measured heat capacities of eight gases with the classical prediction marked on each'
            : 'Bars of measured heat capacities of six solids with Dulong and Petit’s value marked'
        }
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="Substances" />
          {view === 'gases' && (
            <>
              <span className="text-xs text-muted-foreground">Count in the prediction:</span>
              <ToggleButton pressed={spin} onPressedChange={setSpin}>
                Tumbling
              </ToggleButton>
              <ToggleButton pressed={flex} onPressedChange={setFlex}>
                Flexing
              </ToggleButton>
            </>
          )}
        </div>
        {view === 'gases' ? (
          <>
            <OptionGroup options={REAL_GASES.map((g) => ({ value: g.formula, label: g.formula }))} value={chosen} onValueChange={setChosen} aria-label="Gas to look at" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat
                value={`${c.fly}${spin ? ` + ${c.spin}` : ''}${flex ? ` + ${c.flex}` : ''} = ${f}`}
                label={`ways to hold energy: flight${spin ? ' + tumbling' : ''}${flex ? ' + flexing' : ''} (${gas.name})`}
              />
              <DemoStat value={`${fixed(predicted, 1)} J/(mol K)`} label="equal shares: f/2 × R" tone="teal" />
              <DemoStat value={`${fixed(gas.cv, 1)} J/(mol K)`} label="measured at 25 °C" tone="orange" />
              <DemoStat value={`${off > 0 ? '+' : ''}${fixed(off, 0)} %`} label="prediction compared with measurement" alarming={Math.abs(off) > 8} />
            </div>
            <DemoCallout>
              {flex
                ? 'Allow flexing, and equal shares badly overshoots: two atoms joined by a spring should hold 7/2 R, yet hydrogen, nitrogen and oxygen hold about 5/2 R at room temperature. Carbon dioxide, water and methane lie somewhere between. Classical physics has no way to switch a motion half on.'
                : spin
                  ? 'Flight and tumbling alone are nearly right for most of these gases. Carbon dioxide is well over, and oxygen, water and methane a little over: their bonds are beginning to flex, but only partly.'
                  : 'Flight alone is right for helium and argon, whose atoms have nothing else to do. Every other gas holds more.'}
            </DemoCallout>
          </>
        ) : (
          <DemoCallout>
            In a solid each atom shakes in three directions, and each counts twice, so equal shares give 3R = {fixed(3 * R_GAS, 1)} J/(mol K) for every solid. Pierre Louis Dulong and
            Alexis Thérèse Petit noticed the rule in 1819. Most metals obey it; diamond holds only a quarter as much.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.energy}>measured at 25 °C</Key>
          <Key colour={INK.exact} dashed>
            equal shares
          </Key>
        </Legend>
        <DemoNote>
          Gases: tabulated standard molar heat capacities at constant pressure and 25 °C (low pressure), less R. Solids: at constant pressure, where they are a little higher than at constant volume. A flexing motion counts twice
          because it holds energy of motion and energy of stretching.
        </DemoNote>
      </DemoControls>
    </>
  );
}
