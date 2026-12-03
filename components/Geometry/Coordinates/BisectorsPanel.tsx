'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { midpoint, vec } from '@/lib/geometry/core';
import { circumcentreBySolving, formatGeneral } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Algebra, Step, VIEW, drawPlane, keepOnBoard, num, paren, pointText, twoPointsOn, useSnapAll } from './shared';

/**
 * The perpendicular bisectors of a triangle's sides meet in one point, found
 * by solving two of their equations; it is the same distance from all
 * three vertices, so it lies on the third bisector and is the circumcentre.
 */

export function BisectorsPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: vec(-4, -2), B: vec(3, -3), C: vec(1, 3) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A, B, C }) => {
      drawPlane(b);
      const f = circumcentreBySolving(A, B, C);
      if (f.centre && f.distances && f.distances[0] < 1000) b.circle(f.centre, f.distances[0], { colour: INK.result, width: 1.5, dash: [6, 5] });
      const lines: [typeof f.ab, string, number[] | undefined][] = [
        [f.ab, INK.cosine, undefined],
        [f.bc, INK.sine, undefined],
        [f.ca, INK.tangent, [6, 5]],
      ];
      for (const [line, colour, dash] of lines) {
        if (!line) continue;
        const [u, v] = twoPointsOn(line);
        b.line(u, v, { colour, width: 1.5, dash });
      }
      b.polygon([A, B, C], { colour: INK.measured, width: 2 });
      b.ticks(A, midpoint(A, B), 1, INK.cosine);
      b.ticks(midpoint(A, B), B, 1, INK.cosine);
      b.ticks(B, midpoint(B, C), 2, INK.sine);
      b.ticks(midpoint(B, C), C, 2, INK.sine);
      const v = b.visible;
      if (f.centre && f.centre.x > v.xMin && f.centre.x < v.xMax && f.centre.y > v.yMin && f.centre.y < v.yMax) {
        b.point(f.centre, INK.result, 6);
        b.text(f.centre, 'O', { colour: INK.result, dx: 9, dy: -8 });
      }
      b.handle(A, `A ${pointText(A)}`);
      b.handle(B, `B ${pointText(B)}`);
      b.handle(C, `C ${pointText(C)}`);
    },
  });
  useSnapAll(snap, setPoints);

  const { A, B, C } = points;
  const f = circumcentreBySolving(A, B, C);
  const s = f.solution;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`A triangle with vertices A ${pointText(A)}, B ${pointText(B)} and C ${pointText(C)}, with the perpendicular bisectors of its sides. Drag the vertices, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <Algebra>
          <Step
            general={
              <>
                A point X is as far from A as from B when |X − A|² = |X − B|². The x² and y² cancel, leaving a straight line: 2(B − A)·X = |B|² − |A|², the perpendicular bisector of AB.
              </>
            }
            numbers={
              f.ab && f.bc ? (
                <>
                  bisector of AB: {formatGeneral(f.ab)}; bisector of BC: {formatGeneral(f.bc)}
                </>
              ) : (
                <>two of the vertices are the same point, so one side has no bisector</>
              )
            }
          />
          {f.ab && f.bc && s && (
            <Step
              general={<>Solve the two equations together by elimination, as in the first demo.</>}
              numbers={
                s.kind === 'point' ? (
                  <>
                    ({paren(f.ab.a)}·{paren(f.bc.b)} − {paren(f.bc.a)}·{paren(f.ab.b)})x = {paren(f.ab.c)}·{paren(f.bc.b)} − {paren(f.bc.c)}·{paren(f.ab.b)}, so x ={' '}
                    {num(s.nx)} / {paren(s.det)} = {num(s.point.x)}; likewise y = {num(s.ny)} / {paren(s.det)} = {num(s.point.y)}
                  </>
                ) : (
                  <>the two bisectors are parallel: no solution</>
                )
              }
            />
          )}
          <Step
            general={
              <>
                The solution O is as far from A as from B, and as far from B as from C, so it is as far from C as from A: it lies on the third bisector too, and the circle about O through A passes through all three vertices.
              </>
            }
            numbers={
              f.ca && f.centre ? (
                <>
                  bisector of CA: {formatGeneral(f.ca)}; at O = {pointText(f.centre)}: {paren(f.ca.a)}·{paren(f.centre.x)} + {paren(f.ca.b)}·{paren(f.centre.y)} ={' '}
                  {num(f.ca.a * f.centre.x + f.ca.b * f.centre.y)}
                </>
              ) : undefined
            }
          />
        </Algebra>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="O, by solving" value={f.centre ? pointText(f.centre) : '—'} tone="emerald" />
          <DemoStat label="OA, OB, OC, measured" value={f.distances ? f.distances.map((d) => fixed(d, 2)).join(' · ') : '—'} />
          <DemoStat label="distance from O to the third bisector" value={f.thirdResidual === null ? '—' : fixed(Math.abs(f.thirdResidual), 2)} tone="amber" />
          <DemoStat label="radius of the circle" value={f.distances ? `${fixed(f.distances[0], 2)} units` : '—'} />
        </div>
        {!f.centre && (
          <DemoCallout tone="amber">
            {s && s.kind !== 'point'
              ? 'The three vertices are in a line, so the bisectors are parallel and never meet: no circle passes through three points in a line.'
              : 'Two vertices are on top of each other, so that side has no perpendicular bisector. Drag them apart.'}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.cosine}>bisector of AB</Key>
          <Key colour={INK.sine}>bisector of BC</Key>
          <Key colour={INK.tangent} dashed>
            bisector of CA, not used in the solving
          </Key>
          <Key colour={INK.result} dashed>
            the circle through A, B and C
          </Key>
        </Legend>
        <DemoNote>
          Only the first two bisectors are solved; the third is checked afterwards, and O always lands on it. The distances
          are measured from O to each vertex. Drag one vertex until the three are nearly in a line and watch O run off the
          board: the bisectors are becoming parallel.
        </DemoNote>
      </DemoControls>
    </>
  );
}
