'use client';

import React, { useState } from 'react';
import {
  type Vec,
  add,
  angleAt,
  circleThrough,
  collinear,
  dist,
  intersectLines,
  perp,
  scale,
  sub,
  vec,
} from '@/lib/geometry/core';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { ANGLES, deg, fmt, inset, keepApart } from './shared';

/**
 * Statements that turn out to be equivalent to the parallel postulate: given
 * Euclid's other axioms, each one implies it and follows from it. Each comes
 * with a small figure to drag.
 */

type Statement = 'sum' | 'rectangle' | 'similar' | 'pythagoras' | 'circle';

const OPTIONS: { value: Statement; label: string }[] = [
  { value: 'sum', label: 'Angle sum 180°' },
  { value: 'rectangle', label: 'A rectangle exists' },
  { value: 'similar', label: 'Similar triangles' },
  { value: 'pythagoras', label: 'Pythagoras' },
  { value: 'circle', label: 'A circle through three points' },
];

const CANVAS = 'h-[300px] w-full touch-none';
const VIEW: View = { xMin: -4.2, xMax: 4.2, yMin: -2.4, yMax: 2.6 };
const BOX = inset(VIEW);

export function EquivalentsPanel() {
  const [which, setWhich] = useState<Statement>('sum');
  return (
    <>
      <DemoControls className="border-b">
        <OptionGroup options={OPTIONS} value={which} onValueChange={setWhich} aria-label="Which statement equivalent to the parallel postulate" />
      </DemoControls>
      {which === 'sum' && <SumFigure />}
      {which === 'rectangle' && <RectangleFigure />}
      {which === 'similar' && <SimilarFigure />}
      {which === 'pythagoras' && <PythagorasFigure />}
      {which === 'circle' && <CircleFigure />}
    </>
  );
}

/** What goes wrong on a sphere or in the hyperbolic plane, then the colour key and the meaning of “equivalent”. */
function Fails({ children }: { children: React.ReactNode }) {
  return (
    <>
      <p className="text-sm text-muted-foreground">
        <strong className="text-foreground">Without the postulate:</strong> {children}
      </p>
      <Legend>
        <Key colour={INK.handle}>points to drag</Key>
        <Key colour={INK.result}>what the statement promises</Key>
      </Legend>
      <DemoNote>
        “Equivalent” means: assuming Euclid’s other axioms, each statement implies the fifth postulate and follows from it. The
        numbers are measured from the drawing.
      </DemoNote>
    </>
  );
}

const freeConstrain = <K extends string>(gap: number) => (id: K, p: Vec, all: Record<K, Vec>) =>
  keepApart(
    p,
    (Object.keys(all) as K[]).filter((k) => k !== id).map((k) => all[k]),
    gap,
    BOX,
  );

/* ---------------------------------------------------------------- 1 */

function SumFigure() {
  const { ref, points, bind } = useBoard<'A' | 'B' | 'C'>({
    view: VIEW,
    initial: { A: vec(-2.6, -1.4), B: vec(2.8, -1.1), C: vec(0.4, 1.7) },
    constrain: freeConstrain(0.4),
    draw: (b, { A, B, C }) => {
      b.grid(1);
      b.polygon([A, B, C], { colour: INK.measured, width: 2, fill: 'rgba(148, 163, 184, 0.08)' });
      b.angle(A, B, C, { colour: ANGLES[0], fill: true, text: deg(angleAt(B, A, C)) });
      b.angle(B, C, A, { colour: ANGLES[1], fill: true, text: deg(angleAt(C, B, A)) });
      b.angle(C, A, B, { colour: ANGLES[2], fill: true, text: deg(angleAt(A, C, B)) });
      for (const [p, n] of [[A, 'A'], [B, 'B'], [C, 'C']] as const) b.handle(p, n);
    },
  });
  const { A, B, C } = points;
  const sum = angleAt(B, A, C) + angleAt(C, B, A) + angleAt(A, C, B);
  return (
    <>
      <canvas ref={ref} {...bind} className={CANVAS} aria-label="A triangle with its three angles marked. Drag the corners, or focus the picture and use the arrow keys." />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="angle sum, measured" value={deg(sum, 2)} tone="emerald" />
        </div>
        <p className="text-sm">
          The previous panel proved it from the postulate. The converse holds too: if triangles’ angles add to 180°, the postulate
          follows. Even one such triangle is enough: if one triangle has angle sum 180°, every triangle does.
        </p>
        <Fails>on a sphere every triangle’s angles add to more than 180°, in the hyperbolic plane to less, and the difference grows with the triangle’s area.</Fails>
      </DemoControls>
    </>
  );
}

