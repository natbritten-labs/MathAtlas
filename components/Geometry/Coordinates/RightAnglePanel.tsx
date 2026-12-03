'use client';

import React, { useEffect } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, length, scale, toDegrees, vec } from '@/lib/geometry/core';
import { semicircleFacts } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Algebra, Step, VIEW, drawPlane, keepOnBoard, num, paren, pointText } from './shared';

/**
 * The angle in a semicircle is a right angle, proved by a dot product that
 * comes out as r² − r² = 0. The centre sits at the origin to keep the
 * algebra short.
 */

const O = vec(0, 0);
const R_MIN = 1;
const R_MAX = 4;

/** Put p on the circle of radius r about the origin, in its own direction. */
const onCircle = (p: Vec, r: number): Vec => {
  const l = length(p);
  return l > 1e-9 ? scale(p, r / l) : vec(0, r);
};

export function RightAnglePanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard<'B' | 'P'>({
    view: VIEW,
    initial: { B: vec(3, 1), P: onCircle(vec(-1, 3), Math.sqrt(10)) },
    constrain: (id, p, all) => {
      if (id === 'P') return onCircle(p, length(all.B));
      const q = keepOnBoard(p, snap);
      const r = length(q);
      return r >= R_MIN && r <= R_MAX ? q : all.B;
    },
    deps: [snap],
    draw: (b, { B, P: rawP }) => {
      drawPlane(b);
      const f = semicircleFacts(O, B, rawP);
      const { A, P } = f;
      b.circle(O, f.r, { colour: INK.construct, width: 1.5 });
      b.segment(A, B, { colour: INK.measured, width: 2 });
      b.point(O, INK.text, 3.5);
      b.text(O, 'O', { colour: INK.text, dx: 6, dy: 16 });
      b.segment(P, A, { colour: INK.cosine, width: 2.5 });
      b.segment(P, B, { colour: INK.sine, width: 2.5 });
      if (f.angle !== null) b.angle(P, A, B, { colour: INK.result, radiusPx: 16 });
      b.point(A, INK.measured, 5);
      b.text(A, `A ${pointText(A)}`, { colour: INK.text, align: 'right', dx: -10, dy: -10 });
      b.handle(B, `B ${pointText(B)}`);
      b.handle(P, `P ${pointText(P)}`);
    },
  });

  const { B } = points;
  // When B moves the circle changes size: keep P on it. When snapping is switched on, snap B to the grid.
  useEffect(() => {
    setPoints((old) => {
      let nextB = old.B;
      if (snap) {
        nextB = keepOnBoard(old.B, true);
        const r = length(nextB);
        if (r < R_MIN || r > R_MAX) nextB = vec(3, 1);
      }
      const r = length(nextB);
      const nextP = onCircle(old.P, r);
      if (nextB.x === old.B.x && nextB.y === old.B.y && Math.abs(length(old.P) - r) < 1e-12) return old;
      return { B: nextB, P: nextP };
    });
  }, [snap, B.x, B.y, setPoints]);

  const f = semicircleFacts(O, B, points.P);
  const { A, P, r } = f;
  const p = B.x;
  const q = B.y;
  const first = (P.x + p) * (P.x - p);
  const second = (P.y + q) * (P.y - q);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`A circle of radius ${num(r)} about the origin, with diameter from A ${pointText(A)} to B ${pointText(B)} and a point P at ${pointText(P)} on the circle. Drag B to turn or resize the diameter and P to move round the circle, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <Algebra>
          <Step
            general={
              <>
                Put the centre at the origin. If B = (p, q), the other end of the diameter is A = (−p, −q), and P = (x, y) is on the circle when x² + y² = p² + q² = r².
              </>
            }
            numbers={
              <>
                p = {num(p)}, q = {num(q)}, r² = {num(p * p + q * q)}; P = {pointText(P)}
              </>
            }
          />
          <Step
            general={
              <>
                (P − A)·(P − B) = (x + p)(x − p) + (y + q)(y − q) = x² + y² − (p² + q²) = r² − r² = 0. A dot product of zero means the two arrows are at right angles (see the third demo).
              </>
            }
            numbers={
              <>
                ({num(P.x)} + {paren(p)})({num(P.x)} − {paren(p)}) + ({num(P.y)} + {paren(q)})({num(P.y)} − {paren(q)}) = {num(first)} + {paren(second)} = {num(first + second)}
              </>
            }
          />
        </Algebra>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label="(P − A)·(P − B), from the figure" value={fixed(f.dot, 2)} tone="teal" />
          <DemoStat label="angle APB, measured" value={f.angle === null ? '—' : `${fixed(toDegrees(f.angle), 2)}°`} tone="emerald" />
          <DemoStat label="radius r" value={`${num(r)} units`} />
        </div>
        {f.angle === null && (
          <DemoCallout tone="amber">
            P is at an end of the diameter, so one of the arrows PA, PB has no length and there is no angle to measure. The dot product is still 0.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.cosine}>PA</Key>
          <Key colour={INK.sine}>PB</Key>
          <Key colour={INK.result}>the angle at P</Key>
        </Legend>
        <DemoNote>
          P stays on the circle wherever you drag it; drag B to turn the diameter or change the radius (between 1 and 4
          units). Coordinates are rounded to two decimals in the second line of the algebra, so its last sum can be off by a
          hundredth; the readouts use the exact positions. The angle is measured from the directions of PA and PB, not from the
          dot product.
        </DemoNote>
      </DemoControls>
    </>
  );
}
