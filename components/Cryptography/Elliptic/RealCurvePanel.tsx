'use client';

import React from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawRealCurve } from '@/components/BSD/shared/canvas';
import { drawInfinity, drawMarker, snapToCurve } from '@/components/BSD/GroupLaw/shared';
import { yValues } from '@/lib/bsd/curve';
import { chordThirdFloat } from '@/lib/bsd/group-law';
import type { Vec } from '@/lib/geometry/core';
import { Key, Legend } from '../shared/ui';
import { FIG, type DemoCurve } from './shared';

/**
 * The bridge from the Birch and Swinnerton-Dyer module: the same chord-and-tangent rule on the real
 * curve, with P and Q dragged along it (that module's curve drawing and snapping, read-only). Brief on
 * purpose: the point of this lesson is the finite version in the next tab.
 */

type Id = 'P' | 'Q';

const fmt = (v: number) => (Math.abs(v) < 5e-5 ? '0.000' : v.toFixed(3).replace('-', '−'));
const pt = (p: { x: number; y: number } | null) => (p === null ? 'O' : `(${fmt(p.x)}, ${fmt(p.y)})`);

function upper(c: DemoCurve, x: number): Vec {
  const ys = yValues(c.real, x);
  return { x, y: ys.length ? ys[ys.length - 1] : 0 };
}

export function RealCurvePanel({ c }: { c: DemoCurve }) {
  const xMax = c.view.xMax + 3;
  const { ref, points, bind } = useBoard<Id>({
    view: c.view,
    initial: { P: upper(c, c.start[0]), Q: upper(c, c.start[1]) },
    constrain: (_id, p) => snapToCurve(c.real, p, xMax),
    deps: [c.id],
    draw: (b, pts) => {
      b.grid(1);
      b.axes(1);
      drawRealCurve(b, c.real, FIG.curveLine, 2.2);
      const step = chordThirdFloat(c.real, pts.P, pts.Q, 1e-3);
      if (step.slope !== null && step.intercept !== null) {
        b.line({ x: 0, y: step.intercept }, { x: 1, y: step.slope + step.intercept }, { colour: FIG.line, width: 1.6 });
      } else if (step.verticalX !== null) {
        b.line({ x: step.verticalX, y: 0 }, { x: step.verticalX, y: 1 }, { colour: FIG.line, width: 1.6 });
      }
      if (step.third && step.sum) {
        b.segment(step.third, step.sum, { colour: FIG.line, width: 1.2, dash: [5, 4] });
        drawMarker(b, step.third, { colour: FIG.third, hollow: true, name: 'R*', dy: 14 });
        drawMarker(b, step.sum, { colour: FIG.sum, name: 'P + Q', radius: 6.5 });
      } else if (step.verticalX !== null) {
        drawInfinity(b, step.verticalX, FIG.sum, 'P + Q = O, at infinity');
      }
      const same = step.kind === 'tangent' || step.kind === 'vertical-tangent';
      b.handle(pts.P, same ? 'P = Q' : 'P', FIG.P);
      if (!same) b.handle(pts.Q, 'Q', FIG.Q);
    },
  });

  const step = chordThirdFloat(c.real, points.P, points.Q, 1e-3);
  const text =
    step.kind === 'chord'
      ? 'The line through P and Q meets the curve once more, at R*. Reflect R* in the x-axis and you have P + Q.'
      : step.kind === 'tangent'
        ? 'P = Q: the line is the tangent at P, and the same rule gives P + P = 2P.'
        : 'The line is vertical, so its third meeting point is O, the point at infinity: P + Q = O, and Q is −P.';

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label={`The real curve ${c.equation} with two points P and Q you can drag, the line through them, the third point R* and its reflection P + Q.`}
      />
      <DemoControls>
        <DemoCallout>{text}</DemoCallout>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat label="P" value={pt(points.P)} />
          <DemoStat label="Q" value={pt(points.Q)} />
          <DemoStat label="P + Q" value={pt(step.sum)} />
        </div>
        <Legend>
          <Key colour={FIG.curveLine}>the curve over the real numbers</Key>
          <Key colour={FIG.P}>P</Key>
          <Key colour={FIG.Q}>Q</Key>
          <Key colour={FIG.line}>the line and R*</Key>
          <Key colour={FIG.sum}>P + Q</Key>
        </Legend>
        <DemoNote>
          Drag P or Q along the curve (with the canvas focused, the arrow keys move them). The same rule over the rational numbers, with
          every special case, is in the Birch and Swinnerton-Dyer module. Next tab: the same equation with arithmetic modulo a prime.
        </DemoNote>
      </DemoControls>
    </>
  );
}
