'use client';

import React, { useMemo, useState } from 'react';
import { abs, cx, formatComplex, formatReal, formatTiny, inv, sub } from '@/lib/complex/arithmetic';
import { circle, findSpecialPoints } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, OptionGroup, PortraitKey, useSettled } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Ask for any value w and find points close to 0 where f takes it, except when there are none. */

const CASES = {
  exp: { label: 'e^(1/z)', f: formula('exp(1/z)'), shifted: formula('exp(z) - w', ['w']) },
  sin: { label: 'sin(1/z)', f: formula('sin(1/z)'), shifted: formula('sin(z) - w', ['w']) },
  mixed: { label: 'e^(1/z)/z', f: formula('exp(1/z)/z'), shifted: formula('z*exp(z) - w', ['w']) },
};
type Id = keyof typeof CASES;
/** The search runs in u = 1/z, out to here. */
const REACH = 42;
const HALF = 0.32;

export function FindAnyValue() {
  const [id, setId] = useState<Id>('exp');
  const [w, setW] = useState(cx(-1.2, 0.8));
  const [r, setR] = useState(0.2);
  const { f, shifted, label } = CASES[id];
  const target = useSettled(w, 80);
  const answers = useMemo(() => {
    const box = { left: -REACH, right: REACH, bottom: -REACH, top: REACH };
    return findSpecialPoints(shifted, box, { cells: 30, limit: 80, at: (x, y) => shifted.at(x, y, [target]) })
      .filter((p) => p.order > 0 && abs(p.z) > 1e-6 && abs(p.z) <= REACH)
      .map((p) => inv(p.z))
      .sort((a, b) => abs(b) - abs(a));
  }, [shifted, target]);
  const close = answers.filter((z) => abs(z) <= r);
  const zero = abs(target) < 1e-9;
  const worst = Math.max(0, ...close.map((z) => abs(sub(f.at(z.re, z.im), target))));
  const snap = (z: { re: number; im: number }) => setW(Math.hypot(z.re, z.im) < 0.12 ? cx(0) : cx(z.re, z.im));
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={{ re: 0, im: 0, half: 3 }}
          paint={IDENTITY}
          label="Choose a value w"
          caption="The value you ask for, w"
          handles={[{ id: 'w', label: 'The wanted value w', z: w, onMove: snap, tag: 'w', colour: INK.white }]}
        />
        <Plane
          view={{ re: 0, im: 0, half: HALF }}
          paint={f}
          label={`Points near 0 where ${label} equals w`}
          caption={`Where ${label} takes it`}
          overlay={(pen) => {
            pen.line(circle(cx(0), r, 120), INK.path, { closed: true, halo: true });
            for (const z of answers) pen.dot(z, abs(z) <= r ? INK.white : '#94a3b8', 4);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={(Object.keys(CASES) as Id[]).map((k) => ({ value: k, label: CASES[k].label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="stay this close to 0" value={r} min={0.03} max={0.3} step={0.01} displayValue={formatReal(r)} onValueChange={setR} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setW(cx(0))}>w = 0</ActionButton>
          <ActionButton onClick={() => setW(cx(-1))}>w = −1</ActionButton>
          <ActionButton onClick={() => setW(cx(0, 2.5))}>w = 2.5i</ActionButton>
        </div>
        <Legend items={[[INK.path, 'the disc you allow'], [INK.white, 'solutions inside it']]} />
        <PortraitKey />
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          <strong>{close.length} solutions found within {formatReal(r)} of 0.</strong>
          <ul className="mt-1 font-mono text-xs leading-relaxed">
            {close.slice(-4).map((z, k) => <li key={k}>{label} = w at z = {formatComplex(z, 5)}</li>)}
          </ul>
          {close.length > 0 && <p className="mt-1 text-xs text-muted-foreground">Putting them back into the formula gives w with an error of at most {formatTiny(worst)}.</p>}
        </div>
        <DemoCallout tone={close.length ? undefined : 'rose'}>
          {close.length
            ? 'Shrink the disc. There are always solutions left inside, infinitely many of them. The search shows only those at least 0.024 from 0.'
            : zero && id !== 'sin'
              ? 'The one value that is never taken. An exponential is never 0, here or anywhere, and Picard’s theorem allows one exception like this and no more.'
              : 'None at this distance, among those far enough from 0 for the search to reach. Widen the disc a little.'}
        </DemoCallout>
        <DemoNote>The search runs over u = 1/z with |u| up to {REACH}, by counting the turns of the function round small cells.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const IDENTITY = formula('z');
