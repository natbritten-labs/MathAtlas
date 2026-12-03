'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, dist, lerp, perp, sub, unit, vec } from '@/lib/geometry/core';
import { type LengthFigure, type Operation, RAY_ANGLE, lengthFigure } from '@/lib/geometry/constructible';
import { type Board, type View, makeBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawShape } from './draw';
import { StepperControls, useStepper } from './stepper';

/**
 * Constructing a + b, a − b, a × b, a ÷ b and √a from a unit length, step by
 * step, with the constructed length measured beside the arithmetic answer.
 */

const OPS: { value: Operation; label: string }[] = [
  { value: 'add', label: 'a + b' },
  { value: 'subtract', label: 'a − b' },
  { value: 'multiply', label: 'a × b' },
  { value: 'divide', label: 'a ÷ b' },
  { value: 'sqrt', label: '√a' },
];

const SYMBOL: Record<Operation, string> = { add: 'a + b', subtract: 'a − b', multiply: 'a × b', divide: 'a ÷ b', sqrt: '√a' };

const STAGES: Record<Operation, string[]> = {
  add: ['Open the compass to the length b and put its point on A.', 'It crosses the line beyond A at S, so OS = a + b.'],
  subtract: ['Open the compass to the length b and put its point on A.', 'It crosses the line back towards O at S, so OS = a − b.'],
  multiply: [
    'Join U, one unit along the first ray, to B, a distance b along the second.',
    'Through A, draw the line parallel to UB (the parallel construction from the toolkit).',
    'It meets the second ray at P. Triangles OUB and OAP are similar, so OP ÷ OB = OA ÷ OU = a ÷ 1, and OP = a × b.',
  ],
  divide: [
    'Join B, a distance b along the first ray, to A, a distance a along the second.',
    'Through U, one unit along the first ray, draw the line parallel to BA.',
    'It meets the second ray at Q. Triangles OUQ and OBA are similar, so OQ ÷ OA = OU ÷ OB = 1 ÷ b, and OQ = a ÷ b.',
  ],
  sqrt: [
    'Lay 1 and a end to end, from X through O to Y, and bisect XY to find its midpoint M.',
    'Draw the semicircle on XY, centred at M.',
    'Raise the perpendicular to the line at O.',
    'It meets the semicircle at D. The angle XDY is a right angle (Thales), so triangles XOD and DOY are similar and OD² = OX × OY = 1 × a: OD = √a.',
  ],
};

export function ArithmeticPanel() {
  const [op, setOp] = useState<Operation>('multiply');
  const [a, setA] = useState(1.6);
  const [b, setB] = useState(1.5);
  return (
    <>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={OPS} value={op} onValueChange={setOp} aria-label="Operation" className="justify-start" />
      </DemoControls>
      <OperationFigure key={op} op={op} a={a} b={b} setA={setA} setB={setB} />
    </>
  );
}

