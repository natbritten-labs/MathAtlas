'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { vec } from '@/lib/geometry/core';
import { medianFacts } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Algebra, Step, VIEW, drawPlane, keepOnBoard, num, paren, pointText, useSnapAll } from './shared';

/** The medians meet at the average of the vertices, two thirds of the way along each: proved by one line of algebra. */

export function MediansPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: vec(-5, -3), B: vec(4, -2), C: vec(-1, 4) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A, B, C }) => {
      drawPlane(b);
      const f = medianFacts(A, B, C);
      b.polygon([A, B, C], { fill: 'rgba(96, 165, 250, 0.07)', colour: INK.measured, width: 2 });
      const vertices = [A, B, C];
      const ends = [
        [B, C],
        [C, A],
        [A, B],
      ];
      f.mids.forEach((M, i) => {
        b.segment(vertices[i], M, { colour: INK.construct, width: 1.5 });
        b.ticks(ends[i][0], M, i + 1);
        b.ticks(M, ends[i][1], i + 1);
        b.point(M, INK.text, 3.5);
      });
      if (f.crossing) {
        b.point(f.crossing, INK.result, 6);
        b.text(f.crossing, 'G', { colour: INK.result, align: 'left', dx: 9, dy: -8 });
      }
      b.handle(A, `A ${pointText(A)}`);
      b.handle(B, `B ${pointText(B)}`);
      b.handle(C, `C ${pointText(C)}`);
    },
  });
  useSnapAll(snap, setPoints);

  const { A, B, C } = points;
  const f = medianFacts(A, B, C);
  const G = f.average;
  const along = A.x + (2 / 3) * ((B.x + C.x) / 2 - A.x);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`A triangle with vertices A ${pointText(A)}, B ${pointText(B)} and C ${pointText(C)}, and its three medians. Drag the vertices, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <Algebra>
          <Step
            general={
              <>
                Two thirds of the way from A = (x<sub>1</sub>, y<sub>1</sub>) to the midpoint of BC, the x-coordinate is x<sub>1</sub> + ⅔((x<sub>2</sub> + x<sub>3</sub>)/2 − x<sub>1</sub>) = (x<sub>1</sub> + x<sub>2</sub> + x<sub>3</sub>)/3
              </>
            }
            numbers={
              <>
                {num(A.x)} + ⅔(({num(B.x)} + {paren(C.x)})/2 − {paren(A.x)}) = {num(along)}, and ({num(A.x)} + {paren(B.x)} + {paren(C.x)})/3 = {num(G.x)}
              </>
            }
          />
          <Step
            general={
              <>
                The answer is the same whichever vertex we start from, because it treats the three alike. So all three medians pass through G = ((x<sub>1</sub> + x<sub>2</sub> + x<sub>3</sub>)/3, (y<sub>1</sub> + y<sub>2</sub> + y<sub>3</sub>)/3).
              </>
            }
            numbers={
              <>
                G = (({num(A.x)} + {paren(B.x)} + {paren(C.x)})/3, ({num(A.y)} + {paren(B.y)} + {paren(C.y)})/3) = {pointText(G)}
              </>
            }
          />
        </Algebra>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label="G, the average of the vertices" value={pointText(G)} tone="teal" />
          <DemoStat label="where the medians from A and B cross, measured" value={f.crossing ? pointText(f.crossing) : '—'} tone="emerald" />
          <DemoStat
            label="how far along each median the crossing is (⅔ = 0.667)"
            value={f.ratios ? f.ratios.map((r) => fixed(r, 3)).join(' · ') : '—'}
          />
        </div>
        {!f.crossing && (
          <DemoCallout tone="amber">
            The vertices are in a line, so the triangle is flat and its medians lie along one line: there is no single crossing to measure. The
            average G is still defined.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.construct}>the medians, vertex to the midpoint of the opposite side</Key>
          <Key colour={INK.result}>where they cross</Key>
        </Legend>
        <DemoNote>
          Tick marks show the equal halves of each side. The crossing and the fractions are measured from the drawing by
          intersecting two medians; G comes from the formula. The algebra proves the theorem for every triangle at once; the
          figure only shows it for the one on screen.
        </DemoNote>
      </DemoControls>
    </>
  );
}
