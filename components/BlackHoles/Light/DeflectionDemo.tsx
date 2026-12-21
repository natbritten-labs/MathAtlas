'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { B_CRIT, deflectionExact, deflectionWeak } from '@/lib/black-holes/schwarzschild';
import { GM_SUN, C } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * How much light is bent against its impact parameter b, on log axes: the exact integral, the
 * weak-field 4M/b and its second-order correction 15πM²/(4b²). Light grazing the Sun has
 * b ≈ 4.7 × 10⁵ M, and is bent by 1.75 arcseconds.
 */

const ARCSEC = Math.PI / (180 * 3600);
const SUN_RADIUS = 6.957e8;
const SUN_B = SUN_RADIUS / (GM_SUN / (C * C));
const LO = Math.log10(B_CRIT * 1.0001);
const HI = 6;

const PRESETS = [
  { value: 'close', label: 'Just outside √27 M', b: B_CRIT * 1.01 },
  { value: 'ten', label: '10 M', b: 10 },
  { value: 'hundred', label: '100 M', b: 100 },
  { value: 'sun', label: 'Grazing the Sun', b: SUN_B },
] as const;

export function DeflectionDemo() {
  const [logB, setLogB] = useState(1);
  const b = 10 ** logB;
  const exact = deflectionExact(b);
  const weak = deflectionWeak(b);
  const second = deflectionWeak(b, true);
  const preset = PRESETS.find((p) => Math.abs(Math.log10(p.b) - logB) < 1e-6)?.value ?? '';

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.7, HI], [-6, 1.5], { left: 56, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6], [-6, -4, -2, 0], { xLabel: 'impact parameter b (M)', yLabel: 'bending (radians)', fmtX: pow10, fmtY: pow10 });
      const ex: [number, number][] = [];
      const wk: [number, number][] = [];
      const s2: [number, number][] = [];
      for (let x = LO; x <= HI; x += 0.01) {
        const bb = 10 ** x;
        ex.push([x, Math.log10(deflectionExact(bb))]);
      }
      for (let x = 0.7; x <= HI; x += 0.02) {
        const bb = 10 ** x;
        wk.push([x, Math.log10(deflectionWeak(bb))]);
        s2.push([x, Math.log10(deflectionWeak(bb, true))]);
      }
      drawCurve(ctx, plot, wk, INK.newton, 1.6, [6, 4]);
      drawCurve(ctx, plot, s2, INK.exact, 1.4, [2, 3]);
      drawCurve(ctx, plot, ex, INK.light, 2.4);
      drawCurve(ctx, plot, [[Math.log10(B_CRIT), -6], [Math.log10(B_CRIT), 1.5]], INK.captured, 1, [4, 4]);
      label(ctx, 'captured', plot.x(0.72) + 2, plot.top + 10, INK.captured);
      const sx = plot.x(Math.log10(SUN_B));
      disc(ctx, sx, plot.y(Math.log10(deflectionExact(SUN_B))), 4, INK.data);
      label(ctx, 'Sun’s edge', sx - 6, plot.y(Math.log10(deflectionExact(SUN_B))) + 14, INK.data, 'right');
      disc(ctx, plot.x(logB), plot.y(Math.log10(exact)), 6, INK.light);
    },
    [logB],
  );

  const err1 = (weak - exact) / exact;
  const err2 = (second - exact) / exact;

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Light with impact parameter ${fmt(b, 2)} M is bent by ${fmt(exact, 4)} radians`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Impact parameter b" value={logB} displayValue={`${b < 1e4 ? fmt(b, 2) : b.toExponential(2)} M`} min={LO} max={HI} step={0.001} onValueChange={setLogB} />
        <OptionGroup aria-label="Presets" options={PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={preset} onValueChange={(v) => setLogB(Math.log10(PRESETS.find((p) => p.value === v)!.b))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={exact > 1e-3 ? `${fmt((exact * 180) / Math.PI, 2)}°` : `${fmt(exact / ARCSEC, 3)}″`} label="exact bending" tone="amber" />
          <DemoStat value={`${err1 >= 0 ? '+' : '−'}${fmt(Math.abs(err1) * 100, Math.abs(err1) < 1e-3 ? 4 : 2)}%`} label="error of 4M/b" tone="cyan" />
          <DemoStat value={`${err2 >= 0 ? '+' : '−'}${fmt(Math.abs(err2) * 100, Math.abs(err2) < 1e-3 ? 5 : 2)}%`} label="error with the 15πM²/4b² term" tone="fuchsia" />
          <DemoStat value={fmt(b / B_CRIT, 3)} label="b ÷ √27 M" />
        </div>
        <DemoCallout>
          {b > 1e5 ? (
            <>
              This far out, 4M/b is all you need. Light grazing the Sun has b = {SUN_B.toExponential(2)} M and is bent by {fmt(deflectionExact(SUN_B) / ARCSEC, 3)}″, twice what a Newtonian
              light particle would get. The eclipse expeditions of May 1919 measured it and made Einstein famous.
            </>
          ) : b > 30 ? (
            <>The weak-field formula is off by {fmt(Math.abs(err1) * 100, 2)}%; the second-order term brings the error down to {fmt(Math.abs(err2) * 100, 3)}%.</>
          ) : (
            <>
              Close to the hole the series fails: 4M/b says {fmt((weak * 180) / Math.PI, 1)}°, the exact bending is {fmt((exact * 180) / Math.PI, 1)}°. As b falls to √27 M the bending grows
              without limit, and below it the light is captured.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.light}>exact</Key>
          <Key colour={INK.newton} dashed>
            4M/b
          </Key>
          <Key colour={INK.exact} dashed>
            4M/b + 15πM²/(4b²)
          </Key>
        </Legend>
        <DemoNote>
          Exact bending: 2∫₀<sup>u₀</sup> du/√(1/b² − u²(1 − 2u)) − π, with the closest approach at u₀ = M/r<sub>min</sub>, evaluated by Gauss–Legendre quadrature after a substitution that removes the square-root
          singularity. The Sun’s edge uses its nominal radius 695,700 km.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