function OperationFigure({ op, a, b, setA, setB }: { op: Operation; a: number; b: number; setA: (v: number) => void; setB: (v: number) => void }) {
  const stepper = useStepper(STAGES[op].length);
  const { stage, t } = stepper;
  const fig = lengthFigure(op, a, b);
  const ref = useCanvas((ctx, w, h) => drawFigure(makeBoard(ctx, w, h, viewFor(fig, op, a, b)), fig, op, b, stage, t), [op, a, b, stage, t]);
  const caption =
    t > 0 && stage < STAGES[op].length
      ? `Step ${stage + 1}: ${STAGES[op][stage]}`
      : stage > 0
        ? `Step ${stage}: ${STAGES[op][stage - 1]}`
        : 'The given lengths. Press Next or Play to construct the answer.';
  const negative = op === 'subtract' && fig.measured !== null && fig.measured < 0;

  return (
    <>
      <canvas ref={ref} className="h-[340px] w-full" aria-label={`The construction of ${SYMBOL[op]} with a = ${fixed(a, 2)} and b = ${fixed(b, 2)}.`} />
      <DemoControls>
        <p className="min-h-[2.5rem] text-sm text-foreground" aria-live="polite">
          {caption}
        </p>
        <StepperControls stepper={stepper} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="a" value={a} min={0.2} max={3} step={0.05} displayValue={`${fixed(a, 2)} units`} onValueChange={setA} />
          {op !== 'sqrt' && (
            <LabeledSlider label="b" value={b} min={0.5} max={3} step={0.05} displayValue={`${fixed(b, 2)} units`} onValueChange={setB} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fig.measured === null ? '—' : `${fixed(fig.measured, 3)} units`} label="constructed length, measured" />
          <DemoStat value={`${fixed(fig.answer, 3)} units`} label={`${SYMBOL[op]}, by arithmetic`} tone="teal" />
        </div>
        {negative && (
          <DemoCallout tone="amber">b is longer than a, so S lands behind O: the length a − b is negative, measured the other way.</DemoCallout>
        )}
        <DemoCallout>
          With a unit to start from, straightedge and compass can add, subtract, multiply, divide and take square roots, and
          that is all they can do: the lengths they reach are exactly those built from 1 by + − × ÷ and √.
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>given lengths</Key>
          <Key colour={INK.construct}>construction</Key>
          <Key colour={INK.result}>constructed length</Key>
        </Legend>
        <DemoNote>
          The constructed length is measured from the figure, to three decimal places; the arithmetic answer is computed
          separately. The figure rescales to fit as the sliders move.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** A view that fits the whole figure, with room for labels. */
function viewFor(fig: LengthFigure, op: Operation, a: number, b: number): View {
  const pts: Vec[] = [...Object.values(fig.points)];
  if (op === 'add' || op === 'subtract') {
    const A = fig.points.A;
    pts.push(vec(A.x - b, -b), vec(A.x + b, b), vec(0, 1.2), vec(b, 1.2));
  }
  if (op === 'sqrt') pts.push(vec(fig.points.M.x, (a + 1) / 2));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  const span = Math.max(xMax - xMin, yMax - yMin, 2.5);
  const pad = 0.14 * span;
  xMin -= pad;
  xMax += pad;
  yMin -= pad;
  yMax += pad;
  return { xMin, xMax, yMin, yMax };
}

const GIVEN = { colour: INK.measured, width: 2.5 };
const WORK = { colour: INK.construct, width: 1.25 };
const RESULT = { colour: INK.result, width: 3.5 };

/** A length label beside segment pq, offset to one side by `side` (+1 left of p→q, −1 right). */
function lengthLabel(b: Board, p: Vec, q: Vec, text: string, colour: string, side = 1) {
  const d = unit(sub(q, p));
  if (!d) return;
  const n = perp(d);
  const m = lerp(p, q, 0.5);
  const off = (16 / b.scale) * side;
  b.text({ x: m.x + n.x * off, y: m.y + n.y * off }, text, { colour, align: 'center', dy: 4 });
}

function drawFigure(b: Board, fig: LengthFigure, op: Operation, bLen: number, stage: number, t: number) {
  b.grid(1);
  const P = fig.points;
  const progress = (i: number) => (i < stage ? 1 : i === stage ? t : 0);
  const name = (p: Vec | undefined, text: string, colour: string = INK.text, dy = 16) => {
    if (!p) return;
    b.point(p, colour, 3.5);
    b.text(p, text, { colour, align: 'center', dy });
  };

  if (op === 'add' || op === 'subtract') {
    const { O, A, S } = P;
    b.line(O, A, WORK);
    // The length b, given as a reference segment above the line.
    const r0 = vec(0, 1.2);
    const r1 = vec(bLen, 1.2);
    b.segment(r0, r1, { colour: INK.measured, width: 2 });
    lengthLabel(b, r0, r1, 'b', INK.text);
    b.segment(O, A, GIVEN);
    lengthLabel(b, O, A, 'a', INK.text);
    if (progress(0) > 0) drawShape(b, { type: 'circle', circle: { c: A, r: bLen } }, WORK, progress(0));
    if (progress(1) > 0 && S) {
      const end = lerp(O, S, Math.min(1, progress(1)));
      b.segment(O, end, RESULT);
      if (progress(1) >= 1) lengthLabel(b, O, S, op === 'add' ? 'a + b' : 'a − b', INK.result, -1);
      name(S, 'S', INK.result, -10);
    }
    name(O, 'O');
    name(A, 'A');
    return;
  }

  if (op === 'multiply' || op === 'divide') {
    const { O, U } = P;
    const e2 = vec(Math.cos(RAY_ANGLE), Math.sin(RAY_ANGLE));
    b.ray(O, vec(1, 0), WORK);
    b.ray(O, e2, WORK);
    b.segment(O, U, { colour: INK.measured, width: 2 });
    lengthLabel(b, O, U, '1', INK.text, -1);
    if (op === 'multiply') {
      const { A, B } = P;
      const Pp = P.P;
      b.segment(O, B, GIVEN);
      lengthLabel(b, O, B, 'b', INK.text, 1);
      b.text(A, 'OA = a', { colour: INK.text, align: 'center', dy: 32 });
      if (progress(0) > 0) drawShape(b, { type: 'segment', a: U, b: B }, WORK, progress(0));
      if (progress(1) > 0 && Pp) drawShape(b, { type: 'segment', a: A, b: Pp }, WORK, progress(1));
      if (progress(2) > 0 && Pp) {
        b.segment(O, lerp(O, Pp, progress(2)), RESULT);
        if (progress(2) >= 1) lengthLabel(b, B, Pp, 'OP = a × b', INK.result, 1);
        name(Pp, 'P', INK.result, -10);
      }
      name(O, 'O');
      name(U, 'U');
      name(A, 'A');
      name(B, 'B', INK.text, -10);
    } else {
      const { A, B, Q } = P;
      b.segment(O, A, GIVEN);
      lengthLabel(b, O, A, 'a', INK.text, 1);
      b.text(B, 'OB = b', { colour: INK.text, align: 'center', dy: 32 });
      if (progress(0) > 0) drawShape(b, { type: 'segment', a: B, b: A }, WORK, progress(0));
      if (progress(1) > 0 && Q) drawShape(b, { type: 'segment', a: U, b: Q }, WORK, progress(1));
      if (progress(2) > 0 && Q) {
        b.segment(O, lerp(O, Q, progress(2)), RESULT);
        if (progress(2) >= 1) lengthLabel(b, O, Q, 'a ÷ b', INK.result, -1);
        name(Q, 'Q', INK.result, -10);
      }
      name(O, 'O');
      name(U, 'U');
      name(B, 'B');
      name(A, 'A', INK.text, -10);
    }
    return;
  }

  // Square root.
  const { O, X, Y, M, D } = P;
  b.line(X, Y, WORK);
  b.segment(X, O, { colour: INK.measured, width: 2 });
  b.segment(O, Y, GIVEN);
  lengthLabel(b, X, O, '1', INK.text, -1);
  lengthLabel(b, O, Y, 'a', INK.text, -1);
  if (progress(0) > 0.4) name(M, 'M', INK.measured);
  if (progress(1) > 0) b.arc(M, dist(M, X), 0, Math.PI * progress(1), WORK);
  if (progress(2) > 0 && D) drawShape(b, { type: 'ray', a: O, b: vec(0, 1) }, WORK, progress(2));
  if (progress(3) > 0 && D) {
    b.segment(X, D, { colour: INK.construct, width: 1, dash: [4, 4] });
    b.segment(Y, D, { colour: INK.construct, width: 1, dash: [4, 4] });
    if (progress(3) >= 1) b.angle(D, X, Y, { radiusPx: 12 });
    b.segment(O, lerp(O, D, progress(3)), RESULT);
    if (progress(3) >= 1) lengthLabel(b, O, D, '√a', INK.result, 1);
    name(D, 'D', INK.result, -10);
  }
  name(X, 'X');
  name(O, 'O');
  name(Y, 'Y');
}
