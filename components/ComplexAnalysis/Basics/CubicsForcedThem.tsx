'use client';

import React, { useState } from 'react';
import { formatComplex, formatReal, ZERO } from '@/lib/complex/arithmetic';
import { cardano } from '@/lib/complex/cubic';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, LineChart, tidyZero } from '../shared/kit';
import { INK, SERIES } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Cardano's rule for x³ = px + q, with the numbers it passes through drawn in the plane. */

const tidy = (z: { re: number; im: number }) => tidyZero(z, 1e-10);

export function CubicsForcedThem() {
  const [p, setP] = useState(15);
  const [q, setQ] = useState(4);
  const s = cardano(p, q);
  const casus = s.radicand < 0;
  const real = s.pairs.map((r) => tidy(r.x)).filter((x, k, all) => Math.abs(x.im) < 1e-7 && all.findIndex((y) => Math.abs(y.re - x.re) + Math.abs(y.im - x.im) < 1e-6) === k);
  const reach = Math.max(2.5, ...s.pairs.flatMap((r) => [Math.hypot(r.u.re, r.u.im), Math.hypot(r.x.re, r.x.im)])) * 1.25;
  const span = Math.max(3, Math.ceil(reach));
  const cubic = Array.from({ length: 161 }, (_, k) => {
    const x = -span + (2 * span * k) / 160;
    return [x, x ** 3 - p * x - q] as const;
  });
  const top = Math.max(10, 0.35 * span ** 3);
  const step = span > 6 ? 4 : span > 3 ? 2 : 1;
  const xTicks = Array.from({ length: 2 * Math.floor(span / step) + 1 }, (_, k) => (k - Math.floor(span / step)) * step);

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane
          view={{ re: 0, im: 0, half: reach }}
          label="The cube roots u and v, and their sums on the real line"
          caption="The numbers the rule passes through"
          overlay={(pen) => s.pairs.forEach((r, k) => {
            const c = SERIES[k];
            pen.arrow(ZERO, r.u, c, 2);
            pen.line([r.u, r.x], c, { width: 1.5, dash: [4, 3] });
            pen.arrow(ZERO, r.v, c, 1.2);
            pen.dot(r.x, c, 6);
          })}
        />
        <div className="flex flex-col justify-center">
          <LineChart
            label={`Graph of x cubed minus ${p} x minus ${q}`}
            series={[{ points: cubic, colour: INK.input }, { points: real.map((x) => [x.re, 0] as const), colour: INK.exact, dots: true, width: 0 }]}
            x={[-span, span]}
            y={[-top, top]}
            xTicks={xTicks}
            yTicks={[0]}
            marks={[{ y: 0, colour: INK.axis, dash: false }]}
            height={260}
            yLabel={`x³ − px − q: ${real.length} real solution${real.length === 1 ? '' : 's'}`}
          />
        </div>
      </div>
      <DemoControls>
        <Legend items={[[SERIES[0], 'solid arrows u and v, dashes from u to u + v'], [SERIES[1], 'second cube root'], [SERIES[2], 'third cube root']]} />
        <div className="space-y-1 overflow-x-auto rounded-lg bg-muted/50 p-3 font-mono text-xs leading-relaxed sm:text-sm">
          <div>(q/2)² − (p/3)³ = {formatReal(s.radicand, 2)}</div>
          <div>√ of that = {formatComplex(tidy(s.root), 3)}</div>
          <div>u³, v³ = {formatComplex(tidy(s.u3), 3)} and {formatComplex(tidy(s.v3), 3)}</div>
          {s.pairs.map((r, k) => (
            <div key={k} className="sm:whitespace-nowrap">
              x = ({formatComplex(tidy(r.u), 3)}) + ({formatComplex(tidy(r.v), 3)}) = <strong>{formatComplex(tidy(r.x), 3)}</strong>
            </div>
          ))}
        </div>
        <DemoCallout tone={casus ? 'rose' : undefined}>
          {casus
            ? `The graph crosses zero three times, so there are three real solutions. Yet the rule asks for the square root of ${formatReal(s.radicand, 0)}. The two halves are mirror images, and their imaginary parts cancel. This happens whenever a cubic has three different real solutions: the rule reaches them by a road through the plane.`
            : s.radicand > 0
              ? 'Here the number under the root is positive, and the first solution is reached with real numbers alone. The other two solutions are a mirror pair off the real line, which the graph cannot show.'
              : p === 0 && q === 0
                ? 'x³ = 0: all three solutions have run together at 0.'
                : 'The number under the root is exactly zero: two of the solutions have run together.'}
        </DemoCallout>
        <LabeledSlider label="p" value={p} min={-12} max={20} onValueChange={setP} />
        <LabeledSlider label="q" value={q} min={-30} max={30} onValueChange={setQ} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setP(15), setQ(4))}>Bombelli: x³ = 15x + 4</ActionButton>
          <ActionButton onClick={() => (setP(-6), setQ(20))}>x³ + 6x = 20</ActionButton>
          <ActionButton onClick={() => (setP(7), setQ(6))}>x³ = 7x + 6</ActionButton>
        </div>
        <DemoNote>x³ = px + q, solved as x = u + v with uv = p/3 and u³ + v³ = q.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
