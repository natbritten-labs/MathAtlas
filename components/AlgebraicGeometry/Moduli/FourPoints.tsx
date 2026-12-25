'use client';

import React, { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { abs, cx, formatComplex, isFinite2, sub } from '@/lib/complex/arithmetic';
import { crossRatio, jOfLambda, sixValues } from '@/lib/algebraic-geometry/legendre';
import { DemoCallout, INK, Key, label, Legend } from '../shared/kit';
import { mark, Plane, throughLine, type Frame } from '../shared/Plane';

const FONT = 'bold 12px ui-sans-serif, system-ui, sans-serif';
const w = Math.sqrt(3) / 2;
const SETS: { name: string; at: [number, number][] }[] = [
  { name: 'A loose four', at: [[-1.7, -0.4], [0.3, -1.5], [1.6, 1], [-0.4, 0.6]] },
  { name: 'A square', at: [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]] },
  { name: 'A triangle and its centre', at: [[1.6, 0], [-0.8, 1.6 * w], [-0.8, -1.6 * w], [0, 0]] },
  { name: 'Four in a row', at: [[-1.9, 0], [-0.9, 0], [0.5, 0], [1.8, 0]] },
];
const circle = (ctx: CanvasRenderingContext2D, f: Frame, x: number, y: number, r: number, colour: string) => {
  ctx.beginPath();
  ctx.arc(f.x(x), f.y(y), r * f.unit, 0, 7);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.4;
  ctx.stroke();
};
export function FourPoints() {
  const [pts, setPts] = useState<[number, number][]>(SETS[0].at);
  const [a, b, c, d] = pts.map(([x, y]) => cx(x, y));
  const gap = Math.min(...pts.flatMap((p, i) => pts.slice(i + 1).map((r) => Math.hypot(p[0] - r[0], p[1] - r[1]))));
  const lost = gap < 0.03;
  const l = crossRatio(a, b, c, d);
  const six = lost ? [] : sixValues(l).filter(isFinite2);
  const j = jOfLambda(l);
  const kinds = six.filter((v, i) => six.findIndex((u) => abs(sub(u, v)) < 1e-6 * (1 + abs(v))) === i).length;
  const real = Math.abs(l.im) < 1e-9 * (1 + abs(l));
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0, cy: 0, span: 2.6 }}
          className="aspect-square"
          label="Four points of the complex plane"
          deps={[pts]}
          handles={pts.map((p, i) => ({ id: `${i}`, x: p[0], y: p[1], label: `Point ${'ABCD'[i]}`, colour: INK.other, tag: 'ABCD'[i] }))}
          onMove={(id, x, y) => setPts((s) => s.map((p, i) => (i === +id ? [x, y] : p)))}
          draw={(ctx) => label(ctx, 'the four points', 12, 14, INK.text, 'left', FONT)}
        />
        <Plane
          window={{ cx: 0.5, cy: 0, span: 2.6 }}
          className="aspect-square border-t sm:border-l sm:border-t-0"
          label="The plane of cross-ratios with six marked values"
          deps={[pts]}
          draw={(ctx, f) => {
            const g = 'rgba(167, 139, 250, 0.6)';
            circle(ctx, f, 0, 0, 1, g);
            circle(ctx, f, 1, 0, 1, g);
            throughLine(ctx, f, [0.5, 0], [0.5, 1], g, 1.4);
            throughLine(ctx, f, [0, 0], [1, 0], g, 1.4);
            for (const x of [0, 1]) mark(ctx, f.x(x), f.y(0), 'cross', INK.singular, 5);
            six.forEach((v, i) => {
              if (i) mark(ctx, f.x(v.re), f.y(v.im), 'disc', INK.complex, 6);
            });
            if (six.length) mark(ctx, f.x(l.re), f.y(l.im), 'disc', '#ffffff', 7);
            label(ctx, 'their cross-ratios', 12, 14, INK.text, 'left', FONT);
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{SETS.map((s) => <ActionButton key={s.name} onClick={() => setPts(s.at)}>{s.name}</ActionButton>)}</div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={lost ? '—' : formatComplex(l, 2)} label="λ, the cross-ratio of A, B, C, D" />
          <DemoStat value={lost ? '—' : formatComplex(j, 0)} label="j, the same however they are named" />
          <DemoStat value={lost ? '—' : kinds} label="different values of λ when they are renamed" />
        </div>
        <Legend>
          <Key colour="#ffffff" dot>λ</Key>
          <Key colour={INK.complex} dot>the values after renaming the points</Key>
          <Key colour={INK.singular} dot>values that would need two equal points (cross)</Key>
        </Legend>
        <DemoCallout>
          {lost ? (
            <p><strong>Two points have met.</strong> Then the cross-ratio is 0, 1 or infinite, and j is infinite. That is the edge of the space of all fours.</p>
          ) : kinds === 2 ? (
            <p><strong>As symmetric as four points can be.</strong> Only two different values, and j = 0. On a sphere, the right map (az + b)/(cz + d) puts these four at the corners of a regular tetrahedron.</p>
          ) : kinds === 3 ? (
            <p><strong>As symmetric as a square.</strong> Three different values, −1, 2 and ½, and j = 1728. Some map (az + b)/(cz + d) carries these points to the corners of a square, whose quarter turn is a symmetry that a general four does not have.</p>
          ) : (
            <p>
              <strong>{real ? 'On one line or circle.' : 'Six values, one four.'}</strong> {real && 'That is exactly when λ is a real number. '}The map z → (az + b)/(cz + d) can carry any three points to any other three, but the fourth cannot follow freely. What is left over is λ. Renaming the points gives six values, and the formula for j is built so that all six agree.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
