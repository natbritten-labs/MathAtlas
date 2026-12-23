'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatComplex, formatReal, isFinite2, mul, polar, scale, sub, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import { derivative, type Formula } from '@/lib/complex/formula';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, FormulaInput, LabeledSlider, Legend, tidyZero, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { onlyAnalytic } from '../shared/loops';
import { Plane } from '../shared/Plane';

/** f, f′, f″, … at a, all read off from the same values of f on one circle, against the rules of differentiation. */

const VIEW = { re: 0, im: 0, half: 2.4 };
const ORDERS = 7;
const SAMPLES = 128;
const PRESETS = [
  { label: 'eᶻ', value: 'exp(z)' },
  { label: '1/(1 + z²)', value: '1/(1 + z^2)' },
  { label: 'sin z · cos z', value: 'sin(z)*cos(z)' },
  { label: 'z⁴ + 2iz', value: 'z^4 + 2i*z' },
];
const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));
const big = (z: Complex) => (abs(z) >= 1e5 ? 2 : 4);

export function EveryDerivative() {
  const [f, setF] = useFormula('1/(1 + z^2)');
  const [a, setA] = useState(cx(0.3, 0.2));
  const [r, setR] = useState(0.6);
  const values = Array.from({ length: SAMPLES }, (_, k) => {
    const z = add(a, polar(r, (TAU * k) / SAMPLES));
    return f.at(z.re, z.im);
  });
  const fine = values.every(isFinite2);
  const poles = singularitiesOf(f, 4.5).filter((s) => s.kind !== 'removable');
  const inside = poles.filter((p) => abs(sub(p.z, a)) < r);
  const top = Math.max(...values.map(abs));
  const chain = useMemo(() => {
    const out: (Formula | null)[] = [f];
    for (let n = 1; n < ORDERS; n++) {
      const last = out[n - 1];
      let next: Formula | null = null;
      try {
        next = last && derivative(last);
      } catch {
        next = null;
      }
      out.push(next);
    }
    return out;
  }, [f]);
  const rows = Array.from({ length: ORDERS }, (_, n) => {
    // n!/(2πi) ∮ f(ζ)/(ζ − a)^(n+1) dζ with ζ = a + re^(iθ) is n!/rⁿ times the average of f·e^(−inθ)
    const mean = scale(values.reduce((s, v, k) => add(s, mul(v, polar(1, (-TAU * k * n) / SAMPLES))), ZERO), 1 / SAMPLES);
    const loop = scale(mean, factorial(n) / r ** n);
    const direct = chain[n]?.at(a.re, a.im) ?? null;
    const bound = (factorial(n) * top) / r ** n;
    const known = direct && isFinite2(direct);
    return { n, loop, direct: known ? direct : null, bound, same: known && abs(sub(loop, direct)) < 1e-6 * Math.max(1, bound) };
  });
  const all = fine && rows.every((x) => x.same || !x.direct);
  return (
    <DemoFrame>
      <div className="mx-auto max-w-md p-3 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text} with a circle round a`}
          handles={[{ id: 'a', label: 'The point a', z: a, onMove: setA, tag: 'a' }]}
          overlay={(pen) => {
            pen.line(circle(a, r, 120), INK.path, { closed: true, halo: true });
            for (const p of poles) pen.dot(p.z, INK.background, 5);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={onlyAnalytic} />
        <LabeledSlider label="radius of the circle" value={r} min={0.1} max={2} step={0.05} onValueChange={setR} />
        <Legend items={[[INK.path, 'the only place where f is evaluated'], [INK.input, 'a, where the derivatives are wanted']]} />
        <div className="overflow-x-auto rounded-lg" style={{ background: INK.background }}>
          <table className="w-full min-w-[18rem] text-left text-xs tabular-nums text-slate-200">
            <thead className="text-slate-400">
              <tr>
                <th className="px-2 py-2 font-medium">order</th>
                <th className="px-2 py-2 font-medium">from the circle</th>
                <th className="px-2 py-2 font-medium">by the rules</th>
                <th className="px-2 py-2 text-right font-medium">n!M/rⁿ</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((x) => (
                <tr key={x.n} className="border-t border-white/10">
                  <td className="px-2 py-1.5">{x.n}</td>
                  <td className="px-2 py-1.5" style={{ color: INK.measured }}>{fine ? formatComplex(tidyZero(x.loop, 1e-6), big(x.loop)) : '–'}</td>
                  <td className="px-2 py-1.5" style={{ color: x.same ? INK.exact : INK.bad }}>{x.direct ? formatComplex(tidyZero(x.direct, 1e-6), big(x.direct)) : '–'}</td>
                  <td className="px-2 py-1.5 text-right">{fine ? formatReal(x.bound, x.bound < 100 ? 2 : 0) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={all && !inside.length ? undefined : 'rose'}>
          {!fine
            ? 'The circle runs through a singularity. Change its radius.'
            : inside.length
              ? 'There is a singularity inside the circle, and the first column has stopped being about f at a. Shrink the circle until the dark dot is outside.'
              : 'One set of values on one circle gives every derivative at a. The circle can be any size that keeps singularities out, and the numbers do not change.'}
        </DemoCallout>
        <DemoNote>M is the largest |f| on the circle. The last column is Cauchy’s bound: no derivative can exceed it in size.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