/* ---------------------------------------------------------------- 2 */

function RectangleFigure() {
  const O = vec(-2.4, -1.6);
  const { ref, points, bind } = useBoard<'B' | 'D'>({
    view: VIEW,
    initial: { B: vec(2, -1.6), D: vec(-2.4, 1.4) },
    constrain: (id, p) => (id === 'B' ? vec(Math.max(O.x + 0.8, Math.min(BOX.xMax, p.x)), O.y) : vec(O.x, Math.max(O.y + 0.8, Math.min(BOX.yMax, p.y)))),
    draw: (b, { B, D }) => {
      b.grid(1);
      // the fourth corner: where the lines square to AB at B and square to AD at D meet
      const C = intersectLines(B, add(B, perp(sub(B, O))), D, add(D, perp(sub(D, O))));
      b.line(B, add(B, perp(sub(B, O))), { colour: INK.construct, dash: [5, 5] });
      b.line(D, add(D, perp(sub(D, O))), { colour: INK.construct, dash: [5, 5] });
      if (C) {
        b.polygon([O, B, C, D], { colour: INK.measured, width: 2, fill: INK.resultSoft });
        b.angle(C, B, D, { colour: INK.result, text: deg(angleAt(B, C, D)) });
        b.ticks(O, B, 1);
        b.ticks(D, C, 1);
        b.ticks(O, D, 2);
        b.ticks(B, C, 2);
        b.point(C, INK.result, 5);
        b.text(C, 'C', { colour: INK.result, dx: 8, dy: -10 });
      }
      b.angle(O, B, D, { colour: ANGLES[0] });
      b.angle(B, D, O, { colour: ANGLES[0] });
      b.angle(D, O, B, { colour: ANGLES[0] });
      b.text(O, 'A', { dx: -16, dy: 14 });
      b.handle(B, 'B');
      b.handle(D, 'D');
    },
  });
  const { B, D } = points;
  const C = intersectLines(B, add(B, perp(sub(B, O))), D, add(D, perp(sub(D, O))));
  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className={CANVAS}
        aria-label="A quadrilateral with right angles at A, B and D; the fourth corner C is where the two perpendiculars meet. Drag B along the base or D up the side, or focus the picture and use the arrow keys."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="angle at C, measured" value={C ? deg(angleAt(B, C, D), 2) : '—'} tone="emerald" />
          <DemoStat label="AB and DC" value={C ? `${fmt(dist(O, B))} and ${fmt(dist(D, C))}` : '—'} />
          <DemoStat label="AD and BC" value={C ? `${fmt(dist(O, D))} and ${fmt(dist(B, C))}` : '—'} />
        </div>
        <p className="text-sm">
          Put right angles at three corners, A, B and D, and the fourth comes out a right angle too, with opposite sides equal: a
          rectangle. Johann Heinrich Lambert studied exactly this figure. If even one rectangle exists, the postulate follows.
        </p>
        <Fails>the fourth angle of Lambert’s quadrilateral is obtuse on a sphere and acute in the hyperbolic plane, and there are no rectangles at all.</Fails>
      </DemoControls>
    </>
  );
}

/* ---------------------------------------------------------------- 3 */

