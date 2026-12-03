'use client';

import React from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { type Circle, type Vec, add, dist, power, scale, sub, tangentPoints, unit, vec } from '@/lib/geometry/core';
import { type Secant, secantThrough } from '@/lib/geometry/circles';
import { type Board, useBoard } from '../shared/board';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { drawCircle, soft } from './figure';
import { ArchCalculator } from './ArchCalculator';

/**
 * The power of a point: for every line through P that meets the circle at
 * two points, the product of the distances from P is the same, |OP² − r²|.
 * Inside, two chords (Elements III.35); outside, two secants or a tangent (III.36).
 */

const CIRCLE: Circle = { c: { x: 0, y: 0 }, r: 1.6 };
const O = CIRCLE.c;
const VIEW = { xMin: -4, xMax: 4, yMin: -2.9, yMax: 2.9 };
const COLOUR = { A: SERIES[3], B: SERIES[2], C: '#38bdf8', D: SERIES[6] };
/** Line handles keep at least this far from P, so each line has a direction. */
const GAP = 0.35;

type Id = 'P' | 'U' | 'V';

function drawSecant(b: Board, P: Vec, s: Secant, nearName: string, farName: string, near: string, far: string) {
  b.segment(P, s.far, { colour: soft(far, 0.45), width: 8 });
  b.segment(P, s.near, { colour: near, width: 3 });
  b.point(s.near, near, 4.5);
  b.point(s.far, far, 4.5);
  const label = (p: Vec, name: string, colour: string) => {
    const out = unit(sub(p, O)) ?? vec(1, 0);
    b.text(p, name, { colour, align: 'center', dx: out.x * 16, dy: -out.y * 16 + 4 });
  };
  if (s.tangent) label(s.near, 'T', near);
  else {
    label(s.near, nearName, near);
    label(s.far, farName, far);
  }
}

export function PowerPanel() {
  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { P: vec(-0.45, -0.35), U: vec(2.4, 1.9), V: vec(2.6, -1.3) },
    constrain: (id, p, all) => {
      const q = vec(clamp(p.x, -3.7, 3.7), clamp(p.y, -2.65, 2.65));
      if (id === 'P') return dist(q, all.U) < GAP || dist(q, all.V) < GAP ? all.P : q;
      if (dist(q, all.P) >= GAP) return q;
      const u = unit(sub(q, all.P));
      return u ? add(all.P, scale(u, GAP)) : all[id];
    },
    draw: (b, { P, U, V }) => {
      drawCircle(b, CIRCLE);
      b.line(P, U, { colour: INK.construct, width: 1 });
      b.line(P, V, { colour: INK.construct, width: 1 });
      const s1 = secantThrough(P, U, CIRCLE);
      const s2 = secantThrough(P, V, CIRCLE);
      if (s1) drawSecant(b, P, s1, 'A', 'B', COLOUR.A, COLOUR.B);
      if (s2) drawSecant(b, P, s2, 'C', 'D', COLOUR.C, COLOUR.D);
      b.handle(U, 'line 1', INK.construct);
      b.handle(V, 'line 2', INK.construct);
      b.handle(P, 'P');
    },
  });

  const { P, U, V } = points;
  const s1 = secantThrough(P, U, CIRCLE);
  const s2 = secantThrough(P, V, CIRCLE);
  const pw = power(P, CIRCLE);
  const where = Math.abs(pw) < 1e-9 ? 'on' : pw < 0 ? 'inside' : 'outside';
  const touching = tangentPoints(P, CIRCLE);

  const product = (s: Secant | null) => (s ? fixed(s.product, 3) : '—');
  const pair = (s: Secant | null, a: string, b: string) =>
    s ? (s.tangent ? `PT = ${fixed(s.nearDistance, 3)}, so PT² = ${fixed(s.product, 3)}` : `P${a} = ${fixed(s.nearDistance, 3)}, P${b} = ${fixed(s.farDistance, 3)}`) : 'misses the circle';

  const makeTangent = () => {
    if (touching.length === 2) setPoints((old) => ({ ...old, V: touching[0] }));
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[320px] w-full touch-none sm:h-[380px]"
          aria-label={`A circle of radius 1.6 units and a point P ${where === 'on' ? 'on' : where} it, with two lines through P. Along line 1 the product of distances is ${product(s1)}, along line 2 it is ${product(s2)}. Drag P or the grey line handles, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <ActionButton onClick={makeTangent} disabled={touching.length !== 2}>
          Make line 2 a tangent
        </ActionButton>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat label={`line 1: ${pair(s1, 'A', 'B')}`} value={s1 ? `PA × PB = ${product(s1)}` : '—'} tone="rose" />
          <DemoStat label={`line 2: ${pair(s2, 'C', 'D')}`} value={s2 ? `${s2.tangent ? 'PT^2' : 'PC × PD'} = ${product(s2)}` : '—'} tone="cyan" />
          <DemoStat label="predicted |OP^2 − r^2|" value={fixed(Math.abs(pw), 3)} tone="teal" />
        </div>
        {(!s1 || !s2) && (
          <DemoCallout tone="amber">
            {`${!s1 && !s2 ? 'Both lines miss' : !s1 ? 'Line 1 misses' : 'Line 2 misses'} the circle, so there is nothing to multiply along it. Turn it with its grey handle until it cuts the circle.`}
          </DemoCallout>
        )}
        {s1 && s2 && (
          <DemoCallout tone="blue">
            {where === 'inside'
              ? 'P is inside: two chords cross at P, and the two pieces of one chord multiply to the same as the two pieces of the other (Euclid, Elements III.35).'
              : where === 'outside'
                ? s1.tangent || s2.tangent
                  ? 'P is outside and one line is a tangent: its two meeting points have merged into T, and PT² equals the product along the other line (III.36).'
                  : 'P is outside: along each secant, the near distance times the far distance is the same. Turn a line until it just touches the circle and the product becomes the tangent squared.'
                : 'P is on the circle: one meeting point on each line is P itself, so both products are zero.'}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={COLOUR.A}>PA</Key>
          <Key colour={COLOUR.B}>PB (wide band)</Key>
          <Key colour={COLOUR.C}>PC</Key>
          <Key colour={COLOUR.D}>PD (wide band)</Key>
        </Legend>
        <DemoNote>
          Drag P anywhere, and turn each line with its grey handle. The near piece is drawn thin and bright, the far
          piece as a wide band beneath it (outside the circle the near piece lies inside the far one). The distances
          are measured along each line separately; the prediction uses only how far P is from the centre.
        </DemoNote>
      </DemoControls>
      <ArchCalculator />
    </>
  );
}
