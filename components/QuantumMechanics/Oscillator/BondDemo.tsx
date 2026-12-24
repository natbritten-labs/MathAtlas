'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { ATOM_MASS, DIATOMICS } from '@/lib/quantum-mechanics/data/molecules';
import { levels, makeLine } from '@/lib/quantum-mechanics/line';
import { morseCount, morseLevel, morseOf, morsePotential, stiffness } from '@/lib/quantum-mechanics/morse';
import { WAVENUMBERS } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, curve, drawArea, drawAxes, drawCurve, fmt, label, line, makePlot, ticks, useCanvas } from '../shared/kit';

/** The ladder of a real molecule, from its measured constants, and heavy hydrogen as a test. */

type Molecule = 'H_2' | 'HCl' | 'CO' | 'N_2';
const find = (f: string) => DIATOMICS.find((d) => d.formula === f)!;
const shared = (a: number, b: number) => (a * b) / (a + b);
const HEAVY: Partial<Record<Molecule, { formula: string; slower: number }>> = {
  H_2: { formula: 'D_2', slower: Math.sqrt(shared(ATOM_MASS.H, ATOM_MASS.H) / shared(ATOM_MASS.D, ATOM_MASS.D)) },
  HCl: { formula: 'DCl', slower: Math.sqrt(shared(ATOM_MASS.H, ATOM_MASS.Cl35) / shared(ATOM_MASS.D, ATOM_MASS.Cl35)) },
};
const pretty = (f: string) => f.replace('_2', '₂');
/** eV/nm² in newtons per metre. */
const NEWTONS = 0.1602176634;

