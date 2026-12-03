'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { add, toDegrees, vec } from '@/lib/geometry/core';
import { parallelogramArea, vectorFacts } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VIEW, drawPlane, keepOnBoard, num, paren, useSnapAll } from './shared';
import { ORIGIN, VA, VB, drawVector, vecText } from './vectors';

/**
 * The parallelogram spanned by a and b, and its signed area aₓb_y − a_yb_x:
 * the 2D cross product, a 2 × 2 determinant, positive when b is
 * anticlockwise from a.
 */

const NEGATIVE_FILL = 'rgba(251, 113, 133, 0.22)';

export function AreaPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard<'A' | 'B'>({
    view: VIEW,
    initial: { A: vec(4, 1), B: vec(1, 3) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A: a, B: bv }) => {
      drawPlane(b);
      const f = vectorFacts(a, bv);
      const corner = add(a, bv);
      const positive = f.area > 1e-12;
      const negative = f.area < -1e-12;
      if (positive || negative) {
        b.polygon([ORIGIN, a, corner, bv], { fill: positive ? INK.areaSoft : NEGATIVE_FILL, colour: positive ? INK.area : INK.sine, width: 1.25 });
        b.text(vec(corner.x / 2, corner.y / 2), num(f.area), { colour: positive ? INK.area : INK.sine, align: 'center', dy: 5, font: 'bold 15px ui-sans-serif, system-ui, sans-serif' });
      }
      drawVector(b, a, bv, VB, undefined, { dash: true });
      drawVector(b, bv, a, VA, undefined, { dash: true });
      if (f.signed !== null && Math.abs(f.signed) > 1e-9 && Math.abs(Math.abs(f.signed) - Math.PI) > 1e-9) {
        // The turn from a to b, drawn as an arc with a head at b's end.
        const r = 0.9;
        const t0 = Math.atan2(a.y, a.x);
        const t1 = t0 + f.signed;
        b.arc(ORIGIN, r, Math.min(t0, t1), Math.max(t0, t1), { colour: INK.angle, width: 1.75 });
        const end = vec(r * Math.cos(t1), r * Math.sin(t1));
        const tangent = vec(-Math.sin(t1) * Math.sign(f.signed), Math.cos(t1) * Math.sign(f.signed));
        b.arrow(vec(end.x - tangent.x * 0.2, end.y - tangent.y * 0.2), end, INK.angle, 1.75);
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
  const shoelace = parallelogramArea(a, bv);
  const flat = Math.abs(f.area) <= 1e-12;

  let verdict = 'a and b lie along one line, so the parallelogram is flat and its area is 0.';
  if (!flat && f.area > 0) verdict = 'Positive: turning from a to b is anticlockwise.';
  if (!flat && f.area < 0) verdict = 'Negative: turning from a to b is clockwise. Swap a and b and the sign flips; the size of the area does not change.';

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`The parallelogram spanned by a ${vecText(a)} and b ${vecText(bv)}, with signed area ${num(f.area)}. Drag the heads of the arrows, or focus the picture and use the arrow keys; Space switches arrows.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="a_{x}b_{y} − a_{y}b_{x}, from the components" value={num(f.area)} tone="teal" />
          <DemoStat label="shoelace area of the parallelogram" value={num(shoelace)} tone="amber" />
          <DemoStat label="|a||b| sin θ, θ from a to b" value={f.sineForm === null ? '—' : num(f.sineForm)} />
          <DemoStat label="θ, turning from a to b" value={f.signed === null ? '—' : `${fixed(toDegrees(f.signed), 1)}°`} tone="violet" />
        </div>
        <DemoCallout tone={flat ? 'amber' : f.area > 0 ? 'amber' : 'rose'}>
          <div className="space-y-1">
            <div className="font-mono text-xs">
              a<sub>x</sub>b<sub>y</sub> − a<sub>y</sub>b<sub>x</sub> = {paren(a.x)}·{paren(bv.y)} − {paren(a.y)}·{paren(bv.x)} = {num(a.x * bv.y)} − {paren(a.y * bv.x)} = {num(f.area)}
            </div>
            <div>{verdict}</div>
          </div>
        </DemoCallout>
        <Legend>
          <Key colour={VA}>a</Key>
          <Key colour={VB}>b</Key>
          <Key colour={INK.area}>positive area</Key>
          <Key colour={INK.sine}>negative area</Key>
          <Key colour={INK.angle}>the turn from a to b</Key>
        </Legend>
        <DemoNote>
          The same number three ways: from the components, from the shoelace formula on the four corners, and from the lengths
          and the angle (base |a| times height |b| sin θ). It is the determinant of the 2 × 2 table with a and b as its columns.
          Areas are in square grid units; drag b across the line of a to watch the sign change.
        </DemoNote>
      </DemoControls>
    </>
  );
}
