'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { dot, length, projectOntoLine, toDegrees, vec } from '@/lib/geometry/core';
import { type DotSign, vectorFacts } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VIEW, drawPlane, keepOnBoard, num, paren, useSnapAll } from './shared';
import { ORIGIN, VA, VB, drawVector, vecText } from './vectors';

/**
 * The dot product two ways: from the components, aₓbₓ + a_yb_y, and from
 * the lengths and the angle, |a||b| cos θ. The shadow of b on a has length
 * |b| cos θ, and the sign of a·b says whether the angle is acute, right or
 * obtuse.
 */

const SIGN_COLOUR: Record<DotSign, string> = { acute: INK.result, right: INK.angle, obtuse: INK.sine };
const SIGN_TONE = { acute: 'emerald', right: 'violet', obtuse: 'rose' } as const;

export function DotPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard<'A' | 'B'>({
    view: VIEW,
    initial: { A: vec(4, 1), B: vec(2, 3) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A: a, B: bv }) => {
      drawPlane(b);
      const f = vectorFacts(a, bv);
      if (f.shadow && f.sign) {
        b.line(ORIGIN, a, { colour: INK.construct, width: 1 });
        b.segment(bv, f.shadow, { colour: INK.construct, width: 1.25, dash: [4, 4] });
        b.segment(ORIGIN, f.shadow, { colour: INK.cosine, width: 6 });
        if (length(f.shadow) > 1e-9 && length(vec(bv.x - f.shadow.x, bv.y - f.shadow.y)) > 1e-9) {
          b.angle(f.shadow, ORIGIN, bv, { colour: INK.construct, radiusPx: 10 });
        }
        b.angle(ORIGIN, a, bv, { colour: SIGN_COLOUR[f.sign], radiusPx: 30, fill: true, right: f.sign === 'right', text: `${fixed(toDegrees(f.theta!), 1)}°` });
      }
      drawVector(b, ORIGIN, a, VA, 'a', { side: -1 });
      drawVector(b, ORIGIN, bv, VB, 'b');
      b.point(ORIGIN, INK.text, 3.5);
      b.handle(a, `a ${vecText(a)}`);
      b.handle(bv, `b ${vecText(bv)}`);
    },
  });
  useSnapAll(snap, setPoints);

  const { A: a, B: bv } = points;
  const f = vectorFacts(a, bv);
  // The shadow measured on the drawing: the foot of the perpendicular from b's head, found by the core library.
  const foot = projectOntoLine(bv, ORIGIN, a);
  const measured = f.la > 1e-9 ? Math.sign(dot(foot, a)) * length(foot) : NaN;

  let verdict: React.ReactNode = 'One of the arrows has no length, so it has no direction and there is no angle. The dot product is 0.';
  if (f.sign === 'acute') verdict = 'a·b is positive: the angle is acute (less than 90°), and the shadow of b falls along a.';
  if (f.sign === 'right') verdict = 'a·b is zero: the arrows are perpendicular, and b casts no shadow on a.';
  if (f.sign === 'obtuse') verdict = 'a·b is negative: the angle is obtuse (more than 90°), and the shadow of b falls behind the start of a.';

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`Two arrows from the origin, a ${vecText(a)} and b ${vecText(bv)}, with dot product ${num(f.dot)}. Drag the heads of the arrows, or focus the picture and use the arrow keys; Space switches arrows.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="a_{x}b_{x} + a_{y}b_{y}, from the components" value={num(f.dot)} tone="teal" />
          <DemoStat label="|a||b| cos θ, θ from the directions" value={f.cosineForm === null ? '—' : num(f.cosineForm)} />
          <DemoStat label="θ, measured from the directions" value={f.theta === null ? '—' : `${fixed(toDegrees(f.theta), 1)}°`} tone={f.sign ? SIGN_TONE[f.sign] : undefined} />
          <DemoStat label="θ = arccos(a·b / (|a||b|))" value={f.fromDot === null ? '—' : `${fixed(toDegrees(f.fromDot), 1)}°`} tone="teal" />
          <DemoStat label="|a|, |b|" value={`${num(f.la)}, ${num(f.lb)}`} />
          <DemoStat label="shadow |b| cos θ = a·b / |a|" value={f.projection === null ? '—' : num(f.projection)} tone="cyan" />
          <DemoStat label="shadow measured along a" value={Number.isFinite(measured) ? num(measured) : '—'} />
        </div>
        <DemoCallout tone={f.sign ? SIGN_TONE[f.sign] : 'amber'}>
          <div className="space-y-1">
            <div className="font-mono text-xs">
              a·b = {paren(a.x)}·{paren(bv.x)} + {paren(a.y)}·{paren(bv.y)} = {num(a.x * bv.x)} + {paren(a.y * bv.y)} = {num(f.dot)}
            </div>
            {f.theta !== null && (
              <div className="font-mono text-xs">
                |a||b| cos θ = {num(f.la)} × {num(f.lb)} × cos {fixed(toDegrees(f.theta), 1)}° = {num(f.cosineForm!)}
              </div>
            )}
            <div>{verdict}</div>
          </div>
        </DemoCallout>
        <Legend>
          <Key colour={VA}>a</Key>
          <Key colour={VB}>b</Key>
          <Key colour={INK.cosine}>the shadow of b on a’s line</Key>
          <Key colour={INK.result}>acute</Key>
          <Key colour={INK.angle}>right angle</Key>
          <Key colour={INK.sine}>obtuse</Key>
        </Legend>
        <DemoNote>
          The first readout uses only the components; the second only the lengths and the angle, which is measured from each
          arrow’s direction. They agree, which is the point: the cosine is hiding inside a<sub>x</sub>b<sub>x</sub> + a<sub>y</sub>b<sub>y</sub>. Shadows behind the start of a
          count as negative. Lengths are in grid units, angles in degrees to one decimal; turn on snapping to hit exactly 90°.
        </DemoNote>
      </DemoControls>
    </>
  );
}
