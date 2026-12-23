'use client';

import React, { useMemo, useState } from 'react';
import { abs, arg, conj, cx, formatReal, formatTiny, isFinite2, mul } from '@/lib/complex/arithmetic';
import { laplacian, levelCurves, localMap } from '@/lib/complex/fields';
import { boxOf, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, FormulaInput, LabeledSlider, Legend, useFormula, useSettled } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Level curves of the real and imaginary parts, the angle at which they cross, and u_xx + u_yy. */

const VIEW = { re: 0, im: 0, half: 2.2 };
const PRESETS = [
  { label: 'z²', value: 'z^2' },
  { label: 'eᶻ', value: 'exp(z)' },
  { label: 'z + 1/z', value: 'z + 1/z' },
  { label: 'log z', value: 'log(z)' },
  { label: '1/z', value: '1/z' },
  { label: 'x² + i xy', value: 'Re(z)^2 + i*Re(z)*Im(z)' },
];

export function LevelCurves() {
  const [f, setF] = useFormula('z + 1/z');
  const [z, setZ] = useState(cx(1.1, 0.9));
  const [step, setStep] = useState(0.4);
  const g = useSettled(f, 60);
  const [us, vs] = useMemo(() => [
    levelCurves((x, y) => g.at(x, y).re, boxOf(VIEW), step, 90),
    levelCurves((x, y) => g.at(x, y).im, boxOf(VIEW), step, 90),
  ], [g, step]);
  const w = f.at(z.re, z.im);
  const { fx, fy } = localMap(f.at, z);
  const ok = isFinite2(w) && isFinite2(fx) && isFinite2(fy) && abs(w) < 1e6;
  const gu = cx(fx.re, fy.re);
  const gv = cx(fx.im, fy.im);
  const flat = abs(gu) < 1e-3 || abs(gv) < 1e-3;
  let angle = Math.abs((arg(mul(gv, conj(gu))) * 180) / Math.PI);
  if (angle > 90) angle = 180 - angle;
  const bend = (part: 're' | 'im') => laplacian((x, y) => f.at(x, y)[part], z.re, z.im, 2e-3);
  const [lu, lv] = [bend('re'), bend('im')];
  const steady = ok && Math.max(Math.abs(lu), Math.abs(lv)) < 1e-3 * Math.max(1, abs(w), abs(gu));
  const show = (v: number) => (!ok || !Number.isFinite(v) ? '–' : Math.abs(v) < 1e-3 * Math.max(1, abs(w), abs(gu)) ? '0.000' : Math.abs(v) < 1e-2 ? formatTiny(v) : formatReal(v, 3));
  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          label={`Level curves of the real and imaginary parts of ${f.text}`}
          handles={[{ id: 'z', label: 'The crossing point z', z, onMove: setZ, tag: 'z' }]}
          overlay={(pen) => {
            for (const [curves, colour] of [[us, INK.output], [vs, INK.path]] as const) {
              for (const { level, segments } of curves) {
                pen.ctx.save();
                pen.ctx.strokeStyle = colour;
                pen.ctx.lineWidth = Math.abs(level) < 1e-9 ? 2.4 : 1.1;
                pen.ctx.beginPath();
                for (const [a, b] of segments) {
                  pen.ctx.moveTo(pen.x(a.re), pen.y(a.im));
                  pen.ctx.lineTo(pen.x(b.re), pen.y(b.im));
                }
                pen.ctx.stroke();
                pen.ctx.restore();
              }
            }
            if (!ok || flat) return;
            // the two level curves through z leave at right angles to the gradients
            for (const [d, colour] of [[gu, INK.output], [gv, INK.path]] as const) {
              const l = (0.3 * VIEW.half) / abs(d);
              pen.line([cx(z.re - d.im * l, z.im + d.re * l), cx(z.re + d.im * l, z.im - d.re * l)], colour, { width: 3.5, halo: true });
            }
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <LabeledSlider label="spacing of the levels" value={step} min={0.1} max={1} step={0.05} displayValue={formatReal(step)} onValueChange={setStep} />
        <Legend items={[[INK.output, 'u = Re f constant'], [INK.path, 'v = Im f constant'], [INK.dim, 'thick lines: value 0']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ok && !flat ? `${formatReal(angle, 1)}°` : '–'} label="angle where the curves cross at z" />
          <DemoStat value={show(lu)} label="∂²u/∂x² + ∂²u/∂y²" />
          <DemoStat value={show(lv)} label="∂²v/∂x² + ∂²v/∂y²" />
        </div>
        <DemoCallout tone={ok && !steady ? 'rose' : undefined}>
          {!ok
            ? 'f has no value here. Move z.'
            : !steady
              ? 'The second slopes do not cancel here, so this u or v is not harmonic, and the function is not analytic. The curves have no reason to cross squarely.'
              : flat
                ? 'f′ is 0 at this point. The curves need not cross at a right angle here: several branches meet, evenly spread.'
                : 'The two families cross at a right angle, and for both u and v the bending along x exactly cancels the bending along y.'}
        </DemoCallout>
        <DemoNote>Both sums are measured by finite differences at z.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
