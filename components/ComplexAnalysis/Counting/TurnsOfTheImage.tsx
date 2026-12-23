'use client';

import React, { useMemo, useState } from 'react';
import { cx, isFinite2, type Complex } from '@/lib/complex/arithmetic';
import { distanceToPath, windingNumber } from '@/lib/complex/contour';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { findSpecialPoints, turnsAlong } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';
import { circlePath, DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, Legend, PortraitKey, useFormula, useLoopPath } from '../shared/kit';
import { drawPath, loopHandle, LoopTools, onlyAnalytic } from '../shared/loops';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { middleSize, squash } from '../shared/squash';

/** Walk z round a loop, watch f(z) go round 0, and compare with the zeros and poles inside. */

const VIEW = { re: 0, im: 0, half: 2.6 };
const WHEEL = formula('z');
const PRESETS = [
  { label: 'z³ − 1', value: 'z^3 - 1' },
  { label: '(z² + 1)/(z − 1)', value: '(z^2+1)/(z-1)' },
  { label: 'z²(z + 1)/(z − 1)³', value: 'z^2*(z+1)/(z-1)^3' },
  { label: 'sin(2z)', value: 'sin(2z)' },
  { label: 'eᶻ', value: 'exp(z)' },
];

export function TurnsOfTheImage() {
  const [f, setF] = useFormula('z^3 - 1');
  const state = useLoopPath(circlePath(cx(0.35, 0.1), 1.2));
  const { loop, drawing, onStroke } = state;
  const [walked, setWalked] = useState(60);
  const points = useMemo(() => findSpecialPoints(f, { left: -4, right: 4, bottom: -4, top: 4 }), [f]);
  const inside = points.map((p) => ({ ...p, w: windingNumber(loop, p.z) ?? 0 }));
  const touching = points.some((p) => distanceToPath(p.z, loop) < 0.01);
  const crowded = singularitiesOf(f, 4).some((s) => (s.kind === 'essential' || s.kind === 'crowded') && windingNumber(loop, s.z));
  const zeros = inside.filter((p) => p.order > 0).reduce((s, p) => s + p.w * p.order, 0);
  const poles = inside.filter((p) => p.order < 0).reduce((s, p) => s - p.w * p.order, 0);
  const turns = useMemo(() => turnsAlong(f.at, [...loop, loop[0]]), [f, loop]);
  const image = useMemo(() => {
    const out: Complex[] = [];
    loop.forEach((a, k) => {
      const b = loop[(k + 1) % loop.length];
      for (let j = 0; j < 4; j++) out.push(f.at(a.re + ((b.re - a.re) * j) / 4, a.im + ((b.im - a.im) * j) / 4));
    });
    return out;
  }, [f, loop]);
  const ok = !touching && turns !== null && image.every(isFinite2);
  const mid = middleSize(image);
  const upTo = Math.round((walked / 100) * loop.length);
  const here = loop[upTo % loop.length];
  const drawn = ok ? image.map((w) => squash(w, mid)) : [];
  const minus = (n: number) => String(n).replace('-', '−');
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text} with a loop`}
          caption="z goes round your loop"
          drawing={drawing}
          onStroke={onStroke}
          handles={[loopHandle(state)]}
          overlay={(pen) => {
            drawPath(pen, loop);
            for (const p of inside) pen.dot(p.z, p.order > 0 ? INK.white : INK.background, 5);
            pen.dot(here, INK.input, 7);
          }}
        />
        <Plane
          view={{ re: 0, im: 0, half: 2.2 }}
          axes={false}
          paint={WHEEL}
          label="The image of the loop"
          caption="f(z) goes round 0. Far distances are squashed, directions are true"
          overlay={(pen) => {
            if (!ok) return;
            pen.line(drawn, 'rgba(10,10,26,0.5)', { width: 1.5, closed: true });
            pen.line(drawn.slice(0, 4 * upTo + 1), INK.white, { width: 3, halo: true });
            pen.dot(cx(0), INK.background, 5);
            pen.dot(drawn[(4 * upTo) % drawn.length], INK.input, 7);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={onlyAnalytic} />
        <LoopTools state={state} />
        <LabeledSlider label="walk the loop" value={walked} min={0} max={100} displayValue={`${walked}%`} onValueChange={setWalked} />
        <Legend items={[[INK.input, 'z, and f(z)'], [INK.white, 'zeros of f'], ['#475569', 'poles of f']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ok ? minus(turns) : '–'} label="turns of f(z) round 0" />
          <DemoStat value={ok ? minus(zeros) : '–'} label="zeros inside, with order" />
          <DemoStat value={ok ? minus(poles) : '–'} label="poles inside, with order" />
        </div>
        <DemoCallout tone={ok ? undefined : 'rose'}>
          {!ok
            ? 'The loop passes through a zero or a pole, and the turns cannot be counted. Move it.'
            : turns === zeros - poles
              ? `${minus(zeros)} − ${poles < 0 ? `(${minus(poles)})` : poles} = ${minus(turns)}. ${zeros === 0 && poles === 0 ? 'Nothing inside, and the image never gets round 0.' : 'The count needs only the values on the loop: from there you can tell how many zeros are inside without finding one.'}`
              : crowded
                ? 'The loop goes round a singularity that is not a pole, and the count of zeros minus poles needs every singularity inside to be a pole.'
                : 'Not every zero and pole inside was found: the search covers |Re z|, |Im z| < 4 and stops at 60 points. The counts on the right are incomplete.'}
        </DemoCallout>
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
