'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { intersectLines, vec } from '@/lib/geometry/core';
import { type LineEq, formatFraction, formatGeneral, lineThrough, solveLines } from '@/lib/geometry/coordinates';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VIEW, drawPlane, keepOnBoard, num, paren, pointText, useSnapAll } from './shared';

/**
 * Two lines, each through two draggable points: their equations, and the
 * point where they meet found by solving the two equations together, with
 * the elimination written out in the reader's numbers.
 */

const isWholeLine = (l: LineEq) => [l.a, l.b, l.c].every((v) => Number.isInteger(v));

/** x = top / bottom, as a fraction when both are whole and it does not divide exactly, then as a decimal. */
function quotient(top: number, bottom: number, whole: boolean): string {
  const value = top / bottom;
  if (whole && Number.isInteger(top) && Number.isInteger(bottom)) {
    const f = formatFraction(top, bottom);
    return f.includes('/') ? `${f} ≈ ${num(value)}` : f;
  }
  return num(value);
}

export function TwoLinesPanel({ snap }: { snap: boolean }) {
  const { ref, points, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: vec(-5, -3), B: vec(3, 1), C: vec(-4, 3), D: vec(2, -3) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    deps: [snap],
    draw: (b, { A, B, C, D }) => {
      drawPlane(b);
      const l1 = lineThrough(A, B);
      const l2 = lineThrough(C, D);
      if (l1) b.line(A, B, { colour: INK.accent, width: 2 });
      if (l2) b.line(C, D, { colour: INK.other, width: 2 });
      if (l1 && l2) {
        const s = solveLines(l1, l2);
        const v = b.visible;
        if (s.kind === 'point' && s.point.x > v.xMin && s.point.x < v.xMax && s.point.y > v.yMin && s.point.y < v.yMax) {
          b.point(s.point, INK.result, 6);
          b.text(s.point, `X ${pointText(s.point)}`, { colour: INK.result, align: 'left', dx: 10, dy: 18 });
        }
      }
      b.handle(A, 'A');
      b.handle(B, 'B');
      b.handle(C, 'C');
      b.handle(D, 'D');
    },
  });
  useSnapAll(snap, setPoints);

  const { A, B, C, D } = points;
  const l1 = lineThrough(A, B);
  const l2 = lineThrough(C, D);
  const solution = l1 && l2 ? solveLines(l1, l2) : null;
  // Where the drawn lines cross, found by a different route (parameters along each line), as a check.
  const crossing = intersectLines(A, B, C, D);
  const whole = !!l1 && !!l2 && isWholeLine(l1) && isWholeLine(l2);

  let body: React.ReactNode;
  if (!l1 || !l2) {
    body = (
      <DemoCallout tone="rose">
        {!l1 ? 'A and B' : 'C and D'} are the same point, so they do not fix a line. Drag them apart.
      </DemoCallout>
    );
  } else {
    const { a: a1, b: b1, c: c1 } = l1;
    const { a: a2, b: b2, c: c2 } = l2;
    const det = a1 * b2 - a2 * b1;
    body = (
      <DemoCallout tone={solution?.kind === 'point' ? undefined : 'amber'}>
        <div className="space-y-1">
          <div>
            Line 1 (through A and B): <span className="font-mono">{formatGeneral(l1)}</span>
          </div>
          <div>
            Line 2 (through C and D): <span className="font-mono">{formatGeneral(l2)}</span>
          </div>
          <div>
            Multiply line 1 by b<sub>2</sub> = {num(b2)} and line 2 by b<sub>1</sub> = {num(b1)}, and subtract: the y terms cancel.
          </div>
          <div className="font-mono text-xs">
            ({paren(a1)}·{paren(b2)} − {paren(a2)}·{paren(b1)})x = {paren(c1)}·{paren(b2)} − {paren(c2)}·{paren(b1)}, so {num(det)}x ={' '}
            {num(c1 * b2 - c2 * b1)}
          </div>
          {solution?.kind === 'point' && (
            <>
              <div className="font-mono text-xs">x = {quotient(solution.nx, solution.det, whole)}</div>
              <div>In the same way, eliminating x:</div>
              <div className="font-mono text-xs">
                {num(det)}y = {paren(a1)}·{paren(c2)} − {paren(a2)}·{paren(c1)} = {num(solution.ny)}, so y = {quotient(solution.ny, solution.det, whole)}
              </div>
            </>
          )}
          {solution?.kind === 'parallel' && (
            <div>
              Parallel: no solution. The x and the y terms cancel together, leaving 0 = {num(c1 * b2 - c2 * b1 || a1 * c2 - a2 * c1)}, which is false. The
              lines have the same slope and never meet.
            </div>
          )}
          {solution?.kind === 'same' && (
            <div>The same line: everything cancels, leaving 0 = 0. Every point of one line is on the other, so there are infinitely many solutions.</div>
          )}
        </div>
      </DemoCallout>
    );
  }

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`Two lines, one through A ${pointText(A)} and B ${pointText(B)}, the other through C ${pointText(C)} and D ${pointText(D)}. Drag the points, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat
            label="X found by solving the equations"
            value={solution?.kind === 'point' ? pointText(solution.point) : solution?.kind === 'parallel' ? 'no solution' : solution?.kind === 'same' ? 'every point' : '—'}
            tone="emerald"
          />
          <DemoStat label="where the drawn lines cross" value={crossing ? pointText(crossing) : '—'} />
          <DemoStat
            label="a_{1}b_{2} − a_{2}b_{1}"
            value={l1 && l2 ? num(l1.a * l2.b - l2.a * l1.b) : '—'}
            tone="amber"
          />
        </div>
        {body}
        <Legend>
          <Key colour={INK.accent}>line 1, through A and B</Key>
          <Key colour={INK.other}>line 2, through C and D</Key>
          <Key colour={INK.result}>the solution X</Key>
        </Legend>
        <DemoNote>
          Two equations in two unknowns usually have exactly one solution, and it is the point where the lines cross. The number
          a<sub>1</sub>b<sub>2</sub> − a<sub>2</sub>b<sub>1</sub> decides: when it is 0 the lines have the same slope, and they are either
          parallel or the same line. Try making them parallel with snapping on; when they are nearly parallel, X runs off the board. The “drawn lines cross” readout is found by a different
          method, as a check.
        </DemoNote>
      </DemoControls>
    </>
  );
}
