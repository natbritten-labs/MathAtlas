'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { bindingEnergy, simpleEnergy } from '@/lib/quantum-mechanics/h2plus';
import { H2_PLUS } from '@/lib/quantum-mechanics/data/molecules';
import { BOHR, HARTREE } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, tick, useCanvas } from '../shared/kit';

/** Energy of H₂⁺ against distance: the exact curves, the simple guess, and what each part costs. */

const LO = 0.8;
const HI = 9;
const RS = Array.from({ length: 110 }, (_, i) => LO + ((HI - LO) * i) / 109);

export function CurveDemo() {
  const [R, setR] = useState(3.4);
  const [guess, setGuess] = useState(true);
  const curves = useMemo(
    () => ({
      bond: RS.map((r): [number, number] => [r * BOHR, bindingEnergy(r, 'bonding')]),
      anti: RS.map((r): [number, number] => [r * BOHR, bindingEnergy(r, 'antibonding')]),
      simple: RS.map((r): [number, number] => [r * BOHR, simpleEnergy(r, 'bonding')]),
      simpleAnti: RS.map((r): [number, number] => [r * BOHR, simpleEnergy(r, 'antibonding')]),
    }),
    [],
  );
  const E = bindingEnergy(R, 'bonding');
  const slope = (bindingEnergy(R + 0.01, 'bonding') - bindingEnergy(R - 0.01, 'bonding')) / 0.02;
  const settled = Math.abs(slope) < 0.06 && R < 4;
  const repel = HARTREE / R;

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [LO * BOHR, HI * BOHR], [-3.4, 4], { left: 48, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, p, [0.1, 0.2, 0.3, 0.4], [-3, -2, -1, 0, 1, 2, 3], { xLabel: 'distance between the protons (nm)', yLabel: 'energy (eV)', fmtY: tick });
      line(ctx, p.left, p.y(0), p.left + p.width, p.y(0), INK.axis, 1.2);
      if (guess) {
        drawCurve(ctx, p, curves.simple, INK.exact, 1.5, [5, 4]);
        drawCurve(ctx, p, curves.simpleAnti, INK.exact, 1.5, [5, 4]);
      }
      drawCurve(ctx, p, curves.anti, INK.im, 2);
      drawCurve(ctx, p, curves.bond, INK.energy, 2.4);
      line(ctx, p.x(H2_PLUS.re), p.y(-3.35), p.x(H2_PLUS.re), p.y(-2.9), INK.data, 2.4);
      label(ctx, 'measured', p.x(H2_PLUS.re) + 7, p.y(-3.15), INK.data);
      const [x, y] = [p.x(R * BOHR), p.y(E)];
      const push = Math.max(-60, Math.min(60, -slope * 22));
      line(ctx, x, y, x + push, y, INK.potential, 2.6);
      disc(ctx, x, y, 6.5, INK.energy);
    },
    [R, E, slope, guess, curves],
  );

  const roll = () => {
    // Walk downhill to the bottom in steps small enough not to overshoot.
    let r = R;
    for (let i = 0; i < 400; i++) r -= 0.15 * ((bindingEnergy(r + 0.01, 'bonding') - bindingEnergy(r - 0.01, 'bonding')) / 0.02);
    setR(Math.round(r * 50) / 50);
  };

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`At ${fmt(R * BOHR, 3)} nanometres the bonding energy is ${fmt(E, 2)} electronvolts`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Distance between the protons" value={R} displayValue={`${fmt(R * BOHR, 3)} nm`} min={LO} max={HI} step={0.02} onValueChange={setR} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={roll}>Let it settle</ActionButton>
          <ToggleButton pressed={guess} onPressedChange={setGuess}>
            Show the simple guess
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(E, 2)} eV`} label="against atom and proton apart" />
          <DemoStat value={`+${fmt(repel, 1)} eV`} label="repulsion of the protons" />
          <DemoStat value={`${fmt(E - repel, 1)} eV`} label="gained by the electron" />
        </div>
        <DemoCallout>
          {settled ? (
            <>
              At the bottom, {fmt(R * BOHR, 3)} nm, with a depth of {fmt(-E, 2)} eV. The measured distance is {fmt(H2_PLUS.re, 3)} nm. {guess ? 'Simply adding two hydrogen waves gets a bond too, 25% too long and with less than two thirds of the depth.' : ''}
            </>
          ) : slope > 0 ? (
            <>The amber arrow is the pull on the protons: inwards. {R > 6 ? 'Even here, several atoms’ width apart, there is a slight attraction.' : 'The electron’s energy falls faster than the protons’ repulsion rises.'}</>
          ) : (
            <>Too close. The protons’ repulsion climbs steeply and pushes them apart.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>bonding, exact</Key>
          <Key colour={INK.im}>antibonding, exact</Key>
          {guess && <Key colour={INK.exact} dashed>two hydrogen waves, added or subtracted</Key>}
          <Key colour={INK.potential}>force on one proton</Key>
          <Key colour={INK.data}>measured distance</Key>
        </Legend>
        <DemoNote>H₂⁺. Zero is a hydrogen atom and a proton far apart. The measured distance is from K. P. Huber and G. Herzberg, in the NIST Chemistry WebBook.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
