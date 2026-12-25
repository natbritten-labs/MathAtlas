'use client';

import React, { useMemo, useState } from 'react';
import { conjugate, dot, farthest, onBall, pNorm } from '@/lib/measure-theory/norms';
import { Board, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, Legend, LabeledSlider, disc, fmt, label, line } from '../shared/kit';
import { fromInverse, showP } from './exponent';

const QUICK = [[2, '1/2'], [1, '1'], [2 / 3, '3/2'], [0.5, '2'], [0.25, '4'], [0, '∞']] as const;
const ball = (p: number) => Array.from({ length: 721 }, (_, i): [number, number] => onBall((i * Math.PI) / 360, p));

export function LpNormDemo() {
  const [inv, setInv] = useState(0.7);
  const [u, setU] = useState<[number, number]>([0.75, 0.45]);
  const p = fromInverse(inv);
  const q = conjugate(p);
  const shape = useMemo(() => ball(p), [p]);
  const dual = useMemo(() => ball(q), [q]);
  const top = farthest(u, p);
  const reach = pNorm(u, q);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    for (const v of [-1, 0, 1]) {
      line(ctx, x(v), pen.top, x(v), pen.bottom, v ? INK.grid : INK.axis, 1);
      line(ctx, pen.left, y(v), pen.right, y(v), v ? INK.grid : INK.axis, 1);
      if (v) {
        label(ctx, String(v).replace('-', '−'), x(v) + 5, y(0) + 11, INK.dim);
        label(ctx, String(v).replace('-', '−'), x(0) + 5, y(v) - 9, INK.dim);
      }
    }
    curve(pen, dual, INK.other, { width: 1.6, dash: [5, 4] });
    ctx.save();
    ctx.beginPath();
    shape.forEach(([a, b], i) => (i ? ctx.lineTo(x(a), y(b)) : ctx.moveTo(x(a), y(b))));
    ctx.closePath();
    ctx.fillStyle = INK.setSoft;
    ctx.fill();
    ctx.restore();
    curve(pen, shape, INK.set, { width: 3 });
    const size = Math.hypot(...u);
    if (size > 0.02) {
      // The line where u·x takes its greatest value over the ball.
      const [nx, ny] = [u[0] / size, u[1] / size];
      const d = reach / size;
      line(ctx, x(nx * d - ny * 3), y(ny * d + nx * 3), x(nx * d + ny * 3), y(ny * d - nx * 3), INK.inner, 2);
      line(ctx, x(0), y(0), x(u[0]), y(u[1]), INK.inner, 2.5);
      disc(ctx, x(top[0]), y(top[1]), 6, INK.exact);
    }
  };
  return (
    <DemoFrame>
      <Board view={[-1.7, 1.7, -1.45, 1.45]} height={420} even draw={draw} label="The unit ball of the p-norm, its dual ball and a supporting line" handles={[{ id: 'u', label: 'the direction u', x: u[0], y: u[1], colour: INK.inner, step: 0.05, onMove: (a, b) => setU([a, b]) }]} />
      <DemoControls>
        <Legend>
          <Key colour={INK.set}>all points of p-norm at most 1</Key>
          <Key colour={INK.other}>the same for q</Key>
          <Key colour={INK.inner}>u, and the line that just touches</Key>
        </Legend>
        <LabeledSlider label="p, from ∞ down to 1/2" displayValue={`p = ${showP(p)}`} value={inv} min={0} max={2} step={0.01} onValueChange={setInv} />
        <div className="flex flex-wrap gap-2">{QUICK.map(([v, name]) => <ActionButton key={name} onClick={() => setInv(v)}>p = {name}</ActionButton>)}</div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={showP(q)} label="the partner q of p" />
          <DemoStat value={fmt(dot(u, top))} label="greatest value of u·x over the ball" />
          <DemoStat value={fmt(reach)} label="size of u in the q-norm" />
        </div>
        <DemoCallout>
          {p < 1
            ? 'Below p = 1 the shape caves in. Two points on it have midpoints outside it, so the triangle inequality fails and this is not a norm. A straight line can only feel the diamond around it, which is why the partner is ∞.'
            : p === 1
              ? 'A diamond. The line almost always touches it at a corner. That is why methods that make the 1-norm small return answers with many zeros. The partner is the square.'
              : p === Infinity
                ? 'A square: only the largest coordinate counts. Its partner is the diamond.'
                : Math.abs(p - 2) < 1e-9
                  ? 'The circle is its own partner. No other p has this property, and so only p = 2 comes with angles.'
                  : `1/p + 1/q = 1 with q = ${showP(q)}. The line touches the ball at one point, and its distance is set by the q-norm of u. That is Hölder’s inequality, with the case of equality in white.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
