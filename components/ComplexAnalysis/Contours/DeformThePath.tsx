'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatComplex, isFinite2, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { balance, singularitiesOf } from '@/lib/complex/bookkeeping';
import { integratePath } from '@/lib/complex/contour';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, Legend, PortraitKey, tidyZero, TwoSides, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { drawPath, noCuts } from '../shared/loops';
import { Plane } from '../shared/Plane';

/** Two paths with the same ends: bend one and see when its integral changes. */

const VIEW = { re: 0, im: 0, half: 2.4 };
const [A, B] = [cx(-2, 0), cx(2, 0)];
const PRESETS = [
  { label: 'z² + 1', value: 'z^2 + 1' },
  { label: '1/(z − 0.8i)', value: '1/(z - 0.8i)' },
  { label: '1/(z² + 1)', value: '1/(z^2 + 1)' },
  { label: '1/(z − i)²', value: '1/(z - i)^2' },
  { label: 'conj(z)', value: 'conj(z)' },
];
const START = [cx(-0.9, 0.5), cx(0, 0.4), cx(0.9, 0.5)];

/** A smooth curve through the ends and three movable points. */
function curve(mid: readonly Complex[]): Complex[] {
  const p = [A, ...mid, B];
  const at = (k: number) => p[Math.max(0, Math.min(p.length - 1, k))];
  const out: Complex[] = [];
  for (let k = 0; k < p.length - 1; k++) {
    for (let j = 0; j < 24; j++) {
      const t = j / 24;
      const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
      const w = [(-t + 2 * t * t - t ** 3) / 2, (2 - 5 * t * t + 3 * t ** 3) / 2, (t + 4 * t * t - 3 * t ** 3) / 2, (t ** 3 - t * t) / 2];
      out.push([a, b, c, d].reduce((s, z, i) => add(s, scale(z, w[i])), cx(0)));
    }
  }
  return [...out, B];
}

export function DeformThePath() {
  const [f, setF] = useFormula('1/(z - 0.8i)');
  const [mid, setMid] = useState(START);
  const path = useMemo(() => curve(mid), [mid]);
  // a gently bowed reference path that meets none of the presets' poles
  const reference = useMemo(() => Array.from({ length: 49 }, (_, k) => cx(-2 + (4 * k) / 48, -0.35 * Math.sin((Math.PI * k) / 48))), []);
  const mine = useMemo(() => integratePath(f.at, path), [f, path]);
  const fixed = useMemo(() => integratePath(f.at, reference), [f, reference]);
  // out along the reference path, back along the reader's
  const loop = [...reference, ...path.slice(1, -1).reverse()];
  const list = f.analytic ? singularitiesOf(f, 3.2) : [];
  const books = balance(list, loop);
  const ok = mine.ok && fixed.ok && !books.touches && isFinite2(books.total);
  const gap = sub(fixed.value, mine.value);
  const poles = books.entries.filter((e) => e.kind !== 'removable');
  const between = poles.filter((e) => e.winding !== 0);
  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text} with two paths from −2 to 2`}
          handles={mid.map((z, k) => ({ id: `m${k}`, label: `Bend point ${k + 1}`, z, colour: INK.path, onMove: (to) => setMid((all) => all.map((v, j) => (j === k ? to : v))) }))}
          overlay={(pen) => {
            pen.line([...path, ...reference.slice().reverse()], 'transparent', { closed: true, fill: 'rgba(10, 10, 26, 0.28)' });
            drawPath(pen, reference, INK.white, { closed: false, arrows: 2 });
            drawPath(pen, path, INK.path, { closed: false });
            for (const p of poles) pen.dot(p.z, INK.background, 5);
            pen.dot(A, INK.white, 4);
            pen.dot(B, INK.white, 4);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={noCuts} />
        <Legend items={[[INK.path, 'your path'], [INK.white, 'a fixed path to compare with']]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ok ? formatComplex(tidyZero(mine.value), 4) : '–'} label="integral along your path" />
          <DemoStat value={ok ? formatComplex(tidyZero(fixed.value), 4) : '–'} label="integral along the fixed path" />
        </div>
        {f.analytic && <TwoSides left={ok ? gap : null} right={ok ? books.total : null} leftLabel="white integral minus yellow" rightLabel="2πi × residues between the paths" />}
        <DemoCallout tone={ok && f.analytic ? undefined : 'rose'}>
          {!ok
            ? 'One of the paths runs into a singularity, or too close to one to add up. Move it aside.'
            : !f.analytic
              ? 'This function is not analytic, and every change of path changes the integral. For conj(z) the difference is 2i times the area between the two paths.'
              : between.length === 0
                ? 'No singularity lies between the paths, and the two integrals agree. Bend yours as far as you like: nothing changes until you push it across one.'
                : abs(books.total) < 1e-9
                  ? between.length === 1
                    ? 'There is a singularity between the paths and the integrals still agree, because its residue is 0. It can be harmless in this way.'
                    : `There are ${between.length} singularities between the paths and the integrals still agree: what they contribute cancels.`
                  : 'Your path has crossed a singularity, and the integral jumped by a fixed amount. It will not change again until you cross another, or go back.'}
        </DemoCallout>
        <PortraitKey />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMid(START)}>below the poles</ActionButton>
          <ActionButton onClick={() => setMid([cx(-1.3, 1.5), cx(0, 2), cx(1.3, 1.5)])}>over the top</ActionButton>
          <ActionButton onClick={() => setMid([cx(-1.3, -1.5), cx(0, -2), cx(1.3, -1.5)])}>far underneath</ActionButton>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
