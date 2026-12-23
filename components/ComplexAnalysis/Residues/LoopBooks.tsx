'use client';

import React, { useMemo } from 'react';
import { cx, formatComplex, isFinite2, scale } from '@/lib/complex/arithmetic';
import { balance, singularitiesOf } from '@/lib/complex/bookkeeping';
import { integratePath } from '@/lib/complex/contour';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, ellipsePath, FormulaInput, Legend, PortraitKey, tidyZero, TwoSides, useFormula, useLoopPath } from '../shared/kit';
import { drawPath, loopHandle, LoopTools, onlyAnalytic } from '../shared/loops';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Draw any loop. One side integrates along it, the other counts turns and adds residues. */

const HALF = 3;
const VIEW = { re: 0, im: 0, half: HALF };
const PRESETS = [
  { label: '(z + 2)/(z(z² + 1))', value: '(z+2)/(z*(z^2+1))' },
  { label: 'eᶻ/(z − 1)²', value: 'exp(z)/(z-1)^2' },
  { label: 'e^(1/z)', value: 'exp(1/z)' },
  { label: '1/sin(πz)', value: '1/sin(pi*z)' },
  { label: 'Γ(z)', value: 'gamma(z)' },
  { label: 'z² eᶻ', value: 'z^2*exp(z)' },
];

export function LoopBooks() {
  const [f, setF] = useFormula('(z+2)/(z*(z^2+1))');
  const state = useLoopPath(ellipsePath(cx(0.1, 0.6), 1.3, 1.1, 0.4));
  const { loop, drawing, onStroke } = state;
  const list = singularitiesOf(f, HALF + 0.6);
  const books = useMemo(() => balance(list, loop), [list, loop]);
  const integral = useMemo(() => integratePath(f.at, loop, { closed: true }), [f, loop]);
  const real = books.entries.filter((e) => e.kind !== 'removable');
  const inside = real.filter((e) => e.winding !== 0);
  const unknown = inside.find((e) => !isFinite2(e.residue));
  const ok = !books.touches && integral.ok && !unknown;
  const strange = inside.find((e) => Math.abs(e.winding) > 1 || e.winding < 0);
  const silent = inside.length > 0 && inside.every((e) => Math.hypot(e.residue.re, e.residue.im) < 1e-9);
  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text} with a loop`}
          drawing={drawing}
          onStroke={onStroke}
          handles={[loopHandle(state)]}
          overlay={(pen) => {
            drawPath(pen, loop);
            for (const e of real) {
              pen.dot(e.z, e.winding ? INK.exact : INK.background, 5.5);
              if (e.winding) pen.text(e.z, formatComplex(tidyZero(e.residue, 1e-6)), INK.exact, { dx: 9, dy: -9 });
            }
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={onlyAnalytic} />
        <LoopTools state={state} />
        <Legend items={[[INK.path, 'your loop'], [INK.exact, 'singularities it goes round, with their residues'], ['#475569', 'singularities it misses']]} />
        <PortraitKey />
        {inside.length > 0 && (
          <div className="overflow-x-auto rounded-lg" style={{ background: INK.background }}>
            <table className="w-full min-w-[18rem] text-left text-xs tabular-nums text-slate-200">
              <thead className="text-slate-400">
                <tr>
                  <th className="px-2 py-2 font-medium">point</th>
                  <th className="px-2 py-2 font-medium">residue</th>
                  <th className="px-2 py-2 font-medium">turns</th>
                  <th className="px-2 py-2 font-medium">turns × residue</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {inside.slice(0, 10).map((e, k) => (
                  <tr key={k} className="border-t border-white/10">
                    <td className="px-2 py-1.5">{formatComplex(tidyZero(e.z, 1e-6))}</td>
                    <td className="px-2 py-1.5" style={{ color: INK.exact }}>{formatComplex(tidyZero(e.residue, 1e-6), 4)}</td>
                    <td className="px-2 py-1.5">{String(e.winding).replace('-', '−')}</td>
                    <td className="px-2 py-1.5">{formatComplex(tidyZero(scale(e.residue, e.winding), 1e-6), 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <TwoSides left={ok ? integral.value : null} right={ok ? books.total : null} leftLabel="∮ f(z) dz, added up along the loop" rightLabel="2πi × the sum in the last column" />
        <DemoCallout tone={ok ? undefined : 'rose'}>
          {unknown && !books.touches
            ? `The residue at ${formatComplex(tidyZero(unknown.z, 1e-6))} could not be measured: other singularities crowd round that point. Go round something else.`
            : !ok
            ? 'The loop runs into a singularity, so the integral has no value. Move it a little.'
            : !inside.length
              ? 'Nothing inside, and the integral is 0. That is Cauchy’s theorem.'
              : strange
                ? `The loop goes round ${formatComplex(tidyZero(strange.z, 1e-6))} ${strange.winding < 0 ? 'clockwise, which counts as negative' : `${strange.winding} times, and the residue is counted that often`}.`
                : silent
                  ? 'There are singularities inside, but their residues are 0, and they leave no trace in the integral.'
                  : 'The left side visited thousands of points along the loop. The right side looked only at the marked points. They agree.'}
        </DemoCallout>
        <DemoNote>Residues are measured on small circles round each point and turns are counted from the angle swept. Neither uses the integral along your loop. A loop that leaves the window may pick up singularities the search has not seen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
