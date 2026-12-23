'use client';

import React, { useMemo, useState } from 'react';
import { abs, cx, formatReal, formatTiny, sub } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';
import { radiusFromSingularities, sumSeries, taylor } from '@/lib/complex/series';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, Legend, LineChart, OptionGroup } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** A smooth real graph whose Taylor series gives up, and the reason, which is off the line. */

const CASES = [
  { id: 'witch', label: '1/(1 + x²)', f: formula('1/(1 + z^2)'), y: [-0.4, 1.5] },
  { id: 'root', label: '√(1 + x²)', f: formula('sqrt(1 + z^2)'), y: [-0.5, 3.5] },
  { id: 'tanh', label: 'tanh x', f: formula('tanh(z)'), y: [-1.8, 1.8] },
  { id: 'cos', label: 'cos x', f: formula('cos(z)'), y: [-1.8, 1.8] },
] as const;
type Id = (typeof CASES)[number]['id'];
const X = 3.2;

export function WhyItStops() {
  const [id, setId] = useState<Id>('witch');
  const [c, setC] = useState(0);
  const [n, setN] = useState(12);
  const [x, setX] = useState(0.8);
  const { f, y, label } = CASES.find((k) => k.id === id)!;
  const a = useMemo(() => taylor(f, cx(c), 100) ?? [], [f, c]);
  const list = singularitiesOf(f, 7).filter((s) => s.kind !== 'removable');
  const R = radiusFromSingularities(list, cx(c));
  const graph = Array.from({ length: 201 }, (_, k) => -X + (2 * X * k) / 200);
  const at = (t: number) => sumSeries(a, cx(c), cx(t), n + 1).re;
  const truth = f.at(x, 0).re;
  const gap = Math.abs(at(x) - truth);
  const inside = Math.abs(x - c) < R;
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <LineChart
          label={`${label} on the real line with its Taylor polynomial`}
          series={[{ points: graph.map((t) => [t, f.at(t, 0).re] as const), colour: INK.output, width: 3 }, { points: graph.map((t) => [t, at(t)] as const), colour: INK.measured }, { points: [[x, truth], [x, Math.max(-99, Math.min(99, at(x)))]], colour: INK.white, dots: true, width: 1 }]}
          x={[-X, X]}
          y={y}
          xTicks={[-3, -2, -1, 0, 1, 2, 3]}
          yTicks={[-1, 0, 1, 2, 3].filter((v) => v > y[0] && v < y[1])}
          marks={Number.isFinite(R) ? [{ x: c - R, colour: INK.path }, { x: c + R, colour: INK.path }] : []}
          height={270}
          yLabel="On the real line"
        />
        <Plane
          view={{ re: 0, im: 0, half: X }}
          paint={f}
          label={`Phase portrait of ${label}`}
          caption="The same function on the plane"
          overlay={(pen) => {
            if (Number.isFinite(R)) {
              pen.line(circle(cx(c), R, 160), INK.path, { closed: true, halo: true });
              const s = list.filter((p) => Math.abs(abs(sub(p.z, cx(c))) - R) < 1e-6);
              for (const p of s) pen.line([cx(c), p.z], INK.white, { width: 1.5, dash: [5, 4] });
            }
            pen.line([cx(-X), cx(X)], INK.output, { width: 2.5 });
            for (const s of list) pen.cross(s.z);
            pen.dot(cx(c), INK.input, 6);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={CASES.map((k) => ({ value: k.id, label: k.label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="degree" value={n} min={0} max={100} onValueChange={setN} />
        <LabeledSlider label="centre of the series" value={c} min={-2} max={2} step={0.1} displayValue={formatReal(c, 1)} onValueChange={setC} />
        <LabeledSlider label="test point x" value={x} min={-3} max={3} step={0.05} displayValue={formatReal(x)} onValueChange={setX} />
        <Legend items={[[INK.output, 'the function'], [INK.measured, 'Taylor polynomial'], [INK.path, 'edge of the disc of convergence']]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Number.isFinite(R) ? formatReal(R, 3) : 'no limit'} label="radius of convergence" />
          <DemoStat value={!Number.isFinite(gap) ? '–' : gap < 1e-2 || gap > 1e4 ? formatTiny(gap) : formatReal(gap, 3)} label="error at the test point" />
        </div>
        <DemoCallout>
          {id === 'cos'
            ? 'The cosine has no singularity anywhere in the plane, and its series converges for every x.'
            : id === 'tanh'
              ? `Smooth, level and bounded on the line. But tanh z has poles at ±πi/2, and from ${formatReal(c, 1)} they are ${formatReal(R)} away.`
              : inside
                ? `On the line nothing happens at the yellow marks. In the plane the circle has met the points i and −i, at distance ${c === 0 ? '1' : `√(1 + ${formatReal(Math.abs(c), 1)}²) = ${formatReal(R)}`}. A test point between the marks gets better as the degree rises.`
                : 'The test point is outside the disc. Raising the degree makes the error grow, not shrink.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
