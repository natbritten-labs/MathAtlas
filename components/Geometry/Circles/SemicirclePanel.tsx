'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { angleAt, dist, polar } from '@/lib/geometry/core';
import { predictedInscribedAngle } from '@/lib/geometry/circles';
import { useBoard } from '../shared/board';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CIRCLE, TOUCH, VIEW, deg, degShort, drawCircle, soft, stayOnCircle } from './figure';

/**
 * Thales' theorem: with AB a diameter, ∠APB is a right angle wherever P is.
 * Turning A turns the whole diameter; B is always opposite A.
 */

const O = CIRCLE.c;
const ALPHA = SERIES[2];
const BETA = SERIES[6];
const DEG1 = Math.PI / 180;

type Id = 'A' | 'P';

export function SemicirclePanel() {
  const [why, setWhy] = useState(false);
  const onCircle = stayOnCircle(CIRCLE);

  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial: { A: polar(2, 190 * DEG1), P: polar(2, 60 * DEG1) },
    constrain: (id, p, all) => onCircle(p, all[id]),
    deps: [why],
    draw: (b, { A, P }) => {
      const B = { x: 2 * O.x - A.x, y: 2 * O.y - A.y };
      drawCircle(b, CIRCLE);
      b.segment(A, B, { colour: INK.result, width: 2.5 });
      const ok = dist(P, A) > TOUCH && dist(P, B) > TOUCH;
      if (why && ok) {
        b.polygon([O, P, A], { fill: soft(ALPHA, 0.14), colour: 'none' });
        b.polygon([O, P, B], { fill: soft(BETA, 0.14), colour: 'none' });
        b.segment(O, P, { colour: INK.construct, width: 1.5 });
        b.ticks(O, A, 1);
        b.ticks(O, B, 1);
        b.ticks(O, P, 1);
        b.angle(A, P, O, { colour: ALPHA, radiusPx: 26, text: 'α' });
        b.angle(P, O, A, { colour: ALPHA, radiusPx: 30, text: 'α' });
        b.angle(B, P, O, { colour: BETA, radiusPx: 26, text: 'β' });
        b.angle(P, O, B, { colour: BETA, radiusPx: 42, text: 'β' });
      }
      b.segment(P, A, { colour: INK.measured, width: 2.25 });
      b.segment(P, B, { colour: INK.measured, width: 2.25 });
      if (ok && !why) b.angle(P, A, B, { colour: INK.angle, radiusPx: 26, fill: true, text: degShort(angleAt(A, P, B)) });
      b.handle(A, 'A');
      b.point(B, INK.text, 4);
      b.text(B, 'B', { dx: 10, dy: -10 });
      b.handle(P, 'P');
    },
  });

  const { A, P } = points;
  const B = { x: 2 * O.x - A.x, y: 2 * O.y - A.y };
  const ok = dist(P, A) > TOUCH && dist(P, B) > TOUCH;
  const measured = ok ? angleAt(A, P, B) : null;
  const predicted = ok ? predictedInscribedAngle(A, B, P, O) : null;
  const alpha = angleAt(O, P, A);
  const beta = angleAt(O, P, B);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[400px]"
          aria-label={`A circle with a diameter AB and a point P on the circle. The angle APB measures ${deg(measured)}. Drag A to turn the diameter or P round the circle, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <ToggleButton pressed={why} onPressedChange={setWhy}>
          Show why
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label="∠APB, measured" value={deg(measured)} tone="violet" />
          <DemoStat label="predicted: half of 180°" value={deg(predicted)} tone="teal" />
          <DemoStat label="∠AOB (a straight line)" value={deg(angleAt(A, O, B))} tone="emerald" />
        </div>
        {!ok && <DemoCallout tone="amber">P is sitting on an end of the diameter, where there is no angle. Move it along the circle.</DemoCallout>}
        {why && ok && (
          <DemoCallout tone="blue">
            {`OA = OP = OB, so both triangles are isosceles. The angles of the whole triangle APB add to 180°: α + β + (α + β) = 180°, so α + β = 90°. Measured: α = ${deg(alpha)}, β = ${deg(beta)}, α + β = ${deg(alpha + beta)}.`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.result}>the diameter AB</Key>
          <Key colour={INK.angle}>∠APB</Key>
        </Legend>
        <DemoNote>
          Drag P anywhere on the circle, or drag A to turn the diameter (B stays opposite A). The angle is measured from
          the drawing; the small square appears when it is within half a degree of 90°.
        </DemoNote>
      </DemoControls>
    </>
  );
}
