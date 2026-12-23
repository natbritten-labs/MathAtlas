'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, isFinite2, mul, scale, sub, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { integratePath, resample } from '@/lib/complex/contour';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, FormulaInput, LabeledSlider, Legend, OptionGroup, PortraitKey, smooth, TwoSides, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { drawPath } from '../shared/loops';
import { Plane } from '../shared/Plane';

/** ∫ f(z) dz as what it is: the sum of many small arrows f(z)·Δz, laid head to tail. */

const VIEW = { re: 0, im: 0, half: 2.2 };
const PRESETS = [
  { label: '1/z', value: '1/z' },
  { label: 'z', value: 'z' },
  { label: 'z²', value: 'z^2' },
  { label: 'eᶻ', value: 'exp(z)' },
  { label: 'conj(z)', value: 'conj(z)' },
];
const PATHS = {
  arc: Array.from({ length: 81 }, (_, k) => cx(1.4 * Math.cos((Math.PI * k) / 80), 1.4 * Math.sin((Math.PI * k) / 80))),
  under: Array.from({ length: 81 }, (_, k) => cx(1.4 * Math.cos((Math.PI * k) / 80), -1.4 * Math.sin((Math.PI * k) / 80))),
  corner: resample([cx(1.4), cx(1.4, 1.5), cx(-1.4, 1.5), cx(-1.4)], 81),
};
type PathName = keyof typeof PATHS | 'drawn';

export function AddSmallArrows() {
  const [f, setF] = useFormula('1/z');
  const [name, setName] = useState<PathName>('corner');
  const [path, setPath] = useState<Complex[]>(PATHS.corner);
  const [drawing, setDrawing] = useState(false);
  const [n, setN] = useState(12);
  const knots = resample(path, n + 1);
  const terms = knots.slice(1).map((z, k) => {
    const step = sub(z, knots[k]);
    const m = scale(add(z, knots[k]), 0.5);
    return { m, step, term: mul(f.at(m.re, m.im), step) };
  });
  const sums: Complex[] = [ZERO];
  for (const t of terms) sums.push(add(sums[sums.length - 1], t.term));
  const total = sums[sums.length - 1];
  const exact = useMemo(() => integratePath(f.at, path, { tol: 1e-8 }), [f, path]);
  const ok = sums.every(isFinite2) && abs(total) < 1e6;
  const pts = ok ? [...sums, ...(exact.ok ? [exact.value] : [])] : [ZERO];
  const [x0, x1] = [Math.min(...pts.map((p) => p.re)), Math.max(...pts.map((p) => p.re))];
  const [y0, y1] = [Math.min(...pts.map((p) => p.im)), Math.max(...pts.map((p) => p.im))];
  const half = Math.max(0.6, 0.62 * Math.max(x1 - x0, y1 - y0));
  const bend = (which: 0 | 1) => (to: Complex) => {
    const by = sub(to, path[which ? path.length - 1 : 0]);
    setName('drawn');
    setPath((p) => p.map((z, k) => add(z, scale(by, which ? k / (p.length - 1) : 1 - k / (p.length - 1)))));
  };
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text} with a path cut into ${n} steps`}
          caption="The path, in small steps Δz"
          drawing={drawing}
          onStroke={(p) => {
            setDrawing(false);
            setName('drawn');
            setPath(resample(smooth(p), 81));
          }}
          handles={[{ id: 'a', label: 'The start of the path', z: path[0], onMove: bend(0), colour: INK.path, tag: 'a' }, { id: 'b', label: 'The end of the path', z: path[path.length - 1], onMove: bend(1), colour: INK.path, tag: 'b' }]}
          overlay={(pen) => {
            drawPath(pen, path, INK.path, { closed: false });
            if (n <= 60) for (const t of terms) pen.dot(t.m, INK.white, 2.5);
          }}
        />
        <Plane
          view={{ re: (x0 + x1) / 2, im: (y0 + y1) / 2, half }}
          label="The arrows f(z)Δz laid head to tail"
          caption="The arrows f(z)Δz, head to tail"
          overlay={(pen) => {
            if (!ok) return;
            pen.arrow(ZERO, total, INK.measured, 4);
            sums.slice(1).forEach((s, k) => pen.arrow(sums[k], s, INK.output, n > 40 ? 1.2 : 1.8));
            pen.dot(ZERO, INK.white, 3);
            if (exact.ok) pen.dot(exact.value, INK.exact, 5);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <OptionGroup aria-label="Path" options={[{ value: 'arc', label: 'over the top' }, { value: 'under', label: 'underneath' }, { value: 'corner', label: 'round the corners' }, ...(name === 'drawn' ? [{ value: 'drawn' as const, label: 'yours' }] : [])]} value={name} onValueChange={(v) => {
          setName(v);
          if (v !== 'drawn') setPath(PATHS[v]);
        }} />
        <ActionButton primary onClick={() => setDrawing(!drawing)}>{drawing ? 'Cancel drawing' : 'Draw a path'}</ActionButton>
        <LabeledSlider label="number of steps" value={n} min={1} max={200} onValueChange={setN} />
        <Legend items={[[INK.output, 'one step’s f(z)Δz'], [INK.measured, 'their sum'], [INK.exact, 'the integral']]} />
        <PortraitKey />
        <TwoSides left={ok ? total : null} right={exact.ok ? exact.value : null} leftLabel={`sum of ${n} arrow${n === 1 ? '' : 's'}`} rightLabel="the integral, to within 0.000001" digits={5} tolerance={1e-3} />
        <DemoCallout tone={exact.ok ? undefined : 'rose'}>
          {!exact.ok
            ? 'The path runs into a point where f is infinite, and the integral has no value. Move it.'
            : (name === 'arc' || name === 'corner') && f.text === '1/z'
              ? 'From 1.4 to −1.4 over the top, by the arc or round the corners, ∫ dz/z = πi. Now go underneath.'
              : name === 'under' && f.text === '1/z'
                ? 'Same ends, same function, and the answer is −πi. The path matters here, because 0 lies between the two.'
                : 'Each step contributes an arrow f(z)Δz: the step itself, turned and stretched by f(z). More steps, and the sum settles.'}
        </DemoCallout>
        <DemoNote>f is taken at the middle of each step.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