export function BondDemo() {
  const [molecule, setMolecule] = useState<Molecule>('HCl');
  const [heavy, setHeavy] = useState(false);
  const [v, setV] = useState(0);
  const swap = HEAVY[molecule];
  const swapped = heavy && !!swap;
  const d = find(swapped ? swap.formula : molecule);
  const m = useMemo(() => morseOf(d), [d]);
  const top = Math.min(14, morseCount(m) - 1);
  const level = Math.min(v, top);
  const E = morseLevel(m, level);
  const { x, psi } = useMemo(() => {
    const ceiling = morseLevel(m, 15);
    const a = m.r0 - Math.log(1 + Math.sqrt((ceiling * 1.6) / m.D)) / m.a;
    const grid = makeLine(Math.max(0.2 * m.r0, a), m.r0 + 7 / m.a, 1400, (r) => morsePotential(m, r), m.mass);
    return { x: grid.x, psi: levels(grid, 15).map((l) => l.psi) };
  }, [m]);
  const first = morseLevel(m, 1) - morseLevel(m, 0);
  const light = find(molecule);
  const expected = swap ? light.we * swap.slower : 0;

  const ref = useCanvas(
    (ctx, w, h) => {
      const hi = Math.min(m.D * 1.08, morseLevel(m, 11) * 1.05);
      const lo = m.r0 - Math.log(1 + Math.sqrt(hi / m.D)) / m.a;
      const p = makePlot(w, h, [lo * 0.94, m.r0 + 2.1 / m.a], [0, hi], { left: 52, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, p, ticks(lo * 0.94, m.r0 + 2.1 / m.a, 4), ticks(0, hi, 5), { xLabel: 'distance between the nuclei (nm)', yLabel: 'energy (eV)' });
      const V = Array.from({ length: 240 }, (_, i): [number, number] => {
        const r = lo * 0.94 + (i / 239) * (m.r0 + 2.1 / m.a - lo * 0.94);
        return [r, Math.min(hi * 1.1, morsePotential(m, r))];
      });
      const spring = V.map(([r]): [number, number] => [r, Math.min(hi * 1.1, 0.5 * stiffness(m) * (r - m.r0) ** 2)]);
      drawCurve(ctx, p, spring, INK.muted, 1.4, [5, 4]);
      drawCurve(ctx, p, V, INK.potential, 2.2);
      for (let k = 0; k <= Math.min(11, top); k++) {
        const e = morseLevel(m, k);
        // Where a ball would turn, so that each rung spans the well.
        const s = Math.sqrt(e / m.D);
        line(ctx, p.x(m.r0 - Math.log(1 + s) / m.a), p.y(e), p.x(Math.min(m.r0 + 2.1 / m.a, m.r0 - Math.log(1 - Math.min(0.999, s)) / m.a)), p.y(e), k === level ? INK.energy : INK.energySoft, k === level ? 2 : 1.4);
      }
      const f = psi[level];
      let peak = 0;
      for (let i = 0; i < f.length; i++) peak = Math.max(peak, f[i] ** 2);
      const cloud = curve(x, (i) => E + ((f[i] * f[i]) / peak) * hi * 0.13).filter(([r, y]) => r < m.r0 + 2.1 / m.a && y > E + hi * 0.0005);
      drawArea(ctx, p, cloud, E, INK.probSoft);
      drawCurve(ctx, p, cloud, INK.prob, 1.8);
      label(ctx, `v = ${level}`, p.left + p.width - 8, p.y(E) - 10, INK.energy, 'right');
    },
    [m, level, psi, x, E, top],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[380px] w-full" role="img" aria-label={`Energy of ${d.name} against the distance between its nuclei, with its ladder of vibration levels; level ${level} is chosen`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Molecule"
          options={[
            { value: 'HCl', label: 'HCl' },
            { value: 'H_2', label: 'H₂' },
            { value: 'CO', label: 'CO' },
            { value: 'N_2', label: 'N₂' },
          ]}
          value={molecule}
          onValueChange={(x) => setMolecule(x as Molecule)}
        />
        <ToggleButton pressed={swapped} onPressedChange={setHeavy} disabled={!swap}>
          Swap hydrogen for heavy hydrogen
        </ToggleButton>
        <LabeledSlider label="Vibration level v" value={level} min={0} max={11} onValueChange={setV} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(first, 3)} eV`} label="first step of the ladder" />
          <DemoStat value={`${fmt(1e4 / (first * WAVENUMBERS), 2)} µm`} label="infrared light that lifts it one step" />
          <DemoStat value={`${fmt(morseLevel(m, 0), 3)} eV`} label="energy left at the bottom" />
          <DemoStat value={`${fmt(stiffness(m) * NEWTONS, 0)} N/m`} label="stiffness of the bond as a spring" />
        </div>
        <DemoCallout>
          {swapped ? (
            <>
              Same bond, same spring, heavier atom. From {pretty(molecule)}’s frequency and the masses alone, {pretty(d.formula)} should vibrate at {fmt(expected, 0)} cm⁻¹. Measured: {fmt(d.we, 0)} cm⁻¹, {fmt(100 * Math.abs(expected / d.we - 1), 2)}% away. The energy left at the bottom has fallen too, which makes the bond slightly harder to break.
            </>
          ) : level >= 6 ? (
            <>High on the ladder the steps close up, from {fmt(first, 3)} eV at the bottom to {fmt(morseLevel(m, level) - morseLevel(m, level - 1), 3)} eV here, and the cloud leans outwards. The bond is stretching, on its way to breaking.</>
          ) : (
            <>
              {d.name} in level {level}. Near the bottom the well is almost the dashed parabola and the steps are almost equal. {level === 0 ? 'Even at absolute zero the nuclei keep this much vibration.' : 'Lift it further and see the steps shrink.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>energy of the bond</Key>
          <Key colour={INK.muted} dashed>a perfect spring</Key>
          <Key colour={INK.energy}>vibration levels</Key>
          <Key colour={INK.prob}>where the nuclei are likely to be</Key>
        </Legend>
        <DemoNote>
          The curve is P. M. Morse’s formula of 1929, fitted to two measured constants, so high levels are approximate. Constants: K. P. Huber and G. Herzberg, in the NIST Chemistry WebBook. The clouds are the numerical solutions for this curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
