'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { dist, midpoint, vec } from '@/lib/geometry/core';
import { formatGeneral, formatSlopeIntercept, lineThrough, slopeFraction, slopeOf } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VIEW, drawPlane, keepOnBoard, num, paren, pointText, useSnapAll } from './shared';

/**
 * Two points on a grid: the distance by Pythagoras, the midpoint by
 * averaging, the slope as rise over run, and the line's equation in its two
 * usual forms.
 */

export function GridPointsPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: vec(-4, -2), B: vec(2, 1) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A, B }) => {
      drawPlane(b);
      const run = B.x - A.x;
      const rise = B.y - A.y;
      const same = dist(A, B) < 1e-9;
      if (!same) b.line(A, B, { colour: INK.accent, width: 1.5 });
      const R = vec(B.x, A.y);
      if (!same) {
        b.polygon([A, R, B], { fill: 'rgba(52, 211, 153, 0.08)', colour: 'none' });
        if (Math.abs(run) > 1e-9) {
          b.segment(A, R, { colour: SIDES[0], width: 2.5, dash: [6, 4] });
          b.text(midpoint(A, R), `run = ${num(run)}`, { colour: SIDES[0], align: 'center', dy: rise >= 0 ? 18 : -10 });
        }
        if (Math.abs(rise) > 1e-9) {
          b.segment(R, B, { colour: SIDES[1], width: 2.5, dash: [6, 4] });
          b.text(midpoint(R, B), `rise = ${num(rise)}`, { colour: SIDES[1], align: run >= 0 ? 'left' : 'right', dx: run >= 0 ? 8 : -8, dy: 4 });
        }
        if (Math.abs(run) > 1e-9 && Math.abs(rise) > 1e-9) b.angle(R, A, B, { radiusPx: 12 });
        b.segment(A, B, { colour: SIDES[2], width: 3 });
        const M = midpoint(A, B);
        b.point(M, INK.result, 5);
        b.text(M, `M ${pointText(M)}`, { colour: INK.result, align: run * rise >= 0 ? 'right' : 'left', dx: run * rise >= 0 ? -10 : 10, dy: -8 });
      }
      b.handle(A, `A ${pointText(A)}`);
      b.handle(B, `B ${pointText(B)}`);
    },
  });
  useSnapAll(snap, setPoints);

  const { A, B } = points;
  const run = B.x - A.x;
  const rise = B.y - A.y;
  const line = lineThrough(A, B);
  const m = line ? slopeOf(line) : null;
  const fraction = slopeFraction(A, B);
  const M = midpoint(A, B);
  const distance = Math.sqrt(run * run + rise * rise);

  let slopeText = '—';
  if (line && m === null) slopeText = 'undefined';
  else if (m !== null) slopeText = fraction && fraction.includes('/') ? `${fraction} ≈ ${num(m)}` : num(m);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`A coordinate grid with A at ${pointText(A)} and B at ${pointText(B)}. Drag the points, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="distance √(run^2 + rise^2)" value={num(distance)} tone="amber" />
          <DemoStat label="midpoint ((x_1 + x_2)/2, (y_1 + y_2)/2)" value={pointText(M)} tone="emerald" />
          <DemoStat label="slope m = rise / run" value={slopeText} />
          <DemoStat label="run, rise" value={`${num(run)}, ${num(rise)}`} tone="cyan" />
        </div>
        {line ? (
          <DemoCallout>
            <div className="space-y-1">
              <div>
                Distance: √({paren(run)}² + {paren(rise)}²) = √{num(run * run + rise * rise)} = {num(distance)} units, by Pythagoras on the
                shaded right triangle.
              </div>
              <div>
                Slope: {m === null ? <>run = 0, and nothing can be divided by 0: a vertical line has no slope.</> : <>rise / run = {paren(rise)} / {paren(run)} = {slopeText}.</>}
              </div>
              <div>
                Slope–intercept form: <span className="font-mono">{formatSlopeIntercept(line)}</span>
                {m === null ? ' (a vertical line cannot be written as y = mx + c)' : ''}
              </div>
              <div>
                General form ax + by = c: <span className="font-mono">{formatGeneral(line)}</span>
              </div>
            </div>
          </DemoCallout>
        ) : (
          <DemoCallout tone="rose">A and B are the same point. One point does not fix a line: there is no slope and no equation. Drag them apart.</DemoCallout>
        )}
        <Legend>
          <Key colour={SIDES[0]} dashed>
            run (change in x)
          </Key>
          <Key colour={SIDES[1]} dashed>
            rise (change in y)
          </Key>
          <Key colour={SIDES[2]}>distance AB</Key>
          <Key colour={INK.result}>midpoint M</Key>
          <Key colour={INK.accent}>the line through A and B</Key>
        </Legend>
        <DemoNote>
          Coordinates are in grid units, read from the drawing to two decimal places. The midpoint is the average of the two
          points; the slope is the same wherever you measure it along a straight line. With snapping on, the equation’s
          coefficients are whole numbers with no common factor.
        </DemoNote>
      </DemoControls>
    </>
  );
}
