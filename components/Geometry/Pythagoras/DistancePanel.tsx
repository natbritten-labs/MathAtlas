'use client';

import React, { useState } from 'react';
import { DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, dist, vec } from '@/lib/geometry/core';
import { boxDiagonal } from '@/lib/geometry/pythagoras';
import { makeBoard, useBoard } from '../shared/board';
import { INK, SIDES, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * The distance between two points is the hypotenuse of the right triangle
 * whose legs are the differences of their coordinates; in a box, do it twice.
 */

const VIEW = { xMin: -0.7, xMax: 10.7, yMin: -0.7, yMax: 7.7 };
const BOX_MAX = 5;
const COS30 = Math.sqrt(3) / 2;

/** An isometric drawing of the point (x, y, z), seen from above the front corner: x runs up-right, y up-left, z up. */
const iso = (x: number, y: number, z: number): Vec => vec((x - y) * COS30, (x + y) * 0.5 + z);

export function DistancePanel() {
  const [snap, setSnap] = useState(true);
  const [box, setBox] = useState({ a: 4, b: 3, c: 2 });

  const fit = (p: Vec) => {
    const q = vec(clamp(p.x, 0, 10), clamp(p.y, 0, 7));
    return snap ? vec(Math.round(q.x), Math.round(q.y)) : q;
  };

  const { ref, points, bind } = useBoard({
    view: VIEW,
    initial: { P: vec(1, 1), Q: vec(5, 4) },
    constrain: (_id, p) => fit(p),
    deps: [snap],
    draw: (b, { P, Q }) => {
      b.grid(1);
      b.axes(1);
      for (let x = 2; x <= 10; x += 2) b.text(vec(x, 0), String(x), { colour: INK.muted, align: 'center', dy: 14 });
      for (let y = 2; y <= 7; y += 2) b.text(vec(0, y), String(y), { colour: INK.muted, align: 'right', dx: -5, dy: 4 });
      const R = vec(Q.x, P.y);
      const dx = Q.x - P.x;
      const dy = Q.y - P.y;
      b.polygon([P, R, Q], { fill: 'rgba(52, 211, 153, 0.1)', colour: 'none' });
      b.segment(P, R, { colour: SIDES[0], width: 2.5, dash: [6, 4] });
      b.segment(R, Q, { colour: SIDES[1], width: 2.5, dash: [6, 4] });
      b.segment(P, Q, { colour: SIDES[2], width: 3 });
      if (Math.abs(dx) > 1e-9 && Math.abs(dy) > 1e-9) b.angle(R, P, Q, { colour: INK.angle, radiusPx: 12 });
      if (Math.abs(dx) > 1e-9) b.text(vec((P.x + R.x) / 2, R.y), `Δx = ${fixed(dx, snap ? 0 : 2)}`, { colour: SIDES[0], align: 'center', dy: dy >= 0 ? 18 : -10 });
      if (Math.abs(dy) > 1e-9) b.text(vec(R.x, (R.y + Q.y) / 2), `Δy = ${fixed(dy, snap ? 0 : 2)}`, { colour: SIDES[1], align: dx >= 0 ? 'left' : 'right', dx: dx >= 0 ? 8 : -8, dy: 4 });
      if (dist(P, Q) > 1e-9) {
        b.text(vec((P.x + Q.x) / 2, (P.y + Q.y) / 2), `d = ${fixed(dist(P, Q), 2)}`, { colour: SIDES[2], align: dx >= 0 ? 'right' : 'left', dx: dx >= 0 ? -8 : 8, dy: -8 });
      }
      b.handle(P, `P (${fixed(P.x, snap ? 0 : 1)}, ${fixed(P.y, snap ? 0 : 1)})`);
      b.handle(Q, `Q (${fixed(Q.x, snap ? 0 : 1)}, ${fixed(Q.y, snap ? 0 : 1)})`);
    },
  });

  const { P, Q } = points;
  const dx = Q.x - P.x;
  const dy = Q.y - P.y;
  const formula = Math.sqrt(dx * dx + dy * dy);
  const digits = snap ? 0 : 2;

  const { a, b, c } = box;
  const floor = Math.sqrt(a * a + b * b);
  const space = boxDiagonal(a, b, c);
  const boxRef = useCanvas(
    (ctx, width, height) => {
      const board = makeBoard(ctx, width, height, { xMin: -BOX_MAX * COS30 - 0.6, xMax: BOX_MAX * COS30 + 0.6, yMin: -0.7, yMax: 2 * BOX_MAX + 0.4 });
      const O = iso(0, 0, 0);
      const X = iso(a, 0, 0);
      const Y = iso(0, b, 0);
      const F = iso(a, b, 0); // the far bottom corner, hidden behind the box
      const top = (p: [number, number]) => iso(p[0], p[1], c);
      const [O2, X2, Y2, F2] = [top([0, 0]), top([a, 0]), top([0, b]), top([a, b])];
      // Hidden edges first, faint and dashed.
      for (const [p, q] of [[X, F], [Y, F]] as [Vec, Vec][]) board.segment(p, q, { colour: INK.construct, width: 1, dash: [4, 4] });
      board.polygon([O, X, X2, O2], { fill: 'rgba(56, 189, 248, 0.07)', colour: 'none' });
      board.polygon([O, Y, Y2, O2], { fill: 'rgba(251, 113, 133, 0.07)', colour: 'none' });
      board.polygon([O2, X2, F2, Y2], { fill: 'rgba(251, 191, 36, 0.06)', colour: 'none' });
      for (const [p, q] of [[O, Y], [O, O2], [X, X2], [Y, Y2], [O2, X2], [O2, Y2], [X2, F2], [Y2, F2]] as [Vec, Vec][]) {
        board.segment(p, q, { colour: INK.measured, width: 1.25 });
      }
      // Pythagoras on the floor: a and b give the floor diagonal…
      board.segment(O, X, { colour: SIDES[0], width: 3 });
      board.segment(X, F, { colour: SIDES[1], width: 2.5, dash: [6, 4] });
      board.segment(O, F, { colour: INK.other, width: 2.5, dash: [6, 4] });
      // …and then the floor diagonal and the height c give the long diagonal.
      board.segment(F, F2, { colour: SIDES[2], width: 2.5, dash: [6, 4] });
      board.segment(O, F2, { colour: INK.result, width: 3.5 });
      board.text(iso(a / 2, 0, 0), `a = ${fixed(a, 1)}`, { colour: SIDES[0], align: 'left', dx: 8, dy: 14 });
      board.text(iso(a, b / 2, 0), `b = ${fixed(b, 1)}`, { colour: SIDES[1], align: 'left', dx: 8, dy: 4 });
      board.text(iso(a, b, c / 2), `c = ${fixed(c, 1)}`, { colour: SIDES[2], align: 'left', dx: 8, dy: 4 });
      board.text(iso(a / 2, b / 2, 0), `d_1 = ${fixed(floor, 2)}`, { colour: INK.other, align: 'right', dx: -8, dy: 14 });
      board.text(iso(a / 2, b / 2, c / 2), `d = ${fixed(space, 2)}`, { colour: INK.result, align: 'right', dx: -10, dy: -6 });
      board.point(O, INK.text, 3);
    },
    [a, b, c],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[320px] w-full touch-none sm:h-[360px]"
          aria-label={`Two points on a grid, P at (${fixed(P.x, 1)}, ${fixed(P.y, 1)}) and Q at (${fixed(Q.x, 1)}, ${fixed(Q.y, 1)}), ${fixed(dist(P, Q), 2)} units apart. Drag them, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <ToggleButton pressed={snap} onPressedChange={setSnap}>
          Snap to whole numbers
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="Δx" value={fixed(dx, digits)} tone="cyan" />
          <DemoStat label="Δy" value={fixed(dy, digits)} tone="rose" />
          <DemoStat label="√(Δx^2 + Δy^2)" value={fixed(formula, 2)} tone="teal" />
          <DemoStat label="distance measured along PQ" value={fixed(dist(P, Q), 2)} tone="amber" />
        </div>
      </DemoControls>
      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[300px] w-full sm:h-[340px]"
          role="img"
          aria-label={`A box ${fixed(a, 1)} by ${fixed(b, 1)} by ${fixed(c, 1)} units. The floor diagonal is ${fixed(floor, 2)} and the long diagonal from corner to opposite corner is ${fixed(space, 2)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          {(['a', 'b', 'c'] as const).map((k, i) => (
            <LabeledSlider
              key={k}
              label={`Side ${k}`}
              value={box[k]}
              displayValue={`${fixed(box[k], 1)} units`}
              min={0.5}
              max={BOX_MAX}
              step={0.5}
              tone={(['cyan', 'rose', 'amber'] as const)[i]}
              onValueChange={(v) => setBox((old) => ({ ...old, [k]: v }))}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="floor diagonal d_1 = √(a^2 + b^2)" value={fixed(floor, 2)} />
          <DemoStat label="√(d_1^2 + c^2)" value={fixed(Math.sqrt(floor * floor + c * c), 2)} />
          <DemoStat label="√(a^2 + b^2 + c^2)" value={fixed(space, 2)} tone="emerald" />
        </div>
        <Legend>
          <Key colour={SIDES[0]}>Δx, or side a</Key>
          <Key colour={SIDES[1]}>Δy, or side b</Key>
          <Key colour={SIDES[2]}>the distance; in the box, the height c</Key>
          <Key colour={INK.other} dashed>
            floor diagonal
          </Key>
          <Key colour={INK.result}>long diagonal</Key>
        </Legend>
        <DemoNote>
          Lengths are in grid units. The legs of the triangle are the differences of the coordinates, so the distance is
          √(Δx² + Δy²) wherever the points are, even when Δx or Δy is negative, because squaring removes the sign. The box is
          drawn in isometric view; dashed lines run inside it or behind it.
        </DemoNote>
      </DemoControls>
    </>
  );
}
