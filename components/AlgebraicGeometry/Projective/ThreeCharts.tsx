'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { atInfinity, chartOf, lift, normal, type V3 } from '@/lib/algebraic-geometry/charts';
import { degree, homogenize, text } from '@/lib/algebraic-geometry/poly';
import { capital, DemoCallout, Examples, fmt, INK, Key, Legend, line, listing, PolyInput, usePoly, words } from '../shared/kit';
import { inkCurve, mark, Plane } from '../shared/Plane';
import { singularText, traceOrSay } from '../shared/curves';

const CURVES = [
  { name: 'y = x³', value: 'y - x^3' },
  { name: 'Circle', value: 'x^2 + y^2 - 1' },
  { name: 'Oval and branch', value: 'y^2 - x^3 + 2x' },
  { name: 'Hyperbola', value: 'x*y - 1' },
  { name: 'Figure eight', value: '(x^2 + y^2)^2 - 4(x^2 - y^2)' },
  { name: 'y = x⁴', value: 'y - x^4' },
];
const CHARTS = [
  { one: 2, title: 'z = 1', axes: ['x', 'y'], far: null },
  { one: 1, title: 'y = 1', axes: ['x', 'z'], far: 'z' },
  { one: 0, title: 'x = 1', axes: ['y', 'z'], far: 'z' },
] as const;

const short = (v: number) => String(+v.toFixed(2)).replace('-', '−');

export function ThreeCharts() {
  const state = usePoly(CURVES[0].value, 'xy', { maxDegree: 5, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : null) });
  const [p, setP] = useState<V3>(() => normal([1.15, 1.52, 1]));
  const curves = useMemo(() => CHARTS.map(({ one }) => traceOrSay(chartOf(state.poly, one)).c), [state.poly]);
  const far = useMemo(() => atInfinity(state.poly), [state.poly]);
  const hidden = CHARTS.slice(1).map((ch, i) => ({ ch, c: curves[i + 1], here: curves[i + 1]?.singular.filter((s) => Math.abs(s.y) < 1e-9) ?? [] })).find((v) => v.here.length);
  const d = degree(state.poly);
  const said = far.map((v) => {
    const at = v.real ? `(${short(v.x.re)} : ${short(v.y.re)} : 0)` : `(1 : ${Math.abs(v.y.re) < 5e-3 ? (v.y.im < 0 ? '−' : '') : `${short(v.y.re)}${v.y.im < 0 ? ' − ' : ' + '}`}${Math.abs(Math.abs(v.y.im) - 1) < 5e-3 ? '' : short(Math.abs(v.y.im))}i : 0)`;
    return `${at}${v.times > 1 ? `, ${v.times} times` : ''}`;
  });
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-3">
        {CHARTS.map((ch, i) => {
          const rest = [0, 1, 2].filter((k) => k !== ch.one);
          const w = p[ch.one];
          const at = Math.abs(w) > 0.02 ? [p[rest[0]] / w, p[rest[1]] / w] : null;
          return (
            <div key={ch.title} className="border-b border-white/10 sm:border-b-0 sm:border-r sm:last:border-r-0">
              <div className="flex items-baseline justify-between px-3 py-1.5 text-xs text-slate-200" style={{ background: INK.background }}>
                <strong>{ch.title}</strong>
                <span className="text-slate-400">across {ch.axes[0]}, up {ch.axes[1]}</span>
              </div>
              <Plane
                window={{ cx: 0, cy: 0, span: 2.4 }}
                label={`The curve in the chart ${ch.title}`}
                className="aspect-square"
                deps={[curves[i]]}
                draw={(ctx, f) => {
                  if (ch.far) line(ctx, 0, f.y(0), f.width, f.y(0), INK.infinite, 2.4, [8, 5]);
                  inkCurve(ctx, f, curves[i], INK.curve);
                  for (const s of curves[i]?.singular ?? []) mark(ctx, f.x(s.x), f.y(s.y), 'ring', INK.singular, 9);
                }}
                handles={at && Math.max(...at.map(Math.abs)) < 2.4 ? [{ id: 'p', x: at[0], y: at[1], label: `The travelling point in chart ${ch.title}`, colour: INK.other }] : []}
                onMove={(_, x, y) => setP(normal(lift(ch.one, x, y)))}
              />
            </div>
          );
        })}
      </div>
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples label="Show" items={CURVES} onPick={state.setText} />
        <p className="overflow-x-auto whitespace-nowrap font-mono text-xs text-muted-foreground"><MathText>{`With z put in: ${text(homogenize(state.poly), 'xyz')} = 0`}</MathText></p>
        <DemoStat value={`(${fmt(p[0] / (Math.max(...p.map(Math.abs)) || 1))} : ${fmt(p[1] / (Math.max(...p.map(Math.abs)) || 1))} : ${fmt(p[2] / (Math.max(...p.map(Math.abs)) || 1))})`} label="the gold point (x : y : z), the same in every chart. Drag it." />
        <Legend>
          <Key colour={INK.curve}>the curve</Key>
          <Key colour={INK.infinite} dashed>line at infinity, z = 0</Key>
          <Key colour={INK.other} dot>one point, seen in each chart</Key>
        </Legend>
        <DemoCallout>
          <p>
            <strong>{capital(words(d, 'meeting'))} with the line at infinity.</strong> Counted with repeats and with complex points, a curve of degree {d} always has {d}{far.length ? `: ${listing(said)}` : ''}.
            {hidden?.c ? ` In the chart ${hidden.ch.title} you can see that the curve is singular on that line: it has ${singularText({ ...hidden.c, singular: hidden.here })} there.` : ''}
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
