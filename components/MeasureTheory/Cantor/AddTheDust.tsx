'use client';

import React, { useMemo, useState } from 'react';
import { fromDigits, splitIntoCantor } from '@/lib/measure-theory/cantor';
import { frac } from '@/lib/measure-theory/fraction';
import { Board, box, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, count, disc, fmt, label, line } from '../shared/kit';
import { cantorPieces } from '../shared/shapes';

export function AddTheDust() {
  const [units, setUnits] = useState(8300);
  const [rounds, setRounds] = useState(3);
  const s = units / 10000;
  const pieces = useMemo(() => cantorPieces(rounds), [rounds]);
  const split = useMemo(() => splitIntoCantor(frac(units, 10000)), [units]);
  const [px, py] = [fromDigits(split.x, 3), fromDigits(split.y, 3)];
  const hit = (a: number, b: number, c: number, d: number) => a + c <= s + 1e-9 && b + d >= s - 1e-9;
  const met = pieces.reduce((n, [a, b]) => n + pieces.filter(([c, d]) => hit(a, b, c, d)).length, 0);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    ctx.strokeStyle = INK.axis;
    ctx.strokeRect(x(0), y(1), x(1) - x(0), y(0) - y(1));
    for (const [a, b] of pieces) for (const [c, d] of pieces) box(pen, a, c, b, d, hit(a, b, c, d) ? INK.set : 'rgba(251,113,133,0.25)');
    for (const [a, b] of pieces) {
      box(pen, a, -0.07, b, -0.04, INK.outer);
      box(pen, -0.07, a, -0.04, b, INK.other);
    }
    line(ctx, x(s + 0.1), y(-0.1), x(-0.1), y(s + 0.1), INK.inner, 2.5);
    line(ctx, x(px), y(py), x(px), y(-0.055), INK.outer, 1.5, [4, 3]);
    line(ctx, x(px), y(py), x(-0.055), y(py), INK.other, 1.5, [4, 3]);
    disc(ctx, x(px), y(py), 7, INK.background);
    disc(ctx, x(px), y(py), 5, INK.inner);
    label(ctx, 'x', x(px), y(-0.115), INK.outer, 'center', '600 14px ui-serif, Georgia, serif');
    label(ctx, 'y', x(-0.115), y(py), INK.other, 'center', '600 14px ui-serif, Georgia, serif');
    label(ctx, `x + y = ${fmt(s, 4)}`, x(0.5), y(1.07), INK.inner, 'center');
  };
  return (
    <DemoFrame>
      <Board
        view={[-0.16, 1.12, -0.16, 1.12]}
        height={450}
        even
        draw={draw}
        label="The dust squared, crossed by the line where x plus y is a chosen number"
        handles={[{ id: 'line', label: 'the sum', x: s / 2, y: s / 2, colour: INK.inner, step: 0.005, says: fmt(s, 4), onMove: (x, y) => setUnits(clamp(Math.round((x + y) * 10000), 0, 20000)) }]}
      />
      <DemoControls>
        <LabeledSlider label="The number to reach" displayValue={fmt(s, 4)} value={units} min={0} max={20000} onValueChange={setUnits} />
        <LabeledSlider label="Rounds of removal" value={rounds} min={0} max={5} onValueChange={setRounds} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(px, 5)} label="x, in the Cantor set" />
          <DemoStat value={fmt(py, 5)} label="y, in the Cantor set" />
          <DemoStat value={`${count(met)} of ${count(4 ** rounds)}`} label="squares that the line meets" />
        </div>
        <DemoCallout>
          The line meets {met === 1 ? 'one square' : `${met} squares`} of round {rounds}, and it always meets at least one, because a slanted line that crosses a square cannot slip between the four squares in its corners. Follow the squares inward and you reach a point of the dust. So x + y = {fmt(s, 4)} is solved with both numbers from a set of length 0.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
