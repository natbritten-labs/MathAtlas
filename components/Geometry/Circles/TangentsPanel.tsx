'use client';

import React, { useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { type Circle, type Vec, add, angleAt, dist, midpoint, perp, power, rotate, sub, tangentPoints, vec } from '@/lib/geometry/core';
import { projectOntoCircle } from '@/lib/geometry/circles';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { deg, degShort, drawCircle } from './figure';

/**
 * The two tangents from an outside point: equal in length, each at right
 * angles to the radius it touches. Inside the circle there are none; on it, one.
 */

const CIRCLE: Circle = { c: { x: 0, y: 0 }, r: 1.5 };
const O = CIRCLE.c;
const VIEW = { xMin: -4, xMax: 4, yMin: -2.9, yMax: 2.9 };
/** Within this distance of the circle, P snaps onto it, so the single-tangent case can be reached. */
const SNAP = 0.06;

type Id = 'P';

function fit(p: Vec): Vec {
  const q = vec(clamp(p.x, -3.7, 3.7), clamp(p.y, -2.65, 2.65));
  return Math.abs(dist(q, O) - CIRCLE.r) < SNAP && dist(q, O) > 1e-9 ? projectOntoCircle(q, CIRCLE) : q;
}

export function TangentsPanel() {
  const [how, setHow] = useState(false);

  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial: { P: vec(3.3, 1.1) },
    constrain: (_id, p) => fit(p),
    deps: [how],
    draw: (b, { P }) => {
      drawCircle(b, CIRCLE);
      const touching = tangentPoints(P, CIRCLE);
      if (touching.length === 2) {
        if (how) {
          // The circle on diameter OP: by Thales, its meeting points with the circle make right angles.
          b.circle(midpoint(O, P), dist(O, P) / 2, { colour: INK.exact, width: 1.25, dash: [5, 4] });
        }
        b.segment(O, P, { colour: INK.construct, width: 1.25, dash: [5, 4] });
        touching.forEach((T, i) => {
          b.line(P, T, { colour: INK.tangent, width: 1, dash: [3, 5] });
          b.segment(P, T, { colour: INK.tangent, width: 3 });
          b.segment(O, T, { colour: INK.measured, width: 2 });
          b.angle(T, O, P, { colour: INK.angle, radiusPx: 14 });
          b.ticks(P, T, 2, INK.tangent);
          b.point(T, INK.tangent, 4.5);
          const out = sub(T, O);
          const d = Math.hypot(out.x, out.y);
          b.text(T, `T_${i + 1}`, { colour: INK.tangent, align: 'center', dx: (out.x / d) * 16, dy: (-out.y / d) * 16 + 4 });
        });
      } else if (touching.length === 1) {
        const T = touching[0];
        const along = perp(sub(T, O));
        b.line(T, add(T, along), { colour: INK.tangent, width: 3 });
        b.segment(O, T, { colour: INK.measured, width: 2 });
        b.angle(T, O, add(T, along), { colour: INK.angle, radiusPx: 14 });
      } else {
        // Inside: every line through P crosses the circle twice.
        for (let k = 0; k < 6; k++) {
          const dir = rotate(vec(1, 0), (k * Math.PI) / 6 + 0.2);
          b.line(P, add(P, dir), { colour: INK.construct, width: 1, dash: [3, 5] });
        }
      }
      b.handle(P, 'P');
    },
  });

  const { P } = points;
  const touching = tangentPoints(P, CIRCLE);
  const pw = power(P, CIRCLE);
  const t1 = touching.length === 2 ? dist(P, touching[0]) : null;
  const t2 = touching.length === 2 ? dist(P, touching[1]) : null;
  const right1 = touching.length >= 1 ? angleAt(O, touching[0], touching.length === 2 ? P : add(touching[0], perp(sub(touching[0], O)))) : null;
  const right2 = touching.length === 2 ? angleAt(O, touching[1], P) : null;
  const len = (x: number | null) => (x === null ? '—' : `${fixed(x, 3)} units`);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[320px] w-full touch-none sm:h-[380px]"
          aria-label={`A circle of radius 1.5 units and a point P ${touching.length === 2 ? `outside it, with two tangents of length ${len(t1)}` : touching.length === 1 ? 'on it, with one tangent' : 'inside it, where there are no tangents'}. Drag P, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <ToggleButton pressed={how} onPressedChange={setHow} disabled={touching.length !== 2}>
          Show how to find the touching points
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="PT_1, measured" value={len(t1)} tone="amber" />
          <DemoStat label="PT_2, measured" value={len(t2)} tone="amber" />
          <DemoStat label="predicted √(OP^2 − r^2)" value={pw > 0 && touching.length === 2 ? `${fixed(Math.sqrt(pw), 3)} units` : '—'} tone="teal" />
          <DemoStat label="∠OT_1P, measured" value={deg(right1)} tone="violet" />
          <DemoStat label="∠OT_2P, measured" value={deg(right2)} tone="violet" />
        </div>
        {touching.length === 1 && (
          <DemoCallout tone="blue">
            P is on the circle. There is exactly one tangent, the line through P at right angles to the radius: every other
            line through P cuts the circle a second time.
          </DemoCallout>
        )}
        {touching.length === 0 && (
          <DemoCallout tone="amber">
            P is inside the circle, so there is no tangent from P: every line through it crosses the circle twice. Drag P
            outside.
          </DemoCallout>
        )}
        {how && touching.length === 2 && (
          <DemoCallout tone="blue">
            {`The dashed circle has OP as a diameter. Where it meets the circle, the angle OTP is an angle in a semicircle, so it is ${degShort(Math.PI / 2)}: those are the touching points.`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.tangent}>tangents from P</Key>
          <Key colour={INK.measured}>radii to the touching points</Key>
          <Key colour={INK.angle}>right angles</Key>
          {how && (
            <Key colour={INK.exact} dashed>
              circle on diameter OP
            </Key>
          )}
        </Legend>
        <DemoNote>
          Drag P round, in and out of the circle; it clicks onto the circle when close. Lengths and angles are measured
          from the drawing; the two ticks on each tangent mark them as equal. The prediction comes from Pythagoras in the
          right triangle OTP.
        </DemoNote>
      </DemoControls>
    </>
  );
}
