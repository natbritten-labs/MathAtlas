'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, cross, scale, sub, vec } from '@/lib/geometry/core';
import { type QuadKind, varignon } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Algebra, Step, VIEW, drawPlane, keepOnBoard, num, paren, pointText, useSnapAll } from './shared';

/**
 * Varignon's theorem: the midpoints of the sides of any quadrilateral form a
 * parallelogram, with half the (shoelace) area.
 */

const vecText = (v: Vec) => `(${num(v.x)}, ${num(v.y)})`;

const KIND_TEXT: Record<QuadKind, string> = {
  convex: 'convex',
  'non-convex': 'non-convex (one corner dented in)',
  crossed: 'crossed (a bow tie)',
  flat: 'flat (all four corners in a line)',
};

export function VarignonPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: vec(-5, -3), B: vec(3, -3), C: vec(5, 2), D: vec(-2, 3) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A, B, C, D }) => {
      drawPlane(b);
      const v = varignon(A, B, C, D);
      const [P, Q, R, S] = v.midpoints;
      b.polygon([A, B, C, D], { fill: INK.areaSoft, colour: INK.measured, width: 2 });
      b.segment(A, C, { colour: INK.construct, width: 1, dash: [4, 5] });
      b.segment(B, D, { colour: INK.construct, width: 1, dash: [4, 5] });
      b.polygon([P, Q, R, S], { fill: INK.resultSoft, colour: INK.result, width: 2.5 });
      b.ticks(P, Q, 1, INK.result);
      b.ticks(S, R, 1, INK.result);
      b.ticks(Q, R, 2, INK.result);
      b.ticks(P, S, 2, INK.result);
      (
        [
          [P, 'P'],
          [Q, 'Q'],
          [R, 'R'],
          [S, 'S'],
        ] as [Vec, string][]
      ).forEach(([p, name]) => {
        b.point(p, INK.result, 4.5);
        b.text(p, name, { colour: INK.result, dx: 7, dy: 14 });
      });
      b.handle(A, 'A');
      b.handle(B, 'B');
      b.handle(C, 'C');
      b.handle(D, 'D');
    },
  });
  useSnapAll(snap, setPoints);

  const { A, B, C, D } = points;
  const v = varignon(A, B, C, D);
  const AC = sub(C, A);
  const BD = sub(D, B);
  const k = cross(AC, BD);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`A quadrilateral ABCD with A ${pointText(A)}, B ${pointText(B)}, C ${pointText(C)} and D ${pointText(D)}, and the parallelogram joining the midpoints of its sides. Drag the corners, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <Algebra>
          <Step
            general={
              <>
                P, Q, R, S are the midpoints of AB, BC, CD, DA. Then PQ = Q − P = (B + C)/2 − (A + B)/2 = (C − A)/2, and SR = R − S = (C + D)/2 − (D + A)/2 = (C − A)/2.
              </>
            }
            numbers={
              <>
                (C − A)/2 = (({num(C.x)} − {paren(A.x)})/2, ({num(C.y)} − {paren(A.y)})/2) = {vecText(scale(AC, 0.5))}
              </>
            }
          />
          <Step
            general={
              <>
                In the same way QR = PS = (D − B)/2. Opposite sides are the same arrow, so they are equal and parallel: PQRS is a parallelogram, whatever ABCD looks like.
              </>
            }
            numbers={
              <>
                (D − B)/2 = (({num(D.x)} − {paren(B.x)})/2, ({num(D.y)} − {paren(B.y)})/2) = {vecText(scale(BD, 0.5))}
              </>
            }
          />
          <Step
            general={
              <>
                Area of PQRS = ½(C − A) × ½(D − B) = ¼ k, and the shoelace area of ABCD is ½ k, where k = (C − A) × (D − B). So PQRS has half the area.
              </>
            }
            numbers={
              <>
                k = {paren(AC.x)}·{paren(BD.y)} − {paren(AC.y)}·{paren(BD.x)} = {num(k)}; ¼k = {num(k / 4)}, ½k = {num(k / 2)}
              </>
            }
          />
        </Algebra>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="PQ, measured from the midpoints" value={vecText(v.PQ)} tone="emerald" />
          <DemoStat label="SR, measured from the midpoints" value={vecText(v.SR)} tone="emerald" />
          <DemoStat label="area of ABCD (shoelace)" value={num(Math.abs(v.quadArea))} tone="amber" />
          <DemoStat label="area of PQRS ÷ area of ABCD" value={v.ratio === null ? '—' : fixed(v.ratio, 3)} />
        </div>
        <DemoCallout tone={v.kind === 'crossed' || v.kind === 'flat' ? 'amber' : undefined}>
          ABCD is {KIND_TEXT[v.kind]}.{' '}
          {v.kind === 'crossed' &&
            (v.ratio === null
              ? 'Its two loops have equal areas, so the shoelace formula gives 0, and PQRS has squashed flat: half of 0 is 0.'
              : 'PQRS is still a parallelogram. For a crossed shape the shoelace formula gives the difference of the two loops’ areas, and PQRS has half of that.')}
          {v.kind === 'flat' && 'The midpoints are in a line too: the parallelogram has squashed flat.'}
          {(v.kind === 'convex' || v.kind === 'non-convex') && `Area of PQRS = ${num(Math.abs(v.innerArea))}, exactly half of ${num(Math.abs(v.quadArea))}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>the quadrilateral ABCD</Key>
          <Key colour={INK.result}>the midpoint parallelogram PQRS</Key>
          <Key colour={INK.construct} dashed>
            diagonals AC and BD, parallel to its sides
          </Key>
        </Legend>
        <DemoNote>
          Drag a corner across the opposite side to make a dented or crossed quadrilateral: the midpoints still make a
          parallelogram. Each side of PQRS is parallel to a diagonal and half as long. Areas are in square grid units, from
          the shoelace formula applied to the corners as drawn.
        </DemoNote>
      </DemoControls>
    </>
  );
}
