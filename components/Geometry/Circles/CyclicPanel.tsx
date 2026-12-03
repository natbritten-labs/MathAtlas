'use client';

import React, { useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { type Vec, dist, polar, vec } from '@/lib/geometry/core';
import { interiorAngles, projectOntoCircle } from '@/lib/geometry/circles';
import { useBoard } from '../shared/board';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { CIRCLE, VIEW, deg, degShort, drawCircle, soft, stayOnCircle } from './figure';

/**
 * A cyclic quadrilateral: opposite angles add to 180°. Free D from the
 * circle and the sums move apart, one above 180° and one below.
 */

const O = CIRCLE.c;
const DEG1 = Math.PI / 180;
const PAIR_AC = SERIES[2];
const PAIR_BD = SERIES[3];
const LIMIT = 2.55;

type Id = 'A' | 'B' | 'C' | 'D';

export function CyclicPanel() {
  const [free, setFree] = useState(false);
  const onCircle = stayOnCircle(CIRCLE);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { A: polar(2, 20 * DEG1), B: polar(2, 115 * DEG1), C: polar(2, 200 * DEG1), D: polar(2, 290 * DEG1) },
    constrain: (id, p, all) => (id === 'D' && free ? vec(clamp(p.x, -LIMIT, LIMIT), clamp(p.y, -LIMIT, LIMIT)) : onCircle(p, all[id])),
    deps: [free],
    draw: (b, { A, B, C, D }) => {
      drawCircle(b, CIRCLE);
      const quad: Vec[] = [A, B, C, D];
      const angles = interiorAngles(quad);
      b.polygon(quad, { fill: angles ? 'rgba(96, 165, 250, 0.08)' : undefined, colour: INK.measured, width: 2.25 });
      if (angles) {
        quad.forEach((p, i) => {
          const colour = i % 2 === 0 ? PAIR_AC : PAIR_BD;
          const prev = quad[(i + 3) % 4];
          const next = quad[(i + 1) % 4];
          if (angles[i] < Math.PI) b.angle(p, prev, next, { colour, radiusPx: 22, fill: true, text: degShort(angles[i]) });
          else b.text(p, `${degShort(angles[i])} (reflex)`, { colour, dx: 12, dy: 18 });
        });
      }
      (['A', 'B', 'C', 'D'] as const).forEach((id, i) => {
        const p = quad[i];
        const d = dist(p, O);
        const out = d > 1e-9 ? { x: (p.x / d) * 14, y: (-p.y / d) * 14 } : { x: 10, y: -10 };
        b.handle(p);
        b.text(p, id, { colour: INK.text, align: 'center', dx: out.x * 1.3, dy: out.y * 1.3 + 4 });
      });
      if (free) b.circle(O, CIRCLE.r, { colour: soft('#2dd4bf', 0.5), width: 1, dash: [4, 4] });
    },
  });

  const { A, B, C, D } = points;
  const angles = interiorAngles([A, B, C, D]);
  const sumAC = angles ? angles[0] + angles[2] : null;
  const sumBD = angles ? angles[1] + angles[3] : null;
  const offBy = dist(D, O) - CIRCLE.r;
  const onIt = Math.abs(offBy) < 1e-9;

  const toggle = (on: boolean) => {
    setFree(on);
    if (!on) setPoints((old) => ({ ...old, D: dist(old.D, O) < 1e-9 ? polar(2, 290 * DEG1) : projectOntoCircle(old.D, CIRCLE) }));
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[400px]"
          aria-label={`A quadrilateral ABCD with its corners on a circle. Angle A plus angle C is ${deg(sumAC)}, angle B plus angle D is ${deg(sumBD)}. Drag the corners, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <ToggleButton pressed={free} onPressedChange={toggle}>
          Let D leave the circle
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="∠A + ∠C" value={deg(sumAC)} tone="amber" />
          <DemoStat label="∠B + ∠D" value={deg(sumBD)} tone="rose" />
          <DemoStat label="predicted for a cyclic quadrilateral" value="180.00°" tone="teal" />
          <DemoStat label="D’s distance from the circle" value={`${onIt ? '0.00' : fixed(Math.abs(offBy), 2)} units ${onIt ? '' : offBy < 0 ? 'inside' : 'outside'}`} />
        </div>
        {!angles && (
          <DemoCallout tone="amber">
            The corners are out of order round the circle (or two are on top of each other), so ABCD crosses itself and has
            no inside angles. Drag them back into order.
          </DemoCallout>
        )}
        {angles && free && !onIt && (
          <DemoCallout tone="amber">
            {offBy < 0
              ? 'D is inside the circle: ∠D has opened up, ∠B + ∠D is more than 180°, and ∠A + ∠C less. Only on the circle do both come to 180°.'
              : 'D is outside the circle: ∠D has closed up, ∠B + ∠D is less than 180°, and ∠A + ∠C more. Only on the circle do both come to 180°.'}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={PAIR_AC}>angles A and C</Key>
          <Key colour={PAIR_BD}>angles B and D</Key>
        </Legend>
        <DemoNote>
          Drag the corners round the circle, keeping them in order. The four angles are measured from the drawing. The
          two sums always add to 360°, because any quadrilateral’s angles do; the theorem is that on a circle they split
          exactly in half.
        </DemoNote>
      </DemoControls>
    </>
  );
}