function SimilarFigure() {
  const [k, setK] = useState(1.6);
  const { ref, points, bind } = useBoard<'A' | 'B' | 'C'>({
    view: VIEW,
    initial: { A: vec(-3.6, -1.6), B: vec(-1.6, -1.6), C: vec(-2.9, -0.2) },
    constrain: (id, p, all) => {
      const others = (Object.keys(all) as ('A' | 'B' | 'C')[]).filter((x) => x !== id).map((x) => all[x]);
      return keepApart(p, others, 0.35, { xMin: BOX.xMin, xMax: -0.6, yMin: BOX.yMin, yMax: 0.6 });
    },
    deps: [k],
    draw: (b, { A, B, C }) => {
      b.grid(1);
      b.line(vec(-0.3, VIEW.yMin), vec(-0.3, VIEW.yMax), { colour: INK.grid, width: 1 });
      // the copy, enlarged by k from A and slid to the right
      const shift = sub(vec(0.2, -1.6), A);
      const map = (p: Vec) => add(add(A, scale(sub(p, A), k)), shift);
      const [A2, B2, C2] = [A, B, C].map(map);
      b.polygon([A, B, C], { colour: INK.measured, width: 2, fill: 'rgba(148, 163, 184, 0.1)' });
      b.polygon([A2, B2, C2], { colour: INK.other, width: 2, fill: INK.otherSoft });
      for (const [P, Q, R, i] of [
        [A, B, C, 0],
        [B, C, A, 1],
        [C, A, B, 2],
        [A2, B2, C2, 0],
        [B2, C2, A2, 1],
        [C2, A2, B2, 2],
      ] as const)
        b.angle(P, Q, R, { colour: ANGLES[i], radiusPx: 16, fill: true });
      b.handle(A, 'A');
      b.handle(B, 'B');
      b.handle(C, 'C');
    },
  });
  const { A, B, C } = points;
  const sides = [dist(B, C), dist(C, A), dist(A, B)];
  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className={CANVAS}
        aria-label="A triangle and an enlarged copy with the same angles. Drag the small triangle’s corners, or focus the picture and use the arrow keys; the slider sets the enlargement."
      />
      <DemoControls>
        <LabeledSlider label="Enlargement k" value={k} min={0.5} max={2.2} step={0.05} onValueChange={setK} displayValue={`× ${fmt(k)}`} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="angles (both triangles)" value={`${deg(angleAt(B, A, C), 0)}, ${deg(angleAt(C, B, A), 0)}, ${deg(angleAt(A, C, B), 0)}`} />
          <DemoStat label="sides of the original" value={sides.map((s) => fmt(s)).join(', ')} />
          <DemoStat label="sides of the copy" value={sides.map((s) => fmt(s * k)).join(', ')} tone="emerald" />
        </div>
        <p className="text-sm">
          A triangle of any size can have exactly these angles. John Wallis (1663) proposed this as a more natural assumption than
          Euclid’s and derived the postulate from it.
        </p>
        <Fails>triangles with the same angles are congruent, so size is fixed by shape: a bigger triangle on a sphere has a bigger angle sum, and there is no enlarged copy.</Fails>
      </DemoControls>
    </>
  );
}

/* ---------------------------------------------------------------- 4 */

