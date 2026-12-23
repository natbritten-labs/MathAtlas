'use client';

import React, { useState } from 'react';
import { abs, add, conj, cx, formatReal, isFinite2, mul, polar, TAU } from '@/lib/complex/arithmetic';
import { localMap } from '@/lib/complex/fields';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, FormulaInput, Legend, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** What f does to a tiny circle at every point of a grid, and the four numbers that decide it. */

const VIEW = { re: 0, im: 0, half: 2.4 };
const GRID = 11;
const PRESETS = [
  { label: 'z³ − z', value: 'z^3 - z' },
  { label: 'conj(z)', value: 'conj(z)' },
  { label: '|z|²', value: 'z*conj(z)' },
  { label: 'z² + 0.5|z|²', value: 'z^2 + 0.5*z*conj(z)' },
  { label: 'x² + i y²', value: 'Re(z)^2 + i*Im(z)^2' },
  { label: 'sin z', value: 'sin(z)' },
];

export function TinyCircles() {
  const [f, setF] = useFormula('z^3 - z');
  const [z, setZ] = useState(cx(0.9, 0.7));
  const cell = (2 * VIEW.half) / GRID;
  const marks = Array.from({ length: GRID * GRID }, (_, k) => {
    const c = cx(-VIEW.half + cell * ((k % GRID) + 0.5), -VIEW.half + cell * (Math.floor(k / GRID) + 0.5));
    const { a, b } = localMap(f.at, c);
    const size = abs(a) + abs(b);
    if (!isFinite2(a) || !isFinite2(b) || size > 1e8) return null;
    if (size < 1e-7) return { c, points: null, round: true };
    const r = (0.42 * cell) / size;
    const points = Array.from({ length: 33 }, (_, j) => {
      const h = polar(r, (TAU * j) / 32);
      return add(c, add(mul(a, h), mul(b, conj(h))));
    });
    return { c, points, round: abs(b) < 1e-4 * size };
  });
  const { fx, fy, a, b } = localMap(f.at, z);
  const ok = isFinite2(fx) && isFinite2(fy);
  const holds = ok && abs(b) < 1e-5 * Math.max(1, abs(a));
  const n = (v: number) => (ok ? formatReal(Math.abs(v) < 5e-7 ? 0 : v, 4) : '–');
  const rounds = marks.filter((m) => m?.round).length;
  const pair = (left: string, x: number, right: string, y: number) => {
    const same = ok && Math.abs(x - y) < 1e-5 * Math.max(1, abs(fx), abs(fy));
    return (
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 font-mono text-sm tabular-nums">
        <span className="text-right">{left} = {n(x)}</span>
        <span className={same ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'font-bold text-rose-600 dark:text-rose-400'}>{same ? '=' : '≠'}</span>
        <span>{n(y)} = {right}</span>
      </div>
    );
  };
  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          label="The images of tiny circles at a grid of points"
          handles={[{ id: 'z', label: 'The point z', z, onMove: setZ, tag: 'z' }]}
          overlay={(pen) => {
            for (const m of marks) {
              if (!m) continue;
              if (!m.points) {
                pen.dot(m.c, INK.dim, 2);
                continue;
              }
              const colour = m.round ? INK.exact : INK.bad;
              pen.line(m.points, colour, { width: 1.5, closed: true, fill: m.round ? 'rgba(52, 211, 153, 0.1)' : 'rgba(251, 113, 133, 0.12)' });
              pen.line([m.c, m.points[0]], colour, { width: 1.5 });
            }
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <Legend items={[[INK.exact, 'stays a circle'], [INK.bad, 'squashed, or turned over'], [INK.dim, 'collapses to a point']]} />
        <div className="space-y-1.5 rounded-lg bg-muted/50 p-3">
          {pair('∂u/∂x', fx.re, '∂v/∂y', fy.im)}
          {pair('∂u/∂y', fy.re, '−∂v/∂x', -fx.im)}
        </div>
        <DemoCallout tone={holds ? undefined : 'rose'}>
          {!ok
            ? 'f has no value here. Move z.'
            : holds
              ? rounds === marks.length
                ? 'Both equations hold at z, and every circle in the picture stays round. The lines inside show how far each has been turned.'
                : 'Both equations hold at this z, but not at the points round it. That is not enough to call f analytic, which needs an open region.'
              : abs(a) < 1e-5 * abs(b)
                ? 'The circle stays round, but it has been turned over like a coin. Multiplying by a number never does that, and the equations fail.'
              : `At this point at least one of the two equations fails, and the tiny circle becomes an ellipse ${formatReal(Math.min(999, (abs(a) + abs(b)) / Math.max(1e-9, Math.abs(abs(a) - abs(b)))), 1)} times as long as it is wide.`}
        </DemoCallout>
        <DemoNote>
          f = u + iv with z = x + iy. The four slopes are measured by small steps from z, not taken from a formula. The ellipses are drawn at one size so their shapes can be compared.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
