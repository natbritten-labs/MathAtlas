'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { plus, polyText, show, times } from '@/lib/functions/format';
import { fromVertex, solveQuadratic } from '@/lib/functions/quadratics';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot, Rule } from '../shared/Plot';
import { Stage } from '../shared/ui';

const bracket = (h: number) => (Math.abs(h) < 1e-9 ? 'x' : `(x${plus(-h)})`);

/** One parabola with its three formulas kept in step while it is dragged about. */
export function ThreeForms() {
  const [h, setH] = useState(1);
  const [k, setK] = useState(-4);
  const [a, setA] = useState(1);
  const q = useMemo(() => fromVertex(a, h, k), [a, h, k]);
  const f = useMemo(() => (x: number) => a * (x - h) ** 2 + k, [a, h, k]);
  const roots = solveQuadratic(q);
  const real = roots.roots.map((r) => [r, 0] as const);
  const factored =
    roots.kind === 'two'
      ? `${times(a, '')}${[...roots.roots].sort((r, s) => Math.abs(r) - Math.abs(s)).map(bracket).join('')}`
      : roots.kind === 'one'
        ? `${times(a, '')}${bracket(h)}²`
        : 'none: no real numbers do it';
  const rows = [
    { name: 'Expanded', text: polyText([q.c, q.b, q.a]), tells: `crosses the y-axis at ${show(q.c)}` },
    { name: 'Vertex', text: `${times(a, '')}${bracket(h)}²${plus(k)}`, tells: `turns at (${show(h)}, ${show(k)})` },
    {
      name: 'Factored',
      text: factored,
      tells: roots.kind === 'two' ? `is zero at ${roots.roots.map((r) => show(r)).join(' and ')}` : roots.kind === 'one' ? `touches zero at ${show(h)}` : 'never reaches zero',
    },
  ];
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-8, 8]} y={[-8, 8]} label={`The parabola y = ${rows[1].text}`}>
          {(s) => (
            <>
              <Rule s={s} x={h} />
              <Curve f={f} s={s} width={2.8} />
              <Dots points={real} s={s} colour={INK.output} r={6} />
              <Dots points={[[0, q.c]]} s={s} colour={INK.g} r={5} />
              <Handle s={s} x={h} y={k} step={0.5} onMove={(x, y) => (setH(x), setK(y))} label="Vertex" />
            </>
          )}
        </Plot>
        <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[auto_1fr_auto] sm:gap-x-4">
          {rows.map((r) => (
            <React.Fragment key={r.name}>
              <dt className="text-xs opacity-70 sm:pt-0.5">{r.name}</dt>
              <dd className="font-mono" style={{ color: INK.f }}>
                {r.text}
              </dd>
              <dd className="mb-1 text-xs opacity-80 sm:pt-0.5">{r.tells}</dd>
            </React.Fragment>
          ))}
        </dl>
      </Stage>
      <DemoControls>
        <LabeledSlider label="a, how steep" value={a} min={-3} max={3} step={0.25} displayValue={show(a)} onValueChange={(v) => setA(v === 0 ? (a > 0 ? -0.25 : 0.25) : v)} />
        <DemoCallout>
          {a > 0 ? `The graph opens upwards, so ${show(k)} is its lowest value` : `The graph opens downwards, so ${show(k)} is its highest value`}, reached at x = {show(h)}.{' '}
          {roots.kind === 'two'
            ? `The zeros sit ${show(roots.roots[1] - h, 3)} to either side of that line, because the two halves are mirror images.`
            : roots.kind === 'one'
              ? 'The vertex is on the axis, so the two zeros have run together into one.'
              : 'The whole curve stays on one side of the axis, so there are no zeros to factor with.'}
        </DemoCallout>
        <DemoNote>Drag the yellow vertex, or select it and use the arrow keys. Green dots are the zeros and the cyan dot is the value at x = 0. Decimals are rounded.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
