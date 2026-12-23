'use client';

import React, { useMemo, useRef, useState } from 'react';
import { abs, add, cx, formatReal, isFinite2, polar, TAU } from '@/lib/complex/arithmetic';
import { hasCuts } from '@/lib/complex/bookkeeping';
import { circle, findSpecialPoints, turnsAlong } from '@/lib/complex/find';
import { tryFormula, type Formula } from '@/lib/complex/formula';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, Legend, PortraitKey, useFormula, useLoop } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { middleSize, squash } from '../shared/squash';

/** Rouché's theorem: you walk round a lamp post holding a dog on a lead that is shorter than your distance to it. */

const VIEW = { re: 0, im: 0, half: 2.6 };
const N = 480;
const F_PRESETS = [
  { label: '4z²', value: '4z^2' },
  { label: 'z⁵', value: 'z^5' },
  { label: '3z', value: '3z' },
];
const G_PRESETS = [
  { label: 'z⁵ + 1', value: 'z^5 + 1' },
  { label: '4z² + 1', value: '4z^2 + 1' },
  { label: 'eᶻ', value: 'exp(z)' },
];
const entire = (f: Formula) => {
  if (!f.analytic) return 'Both functions have to be analytic, so no conj, Re, Im, arg or |z|';
  if (hasCuts(f)) return 'This formula has a branch cut. Use one without log, roots or inverse functions';
  const box = { left: -3, right: 3, bottom: -3, top: 3 };
  if (findSpecialPoints(f, box, { cells: 20 }).some((p) => p.order < 0)) return 'This formula has a pole in the picture. The theorem here is for functions without poles inside the circle';
  return null;
};

export function DogOnALead() {
  const [f, setF] = useFormula('4z^2');
  const [g, setG] = useFormula('z^5 + 1');
  const [r, setR] = useState(1);
  const [t, setT] = useState(20);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const both = useMemo(() => tryFormula(`(${f.source}) + (${g.source})`).value ?? f, [f, g]);
  useLoop(box, running, (dt) => setT((v) => (v + 14 * dt) % 100));
  const ring = useMemo(() => Array.from({ length: N + 1 }, (_, k) => {
    const z = polar(r, (TAU * k) / N);
    const you = f.at(z.re, z.im);
    return { you, dog: add(you, g.at(z.re, z.im)), lead: abs(g.at(z.re, z.im)) / abs(you) };
  }), [f, g, r]);
  const longest = Math.max(...ring.map((p) => p.lead));
  const short = longest < 1;
  const loop = circle(cx(0), r, 120);
  const count = (h: Formula) => turnsAlong(h.at, [...loop, loop[0]]);
  const [mine, dogs] = [count(f), count(both)];
  const ok = ring.every((p) => isFinite2(p.you) && isFinite2(p.dog)) && mine !== null && dogs !== null;
  const mid = middleSize(ring.map((p) => p.you));
  const at = ring[Math.round((t / 100) * N)];
  const zeros = useMemo(() => findSpecialPoints(both, { left: -2.6, right: 2.6, bottom: -2.6, top: 2.6 }).filter((p) => p.order > 0), [both]);
  // the picture squashes distances, so the lead is drawn as the image of a straight one
  const lead = Array.from({ length: 25 }, (_, k) => squash(add(at.you, cx(((at.dog.re - at.you.re) * k) / 24, ((at.dog.im - at.you.im) * k) / 24)), mid));
  return (
    <DemoFrame>
      <div ref={box} className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} paint={both} label={`Phase portrait of ${both.text} with a circle`} caption="f + g, with its zeros" overlay={(pen) => {
          pen.line(loop, INK.path, { closed: true, halo: true });
          for (const p of zeros) pen.dot(p.z, INK.white, 5);
          pen.dot(polar(r, (TAU * t) / 100), INK.input, 7);
        }} />
        <Plane view={{ re: 0, im: 0, half: 2.2 }} axes={false} label="You and the dog walking round 0" caption="You at f(z), the dog at f(z) + g(z), the lamp post at 0" overlay={(pen) => {
          if (!ok) return;
          pen.line(ring.map((p) => squash(p.dog, mid)), INK.output, { width: 1.5 });
          pen.line(ring.map((p) => squash(p.you, mid)), INK.input, { width: 1.5 });
          pen.line(lead, short ? INK.white : INK.bad, { width: 2 });
          pen.dot(cx(0), INK.path, 6);
          pen.dot(squash(at.you, mid), INK.input, 8);
          pen.dot(squash(at.dog, mid), INK.output, 6);
        }} />
      </div>
      <DemoControls>
        <FormulaInput name="f(z)" formula={f} onChange={setF} presets={F_PRESETS} check={entire} />
        <FormulaInput name="g(z)" formula={g} onChange={setG} presets={G_PRESETS} check={entire} />
        <LabeledSlider label="radius of the circle" value={r} min={0.2} max={2.5} step={0.05} displayValue={formatReal(r)} onValueChange={setR} />
        <LabeledSlider label="walk" value={Math.round(t)} min={0} max={100} displayValue={`${Math.round(t)}%`} onValueChange={(v) => {
          setRunning(false);
          setT(v);
        }} />
        <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Walk'}</ActionButton>
        <Legend items={[[INK.input, 'you, f(z)'], [INK.output, 'the dog, f(z) + g(z)'], [INK.path, 'the lamp post, 0']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Number.isFinite(longest) ? formatReal(Math.min(999, longest), 2) : '–'} label="longest lead ÷ your distance to the post" alarming={!short} />
          <DemoStat value={ok ? String(mine) : '–'} label="zeros of f inside" />
          <DemoStat value={ok ? String(dogs) : '–'} label="zeros of f + g inside" />
        </div>
        <DemoCallout tone={short ? undefined : 'rose'}>
          {!ok
            ? 'One of the curves runs through 0. Change the radius.'
            : short
              ? `The lead never reaches the post, so the dog has to go round it as often as you do: ${mine === 1 ? 'once' : mine === 2 ? 'twice' : `${mine} times`}. That makes the numbers of zeros equal.`
              : mine === dogs
                ? 'The lead is long enough somewhere for the dog to pass the post on the other side. The counts happen to agree, but the theorem promises nothing here.'
                : 'The lead is too long, and the dog has gone round the post a different number of times. The theorem does not apply on this circle.'}
        </DemoCallout>
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