function PythagorasFigure() {
  const O = vec(-0.6, -1);
  const { ref, points, bind } = useBoard<'A' | 'B'>({
    view: { xMin: -4.6, xMax: 4.6, yMin: -3.2, yMax: 3.2 },
    initial: { A: vec(1, -1), B: vec(-0.6, 0.3) },
    constrain: (id, p) => (id === 'A' ? vec(Math.max(O.x + 0.5, Math.min(O.x + 1.9, p.x)), O.y) : vec(O.x, Math.max(O.y + 0.5, Math.min(O.y + 1.9, p.y)))),
    draw: (b, { A, B }) => {
      b.grid(1);
      const a = sub(A, O);
      const c = sub(B, A);
      // squares on the legs (outside the triangle) and on the hypotenuse
      b.polygon([O, A, add(A, vec(0, -a.x)), add(O, vec(0, -a.x))], { colour: SIDES[0], fill: 'rgba(56, 189, 248, 0.18)' });
      const bl = B.y - O.y;
      b.polygon([O, B, add(B, vec(-bl, 0)), add(O, vec(-bl, 0))], { colour: SIDES[1], fill: 'rgba(251, 113, 133, 0.18)' });
      const n = vec(c.y, -c.x);
      b.polygon([A, B, add(B, n), add(A, n)], { colour: SIDES[2], fill: 'rgba(251, 191, 36, 0.18)' });
      b.polygon([O, A, B], { colour: INK.measured, width: 2 });
      b.angle(O, A, B, { colour: INK.angle });
      b.handle(A, 'A');
      b.handle(B, 'B');
    },
  });
  const a = dist(O, points.A);
  const b = dist(O, points.B);
  const c = dist(points.A, points.B);
  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className={CANVAS}
        aria-label="A right triangle with a square on each side. Drag A or B to change the legs, or focus the picture and use the arrow keys."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="a² + b², measured" value={fmt(a * a + b * b, 3)} tone="cyan" />
          <DemoStat label="c², measured" value={fmt(c * c, 3)} tone="amber" />
        </div>
        <p className="text-sm">
          Every proof of Pythagoras’ theorem uses the postulate somewhere: through similar triangles, rectangles or parallels. And
          the theorem holding for right triangles gives the postulate back.
        </p>
        <Fails>
          on a sphere of radius 1 the rule becomes cos c = cos a · cos b, so the hypotenuse is shorter than Pythagoras predicts; in
          the hyperbolic plane cosh c = cosh a · cosh b and it is longer. For small triangles both are close to a² + b² = c².
        </Fails>
      </DemoControls>
    </>
  );
}

/* ---------------------------------------------------------------- 5 */

function CircleFigure() {
  const { ref, points, bind } = useBoard<'A' | 'B' | 'C'>({
    view: VIEW,
    initial: { A: vec(-2, -1), B: vec(1.8, -0.9), C: vec(-0.2, 1.3) },
    constrain: freeConstrain(0.3),
    draw: (b, { A, B, C }) => {
      b.grid(1);
      const circle = circleThrough(A, B, C);
      // perpendicular bisectors of AB and BC: their meeting point is the centre
      for (const [P, Q] of [
        [A, B],
        [B, C],
      ] as const) {
        const m = scale(add(P, Q), 0.5);
        b.line(m, add(m, perp(sub(Q, P))), { colour: INK.construct, dash: [5, 5] });
      }
      if (circle) {
        b.circle(circle.c, circle.r, { colour: INK.result, width: 2 });
        b.point(circle.c, INK.result, 4.5);
      }
      b.polygon([A, B, C], { colour: INK.measured, width: 1.25, dash: [3, 4] });
      b.handle(A, 'A');
      b.handle(B, 'B');
      b.handle(C, 'C');
    },
  });
  const { A, B, C } = points;
  const circle = circleThrough(A, B, C);
  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className={CANVAS}
        aria-label="Three points with the circle through them and two perpendicular bisectors meeting at its centre. Drag the points, or focus the picture and use the arrow keys."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="radius, measured" value={circle ? fmt(circle.r) : '—'} tone="emerald" />
          <DemoStat label="the three points" value={collinear(A, B, C) ? 'in a line' : 'not in a line'} />
        </div>
        {collinear(A, B, C) && <DemoCallout tone="amber">The points are in a line: the bisectors are parallel and there is no circle.</DemoCallout>}
        <p className="text-sm">
          The centre is where the perpendicular bisectors meet, and in the plane they always meet unless the points are in a line.
          This form is attributed to Farkas Bolyai, father of János.
        </p>
        <Fails>in the hyperbolic plane two perpendicular bisectors can fail to meet even when the points are not in a line, and then no circle passes through all three.</Fails>
      </DemoControls>
    </>
  );
}
