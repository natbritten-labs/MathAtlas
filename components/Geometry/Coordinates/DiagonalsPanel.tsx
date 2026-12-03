'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, add, sub, vec } from '@/lib/geometry/core';
import { parallelogramFacts } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Algebra, Step, VIEW, drawPlane, keepOnBoard, num, paren, pointText, useSnapAll } from './shared';

/** The diagonals of a parallelogram bisect each other: both midpoints are (B + D)/2. */

type Id = 'A' | 'B' | 'D';
const inside = (p: Vec) => Math.abs(p.x) <= 6.4 && Math.abs(p.y) <= 4.4;

export function DiagonalsPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { A: vec(-5, -2), B: vec(1, -3), D: vec(-3, 2) },
    constrain: (id, p, all) => {
      const q = keepOnBoard(p, snap);
      const next = { ...all, [id]: q };
      // The fourth corner is computed, so refuse a move that would push it off the board.
      return inside(sub(add(next.B, next.D), next.A)) ? q : all[id];
    },
    deps: [snap],
    draw: (b, { A, B, D }) => {
      drawPlane(b);
      const f = parallelogramFacts(A, B, D);
      const { C } = f;
      b.polygon([A, B, C, D], { fill: 'rgba(96, 165, 250, 0.07)', colour: INK.measured, width: 2 });
      b.segment(A, C, { colour: INK.cosine, width: 1.75 });
      b.segment(B, D, { colour: INK.sine, width: 1.75 });
      b.ticks(A, f.midAC, 1, INK.cosine);
      b.ticks(f.midAC, C, 1, INK.cosine);
      b.ticks(B, f.midBD, 2, INK.sine);
      b.ticks(f.midBD, D, 2, INK.sine);
      b.point(f.midAC, INK.result, 6);
      b.point(C, INK.measured, 5);
      b.text(C, `C ${pointText(C)}`, { colour: INK.text, dx: 10, dy: -12 });
      b.handle(A, `A ${pointText(A)}`);
      b.handle(B, `B ${pointText(B)}`);
      b.handle(D, `D ${pointText(D)}`);
    },
  });
  useSnapAll(snap, setPoints);

  const { A, B, D } = points;
  const f = parallelogramFacts(A, B, D);
  const { C } = f;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`A parallelogram ABCD with A ${pointText(A)}, B ${pointText(B)}, D ${pointText(D)}, and C ${pointText(C)} worked out from them. Drag A, B or D, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <Algebra>
          <Step
            general={<>Side DC is a copy of side AB, so C = D + (B − A) = B + D − A.</>}
            numbers={
              <>
                C = ({num(B.x)} + {paren(D.x)} − {paren(A.x)}, {num(B.y)} + {paren(D.y)} − {paren(A.y)}) = {pointText(C)}
              </>
            }
          />
          <Step
            general={
              <>
                Midpoint of AC = (A + C)/2 = (A + B + D − A)/2 = (B + D)/2 = midpoint of BD. The two diagonals share their midpoint, so each cuts the other in half.
              </>
            }
            numbers={
              <>
                (A + C)/2 = (({num(A.x)} + {paren(C.x)})/2, ({num(A.y)} + {paren(C.y)})/2) = {pointText(f.midAC)}; (B + D)/2 = (({num(B.x)} + {paren(D.x)})/2,
                ({num(B.y)} + {paren(D.y)})/2) = {pointText(f.midBD)}
              </>
            }
          />
        </Algebra>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="midpoint of AC" value={pointText(f.midAC)} tone="cyan" />
          <DemoStat label="midpoint of BD" value={pointText(f.midBD)} tone="rose" />
          <DemoStat label="where the diagonals cross, measured" value={f.crossing ? pointText(f.crossing) : '—'} tone="emerald" />
          <DemoStat label="fraction of the way along AC" value={f.alongAC === null ? '—' : fixed(f.alongAC, 3)} />
        </div>
        {!f.crossing && (
          <DemoCallout tone="amber">
            A, B and D are in a line, so the parallelogram has collapsed and its diagonals lie along the same line. The two midpoints still agree,
            as the algebra says they must.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.cosine}>diagonal AC</Key>
          <Key colour={INK.sine}>diagonal BD</Key>
          <Key colour={INK.result}>the shared midpoint</Key>
        </Legend>
        <DemoNote>
          C is not dragged: it is placed at B + D − A, which is what makes ABCD a parallelogram. The crossing point is measured
          by intersecting the two diagonals, independently of the midpoint formula.
        </DemoNote>
      </DemoControls>
    </>
  );
}
