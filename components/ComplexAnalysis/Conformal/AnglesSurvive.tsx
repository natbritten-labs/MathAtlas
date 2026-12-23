'use client';

import React, { useState } from 'react';
import { abs, add, arg, cx, formatComplex, formatReal, isFinite2, polar, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { localMap } from '@/lib/complex/fields';
import { findSpecialPoints } from '@/lib/complex/find';
import { derivative } from '@/lib/complex/formula';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, Legend, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane, type Pen } from '../shared/Plane';

/** A grid and two curves crossing at a point, before and after f, with the angle measured both times. */

const VIEW = { re: 0, im: 0, half: 2.2 };
const PRESETS = [
  { label: 'z²', value: 'z^2' },
  { label: 'eᶻ', value: 'exp(z)' },
  { label: '(z − i)/(z + i)', value: '(z-i)/(z+i)' },
  { label: 'z + 1/z', value: 'z + 1/z' },
  { label: 'sin z', value: 'sin(z)' },
  { label: 'z + 0.4 conj(z)', value: 'z + 0.4*conj(z)' },
];
const STEP = 0.4;
const DETAIL = 40;
const TINY = 1e-4;

const degrees = (from: Complex, to: Complex) => ((((arg(to) - arg(from)) * 180) / Math.PI) % 360 + 360) % 360;
const signed = (d: number) => (d > 180 ? d - 360 : d);

/** The grid lines of a square patch round c. */
function patch(c: Complex): Complex[][] {
  const out: Complex[][] = [];
  for (let k = -4; k <= 4; k++) {
    const s = (k / 4) * 2 * STEP;
    const run = (j: number) => ((2 * j) / DETAIL - 1) * 2 * STEP;
    out.push(Array.from({ length: DETAIL + 1 }, (_, j) => cx(c.re + s, c.im + run(j))), Array.from({ length: DETAIL + 1 }, (_, j) => cx(c.re + run(j), c.im + s)));
  }
  return out;
}

/** Two arcs through c, bent so that they are plainly curves and not grid lines. */
const arc = (c: Complex, direction: number, bend: number): Complex[] =>
  Array.from({ length: 2 * DETAIL + 1 }, (_, j) => {
    const t = (j / DETAIL - 1) * 0.9;
    return add(c, add(polar(t, direction), polar(bend * t * t, direction + Math.PI / 2)));
  });

export function AnglesSurvive() {
  const [f, setF] = useFormula('z^2');
  const [z, setZ] = useState(cx(0.9, 0.6));
  const [first, setFirst] = useState(20);
  const [between, setBetween] = useState(60);
  const at = (p: Complex) => f.at(p.re, p.im);
  const w = at(z);
  const a1 = (first * Math.PI) / 180;
  const a2 = ((first + between) * Math.PI) / 180;
  const curves = [arc(z, a1, 0.25), arc(z, a2, -0.3)];
  const { a, b } = localMap(f.at, z);
  const size = abs(a) + abs(b);
  // the direction in which each image curve sets out from f(z), from a tiny step along it
  const leave = (t: number) => scale(sub(at(add(z, polar(TINY, t))), w), 1 / TINY);
  const [d1, d2] = [leave(a1), leave(a2)];
  const ok = [w, d1, d2, a, b].every(isFinite2) && abs(d1) > 0 && abs(d2) > 0;
  const after = ok ? signed(degrees(d1, d2)) : NaN;
  const slope = f.analytic ? derivative(f) : null;
  const box = { left: -2.2, right: 2.2, bottom: -2.2, top: 2.2 };
  const critical = slope ? findSpecialPoints(slope, box, { cells: 24 }).filter((p) => p.order > 0 && isFinite2(at(p.z))) : [];
  const on = critical.find((p) => abs(sub(p.z, z)) < 0.02);
  const keeps = ok && !on && abs(b) < 1e-4 * size;
  const grid = patch(z);
  const image = ok ? grid.map((c) => c.map(at)) : [];
  const reach = Math.min(1e6, Math.max(1e-3, ...image.flat().filter(isFinite2).map((p) => abs(sub(p, w))).sort((x, y) => x - y).slice(0, Math.floor(0.95 * image.flat().length))));
  const draw = (pen: Pen, lines: Complex[][], arcs: Complex[][], centre: Complex) => {
    for (const c of lines) pen.line(c, INK.axis, { width: 1 });
    pen.line(arcs[0], INK.input, { width: 3 });
    pen.line(arcs[1], INK.output, { width: 3 });
    pen.dot(centre, INK.white, 5);
  };
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} label="A grid and two curves crossing at z" caption="Two curves crossing at z" handles={[{ id: 'z', label: 'the crossing point z', z, onMove: setZ, tag: 'z' }]} overlay={(pen) => {
          for (const p of critical) {
            pen.dot(p.z, INK.bad, 5);
            pen.text(p.z, 'f′ = 0', INK.bad);
          }
          draw(pen, grid, curves, z);
        }} />
        <Plane view={{ re: ok ? w.re : 0, im: ok ? w.im : 0, half: 1.15 * reach }} label="Their images" caption={`Their images under ${f.text}`} overlay={(pen) => {
          if (ok) draw(pen, image, curves.map((c) => c.map(at)), w);
        }} />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <LabeledSlider label="direction of the first curve" value={first} min={-180} max={180} step={5} displayValue={`${first}°`} onValueChange={setFirst} />
        <LabeledSlider label="angle to the second" value={between} min={5} max={175} step={5} displayValue={`${between}°`} onValueChange={setBetween} />
        <Legend items={[[INK.input, 'first curve'], [INK.output, 'second curve'], [INK.bad, 'where f′ = 0']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${between}°`} label="angle at z" />
          <DemoStat value={ok ? `${formatReal(after, 1)}°` : '–'} label="angle at f(z), measured" alarming={ok && !keeps} />
          <DemoStat value={keeps ? formatComplex(a, 2) : '–'} label="f′(z): the common stretch and turn" />
        </div>
        <DemoCallout tone={ok && keeps ? undefined : 'rose'}>
          {!ok
            ? 'f has no usable value here. Move the point.'
            : on
              ? `f′(z) = 0 here, and the angle is multiplied by ${on.order + 1}. Squares near z fold up ${on.order + 1} times round f(z).`
              : keeps
                ? 'The angle is the same, and so is its sense. Large squares may bend out of shape, but each corner stays square.'
                : 'This function is not analytic, and the angle has changed. The amount depends on the two directions.'}
        </DemoCallout>
        {critical.length > 0 && !on && (
          <button type="button" className="rounded text-sm text-orange-700 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-current dark:text-orange-300" onClick={() => setZ(critical[0].z)}>
            Go to a point where f′ = 0
          </button>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
