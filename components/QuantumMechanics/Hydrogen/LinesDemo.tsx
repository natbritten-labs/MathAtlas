'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { HYDROGEN_LINES } from '@/lib/quantum-mechanics/data/hydrogen-lines';
import { energy, lineWavelength } from '@/lib/quantum-mechanics/hydrogen';
import { PROTON, RED_END, airWavelength } from '@/lib/quantum-mechanics/units';
import { wavelengthColour } from '@/lib/waves/colour';
import { CanvasBox, DemoCallout, INK, Key, Legend, drawAxes, disc, fmt, label, line, makePlot, tick, useCanvas } from '../shared/kit';

/** Ten measured lines against one formula, corrected step by step. */

const colour = (nm: number) => (nm < 380 || nm > 750 ? INK.muted : wavelengthColour(Math.max(410, Math.min(RED_END, nm))));

export function LinesDemo() {
  const [pick, setPick] = useState(2);
  const [recoil, setRecoil] = useState(false);
  const [air, setAir] = useState(false);
  const computed = HYDROGEN_LINES.map((l) => {
    const v = lineWavelength(l.upper, l.lower, recoil ? PROTON : 1e15);
    return air && l.medium === 'air' ? airWavelength(v) : v;
  });
  const parts = HYDROGEN_LINES.map((l, i) => (computed[i] / l.nm - 1) * 1e6);
  const worst = Math.max(...parts.map(Math.abs));
  const chosen = HYDROGEN_LINES[pick];
  const range = worst > 100 ? 600 : worst > 20 ? 300 : 20;

  const ref = useCanvas(
    (ctx, w, h) => {
      const mid = w * 0.42;
      const p = makePlot(mid, h, [0, 1], [-14.4, 0.6], { left: 46, right: 8, top: 14, bottom: 16 });
      drawAxes(ctx, p, [], [-12, -8, -4, 0], { yLabel: 'energy (eV)', fmtY: tick });
      for (let n = 1; n <= 7; n++) {
        line(ctx, p.left, p.y(energy(n)), p.left + p.width, p.y(energy(n)), n === chosen.upper || n === chosen.lower ? INK.energy : INK.energySoft, n === chosen.upper || n === chosen.lower ? 2.2 : 1.2);
        if (n < 4) label(ctx, `n = ${n}`, p.left + 6, p.y(energy(n)) - 9, INK.dim);
      }
      HYDROGEN_LINES.forEach((l, i) => {
        const x = p.x(0.36 + (i / HYDROGEN_LINES.length) * 0.62);
        line(ctx, x, p.y(energy(l.upper)), x, p.y(energy(l.lower)), colour(l.nm), i === pick ? 3.4 : 1.6);
      });
      ctx.save();
      ctx.translate(mid, 0);
      const q = makePlot(w - mid, h, [-range, range], [HYDROGEN_LINES.length - 0.5, -0.5], { left: 14, right: 12, top: 14, bottom: 42 });
      drawAxes(ctx, q, [-range, 0, range], [], { xLabel: 'computed − measured (ppm)', fmtX: tick });
      line(ctx, q.x(0), q.top, q.x(0), q.top + q.height, INK.data, 2);
      parts.forEach((v, i) => {
        line(ctx, q.x(0), q.y(i), q.x(v), q.y(i), i === pick ? INK.energy : INK.energySoft, i === pick ? 3 : 2);
        disc(ctx, q.x(v), q.y(i), i === pick ? 6 : 4, INK.energy);
      });
      ctx.restore();
    },
    [pick, parts, range, chosen],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[330px] w-full" role="img" aria-label={`Ten lines of hydrogen; the computed wavelengths miss the measured ones by at most ${fmt(worst, 0)} parts per million`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Line" value={pick} displayValue={`${chosen.name}: ${chosen.upper} → ${chosen.lower}`} min={0} max={HYDROGEN_LINES.length - 1} onValueChange={setPick} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={recoil} onPressedChange={setRecoil}>
            Let the nucleus move
          </ToggleButton>
          <ToggleButton pressed={air} onPressedChange={setAir}>
            Allow for the air
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(computed[pick], 2)} nm`} label="computed" />
          <DemoStat value={`${fmt(chosen.nm, 2)} nm`} label={`measured, in ${chosen.medium}`} tone="rose" />
          <DemoStat value={`${fmt(worst, worst < 20 ? 1 : 0)} ppm`} label="largest miss of the ten" />
        </div>
        <DemoCallout>
          {!recoil && !air ? (
            <>With one formula and no adjustable number, every line comes out within {fmt(worst, 0)} parts in a million. What is left has a pattern, so something simple is missing. Try the two corrections.</>
          ) : recoil && air ? (
            <>
              Both corrections, and the misses fall to {fmt(worst, 1)} parts in a million or less. The remainder is mostly the fine structure: effects of relativity and of the electron’s spin, which split each line into several and which this formula leaves out.
            </>
          ) : recoil ? (
            <>The proton is 1,836 times heavier than the electron and moves a little in return, which lengthens every wavelength by 545 parts in a million. The ultraviolet lines, measured in vacuum, now agree. The others were measured in air.</>
          ) : (
            <>Light is slower in air, so its wavelength is shorter there by nearly 300 parts in a million. That alone makes the visible lines worse: the nucleus has to move too.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>levels; computed minus measured</Key>
          <Key colour={INK.data}>measured</Key>
        </Legend>
        <DemoNote>
          Measured wavelengths: NIST Atomic Spectra Database, in air above 200 nm. Jumps in the first picture have the colour of their light, grey where the eye sees none. The refraction of air follows E. R. Peck and K. Reeder (1972).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
