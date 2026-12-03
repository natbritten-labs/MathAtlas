'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { add, dist, projectOntoLine, sub, vec } from '@/lib/geometry/core';
import { distanceToLineEq, footOnLine, formatGeneral, formatSlopeIntercept, lineThrough, perpendicularThrough, residual, slopeOf } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VIEW, drawPlane, keepOnBoard, num, paren, pointText, twoPointsOn, useSnapAll } from './shared';

/**
 * A point P and the line AB: the foot of the perpendicular, the distance by
 * the formula |ax + by − c| / √(a² + b²) beside the length measured on the
 * drawing, and the perpendicular through P with slope −1/m.
 */

export function PerpendicularPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: vec(-5, -2), B: vec(3, 2), P: vec(-1, 3) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A, B, P }) => {
      drawPlane(b);
      const line = lineThrough(A, B);
      if (line) {
        b.line(A, B, { colour: INK.accent, width: 2 });
        const perp = perpendicularThrough(P, line);
        const [u, v] = twoPointsOn(perp);
        b.line(u, v, { colour: INK.other, width: 1.5, dash: [7, 5] });
        const F = footOnLine(P, line);
        if (dist(P, F) > 1e-9) {
          b.segment(P, F, { colour: INK.result, width: 3 });
          b.angle(F, add(F, sub(B, A)), P, { radiusPx: 14 });
          b.text(F, 'F', { colour: INK.result, align: 'left', dx: 8, dy: 16 });
        }
        b.point(F, INK.result, 4.5);
      }
      b.handle(A, `A ${pointText(A)}`);
      b.handle(B, `B ${pointText(B)}`);
      b.handle(P, `P ${pointText(P)}`);
    },
  });
  useSnapAll(snap, setPoints);

  const { A, B, P } = points;
  const line = lineThrough(A, B);

  if (!line) {
    return (
      <>
        <div style={{ background: INK.background }}>
          <canvas ref={ref} {...bind} className="h-[340px] w-full touch-none sm:h-[380px]" aria-label="A coordinate grid with points A, B and P. A and B are on top of each other. Drag them, or focus the picture and use the arrow keys; Space switches points." />
        </div>
        <DemoControls>
          <DemoCallout tone="rose">A and B are the same point, so there is no line to drop a perpendicular to. Drag them apart.</DemoCallout>
        </DemoControls>
      </>
    );
  }

  const { a, b, c } = line;
  const formula = distanceToLineEq(P, line);
  // Measured independently: the core library's projection onto the line through A and B.
  const measured = dist(P, projectOntoLine(P, A, B));
  const perp = perpendicularThrough(P, line);
  const m1 = slopeOf(line);
  const m2 = slopeOf(perp);
  const top = residual(line, P);
  const onLine = formula < 1e-9;

  let product = '—';
  if (m1 !== null && m2 !== null && Math.abs(m1) > 1e-12) product = num(m1 * m2);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`A line through A ${pointText(A)} and B ${pointText(B)}, and a point P at ${pointText(P)}, ${num(measured)} units from the line. Drag the points, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="distance by formula |ax + by − c| / √(a^2 + b^2)" value={num(formula)} tone="teal" />
          <DemoStat label="distance PF measured on the drawing" value={num(measured)} />
          <DemoStat label="slope of AB, m" value={m1 === null ? 'undefined' : num(m1)} tone="blue" />
          <DemoStat label="slope of the perpendicular, −1/m" value={m2 === null ? 'undefined' : num(m2)} />
        </div>
        <DemoCallout>
          <div className="space-y-1">
            <div>
              Line AB: <span className="font-mono">{formatGeneral(line)}</span>, so a = {num(a)}, b = {num(b)}, c = {num(c)}.
            </div>
            <div>
              Distance from P: |{paren(a)}·{paren(P.x)} + {paren(b)}·{paren(P.y)} − {paren(c)}| / √({paren(a)}² + {paren(b)}²) = {num(Math.abs(top))} /{' '}
              {num(Math.hypot(a, b))} = {num(formula)} units{onLine ? ': P is on the line, so the top of the fraction is 0' : ''}.
            </div>
            <div>
              Perpendicular through P: <span className="font-mono">{formatSlopeIntercept(perp)}</span>, or{' '}
              <span className="font-mono">{formatGeneral(perp)}</span>.
            </div>
            <div>
              {product !== '—' ? (
                <>
                  Product of the slopes: {paren(m1!)} × {paren(m2!)} = {product}.
                </>
              ) : (
                <>
                  One of the lines is {m1 === null ? 'vertical' : 'horizontal'} and the other {m1 === null ? 'horizontal' : 'vertical'}: a vertical line has no
                  slope, so “the product is −1” has nothing to multiply, though the lines are still at right angles.
                </>
              )}
            </div>
          </div>
        </DemoCallout>
        <Legend>
          <Key colour={INK.accent}>line AB</Key>
          <Key colour={INK.result}>the perpendicular from P, with its foot F</Key>
          <Key colour={INK.other} dashed>
            the whole line through P at right angles to AB
          </Key>
        </Legend>
        <DemoNote>
          The teal distance comes from the equation alone; the slate one is the length of PF measured on the drawing, found a
          different way (by projecting P onto AB). They agree to the two decimals shown wherever you put the points. Turning a
          line a quarter turn swaps its rise and run and changes one sign, which is why the slopes multiply to −1.
        </DemoNote>
      </DemoControls>
    </>
  );
}
