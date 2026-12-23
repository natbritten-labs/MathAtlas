'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, arg, cx, formatComplex, formatTiny, polar, sub, TAU, type Complex } from '@/lib/complex/arithmetic';
import { chainOfDiscs } from '@/lib/complex/continuation';
import { phaseCss } from '@/lib/complex/portrait';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, FormulaInput, LabeledSlider, Legend, OptionGroup, PortraitKey, smooth, tidyZero, useFormula, useSettled } from '../shared/kit';
import { drawPath } from '../shared/loops';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { usePalette } from '../shared/usePalette';

/** A function carried along a path by overlapping power series. Different paths can end with different values. */

const VIEW = { re: 0, im: 0, half: 2.4 };
const PRESETS = [
  { label: '√z', value: 'sqrt(z)' },
  { label: 'log z', value: 'log(z)' },
  { label: '1/(1 − z)', value: '1/(1-z)' },
  { label: '√(z² + 1)', value: 'sqrt(z^2+1)' },
];
const arc = (from: number, to: number, r = 1.3) => Array.from({ length: 121 }, (_, k) => polar(r, from + ((to - from) * k) / 120));
const PATHS: Record<string, Complex[]> = {
  'over the top': arc(0, Math.PI),
  'underneath': arc(0, -Math.PI),
  'once round': arc(0, TAU),
  'twice round': arc(0, 2 * TAU),
  'straight at 0': [cx(1.3), cx(-1.3)],
};

export function ChainOfDiscs() {
  const [f, setF] = useFormula('sqrt(z)');
  const [name, setName] = useState('over the top');
  const [path, setPath] = useState(PATHS['over the top']);
  const [drawing, setDrawing] = useState(false);
  const [shown, setShown] = useState(100);
  const palette = usePalette();
  const settled = useSettled(path, 40);
  const chain = useMemo(() => chainOfDiscs(f, settled), [f, settled]);
  const count = Math.max(1, Math.ceil((shown / 100) * chain.discs.length));
  const discs = chain.discs.slice(0, count);
  const first = chain.discs.at(0);
  const last = discs.at(-1);
  const worst = Math.max(0, ...discs.map((d) => d.mismatch));
  const at = last?.centre ?? path[0];
  const plain = f.at(at.re, at.im);
  const value = last?.coefficients[0];
  const agrees = (d: (typeof discs)[number]) => {
    const carried = d.coefficients[0];
    return carried !== undefined && abs(sub(f.at(d.centre.re, d.centre.im), carried)) < 1e-6 * (1 + abs(carried));
  };
  const same = last !== undefined && agrees(last);
  const wandered = !discs.every(agrees);
  const done = count === chain.discs.length;
  return (
    <DemoFrame>
      <div className="p-3 sm:p-4">
        <div className="mx-auto max-w-xl">
          <Plane view={VIEW} paint={f} label={`Phase portrait of ${f.text} with a chain of discs`} drawing={drawing} onStroke={(p) => {
            setDrawing(false);
            if (p.length < 4) return;
            setName('');
            setPath(smooth(p));
            setShown(100);
          }} overlay={(pen) => {
            for (const d of discs) {
              const ring = Array.from({ length: 73 }, (_, k) => add(d.centre, polar(Math.min(d.radius, 40), (TAU * k) / 72)));
              pen.line(ring, 'rgba(255,255,255,0.8)', { width: 1.2, fill: 'rgba(255,255,255,0.07)' });
            }
            drawPath(pen, path, INK.path, { closed: false });
            for (const d of discs) if (d.coefficients[0]) pen.dot(d.centre, phaseCss(arg(d.coefficients[0]), palette), 6);
          }} />
        </div>
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={(g) => (g.analytic ? null : 'Only an analytic function can be continued, so no conj, Re, Im, arg or |z|')} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setDrawing(!drawing)}>{drawing ? 'Cancel drawing' : 'Draw a path'}</ActionButton>
          <OptionGroup aria-label="Path" className="flex-wrap" options={Object.keys(PATHS).map((k) => ({ value: k, label: k }))} value={name} onValueChange={(k) => {
            setName(k);
            setPath(PATHS[k]);
            setDrawing(false);
            setShown(100);
          }} />
        </div>
        <LabeledSlider label="how far along" value={shown} min={1} max={100} displayValue={`${count} of ${chain.discs.length}`} onValueChange={setShown} />
        <Legend items={[[INK.path, 'the path'], [INK.white, 'discs where each series converges'], ['#94a3b8', 'centres, in the colour of the value carried there']]} />
        <DemoNote>What is drawn: each disc’s series is computed from the formula at its centre, on the branch reached by continuity, and then compared with its neighbour where the two overlap. In theory the first series determines all the others. In practice a computer keeps finitely many terms of it, and if each series is made only from the one before, those terms are used up within three or four discs.</DemoNote>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={first?.coefficients[0] ? formatComplex(tidyZero(first.coefficients[0], 1e-6), 3) : '–'} label="value at the start" />
          <DemoStat value={value ? formatComplex(tidyZero(value, 1e-6), 3) : '–'} label="value carried to the last centre" />
          <DemoStat value={formatComplex(tidyZero(plain, 1e-6), 3)} label="what the formula’s own branch gives there" alarming={!same} />
          <DemoStat value={formatTiny(worst)} label="largest disagreement between neighbouring series" />
        </div>
        <DemoCallout tone={chain.stuck && done ? 'rose' : undefined}>
          {!first
            ? 'The function has no power series at the start of this path. Choose another function or another path.'
            : chain.stuck && done
            ? 'The discs shrink as the path nears a singularity, and the chain cannot get past it. Go round.'
            : same && wandered
              ? 'The value left the formula’s branch on the way and has come back to it. The rest of the path undid the change.'
            : same
              ? 'The value carried along the path is the one the formula gives. Try a path that goes round a branch point.'
              : 'The chain has arrived on another branch. Each neighbour agrees with the next, and still the last value is not the formula’s. The picture underneath jumps where the path crossed the cut. The chain did not.'}
        </DemoCallout>
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
