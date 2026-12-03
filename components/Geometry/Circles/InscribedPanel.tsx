'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { angleAt, cross, dist, polar, rotate, sub } from '@/lib/geometry/core';
import { arcSide, predictedInscribedAngle } from '@/lib/geometry/circles';
import { useBoard } from '../shared/board';
import { INK, SERIES, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CIRCLE, TOUCH, VIEW, arcAwayFrom, deg, degShort, drawCircle, soft, stayOnCircle } from './figure';

/**
 * The inscribed angle theorem: ∠APB is half the central angle on the far
 * arc, wherever P goes. "Show why" splits the figure along the diameter
 * through P into two isosceles triangles.
 */

const O = CIRCLE.c;
const ALPHA = SERIES[2];
const BETA = SERIES[6];
const DEG1 = Math.PI / 180;

type Id = 'A' | 'B' | 'P';

export function InscribedPanel() {
  const [why, setWhy] = useState(false);
  const [orbit, setOrbit] = useState(false);
  const onCircle = stayOnCircle(CIRCLE);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { A: polar(2, 205 * DEG1), B: polar(2, -25 * DEG1), P: polar(2, 110 * DEG1) },
    constrain: (id, p, all) => onCircle(p, all[id]),
    deps: [why],
    draw: (b, { A, B, P }) => {
      drawCircle(b, CIRCLE);
      const chord = dist(A, B) > TOUCH;
      const where = arcSide(A, B, P, O);
      if (chord && where) {
        const [a0, a1] = arcAwayFrom(CIRCLE, A, B, P);
        b.arc(O, CIRCLE.r, a0, a1, { colour: INK.result, width: 4 });
        // The central angle on the same arc, drawn at O (reflex when P is on the minor arc).
        b.arc(O, 0.42, a0, a1, { colour: INK.result, width: 1.75 });
        const mid = (a0 + a1) / 2;
        b.text(O, degShort(a1 - a0), { colour: INK.result, align: 'center', dx: Math.cos(mid) * 48, dy: -Math.sin(mid) * 48 + 4 });
        b.segment(O, A, { colour: INK.result, width: 1.5 });
        b.segment(O, B, { colour: INK.result, width: 1.5 });
      }
      if (chord) b.segment(A, B, { colour: INK.construct, width: 1.25, dash: [5, 4] });

      if (why && chord && where) {
        const P2 = sub({ x: 2 * O.x, y: 2 * O.y }, P);
        b.polygon([O, P, A], { fill: soft(ALPHA, 0.14), colour: 'none' });
        b.polygon([O, P, B], { fill: soft(BETA, 0.14), colour: 'none' });
        b.segment(P, P2, { colour: INK.construct, width: 1.25, dash: [6, 4] });
        b.point(P2, INK.muted, 3);
        b.text(P2, 'P′', { colour: INK.muted, dx: 8, dy: 4 });
        b.ticks(O, A, 1, INK.text);
        b.ticks(O, P, 1, INK.text);
        b.ticks(O, B, 1, INK.text);
        const alpha = angleAt(O, P, A);
        const beta = angleAt(O, P, B);
        b.angle(P, O, A, { colour: ALPHA, radiusPx: 34, text: 'α' });
        b.angle(A, P, O, { colour: ALPHA, radiusPx: 26, text: 'α' });
        b.angle(P, O, B, { colour: BETA, radiusPx: 46, text: 'β' });
        b.angle(B, P, O, { colour: BETA, radiusPx: 26, text: 'β' });
        if (alpha > 0.5 * DEG1) b.angle(O, P2, A, { colour: ALPHA, radiusPx: 18, text: '2α' });
        if (beta > 0.5 * DEG1) b.angle(O, P2, B, { colour: BETA, radiusPx: 26, text: '2β' });
      }

      b.segment(P, A, { colour: INK.measured, width: 2.25 });
      b.segment(P, B, { colour: INK.measured, width: 2.25 });
      if (where && !why) b.angle(P, A, B, { colour: INK.angle, radiusPx: 28, fill: true, text: degShort(angleAt(A, P, B)) });
      b.handle(A, 'A');
      b.handle(B, 'B');
      b.handle(P, 'P');
    },
  });

  // "Move P round": P travels anticlockwise round the circle.
  useAnimationLoop((dt) => setPoints((old) => ({ ...old, P: rotate(old.P, dt * 0.6, O) })), orbit);

  const { A, B, P } = points;
  const chord = dist(A, B) > 1e-3;
  const where = chord ? arcSide(A, B, P, O, TOUCH) : null;
  const inscribed = where ? angleAt(A, P, B) : null;
  const central = chord ? angleAt(A, O, B) : null;
  const predicted = chord ? predictedInscribedAngle(A, B, P, O) : null;

  // For "Show why": the two base angles and the two angles at O, all measured separately.
  const P2 = { x: 2 * O.x - P.x, y: 2 * O.y - P.y };
  const alpha = angleAt(O, P, A);
  const beta = angleAt(O, P, B);
  const atOA = angleAt(P2, O, A);
  const atOB = angleAt(P2, O, B);
  // Is the diameter through P inside the angle APB?
  const u = sub(A, P);
  const v = sub(B, P);
  const w = sub(O, P);
  const inside = cross(u, w) * cross(w, v) > 0;

  const label = where === 'minor' ? '180° − ½∠AOB' : where === 'semicircle' ? '90° (AB is a diameter)' : '½∠AOB';

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[400px]"
          aria-label={`A circle with points A, B and P on it. The angle APB measures ${deg(inscribed)} and the central angle AOB ${deg(central)}. Drag the points round the circle, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={orbit} onPressedChange={setOrbit}>
            Move P round
          </ToggleButton>
          <ToggleButton pressed={why} onPressedChange={setWhy}>
            Show why
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="∠APB, measured" value={deg(inscribed)} tone="violet" />
          <DemoStat label="∠AOB, measured" value={deg(central)} tone="emerald" />
          <DemoStat label={`predicted: ${label}`} value={deg(predicted)} tone="teal" />
          <DemoStat label="P is on the" value={where === null ? '—' : where === 'semicircle' ? 'semicircle' : `${where} arc`} />
        </div>
        {!chord && <DemoCallout tone="amber">A and B are at the same place, so there is no chord and no angle to measure.</DemoCallout>}
        {chord && !where && <DemoCallout tone="amber">P is sitting on A or B, where the angle APB has no meaning. Move it along the circle.</DemoCallout>}
        {why && chord && where && (
          <DemoCallout tone="blue">
            {`OA, OP and OB are radii, so triangles OPA and OPB are isosceles: α = ${deg(alpha)}, β = ${deg(beta)}. `}
            {inside
              ? `The diameter PP′ runs inside the angle, so ∠APB = α + β = ${deg(alpha + beta)}, and the angles at O on the far side are 2α + 2β = ${deg(atOA)} + ${deg(atOB)} = ${deg(atOA + atOB)}: twice as much.`
              : `The centre is outside the angle, so ∠APB = |α − β| = ${deg(Math.abs(alpha - beta))}, and at O the difference |2α − 2β| = |${deg(atOA)} − ${deg(atOB)}| = ${deg(Math.abs(atOA - atOB))}: twice as much.`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.angle}>the inscribed angle ∠APB</Key>
          <Key colour={INK.result}>the arc P looks at, and the central angle on it</Key>
          {why && <Key colour={ALPHA}>triangle OPA</Key>}
          {why && <Key colour={BETA}>triangle OPB</Key>}
        </Legend>
        <DemoNote>
          Drag A, B or P round the circle. The angles are measured from the drawing, separately, so their agreement is
          not built in. The green arc is the one P looks across; when P crosses to the other side of AB the green arc
          and the central angle switch to the long way round (more than 180°), and ∠APB is still half of it.
        </DemoNote>
      </DemoControls>
    </>
  );
}

