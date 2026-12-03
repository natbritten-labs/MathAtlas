'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { fmt, maxAbs, type Matrix } from '@/lib/linear-algebra/dense';
import { fFormat, fNeg, fToNumber } from '@/lib/linear-algebra/fraction';
import { detExact, fromFractions, toFractions } from '@/lib/linear-algebra/elimination';
import { collidingInputs, describeRelation, gaussJordanInverse } from '@/lib/linear-algebra/composition';
import { MatrixView } from '../shared/MatrixView';
import { BASIS, INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { EliminationSteps } from './EliminationSteps';
import { I2, apply, drawMatrixScene, ease, lerpMatrix } from './plane';

/**
 * Undo a transformation. The reader drags A's columns; the board applies A to the F and then A⁻¹
 * brings it back. The inverse is found by Gauss–Jordan on [A | I] in exact fractions, step by step
 * (EliminationSteps). When the columns are parallel there is no inverse: the plane is squashed onto
 * a line, and the board shows two different inputs landing on the same output.
 */

const VIEW = { xMin: -4.5, xMax: 4.5, yMin: -4.5, yMax: 4.5 };
const LIMIT = 4;
const SNAP = 0.1;
/** Stages per second. */
const SPEED = 0.8;
/** The input whose twin is drawn when A has no inverse. */
const PROBE = [1.2, 0.6];

type Cols = 'a1' | 'a2';

const PRESETS: { id: string; label: string; a1: P; a2: P }[] = [
  { id: 'shear', label: 'Shear', a1: { x: 1, y: 0 }, a2: { x: 1, y: 1 } },
  { id: 'rotate', label: 'Rotate 90°', a1: { x: 0, y: 1 }, a2: { x: -1, y: 0 } },
  { id: 'stretch', label: 'Stretch', a1: { x: 2, y: 1 }, a2: { x: 1, y: 3 } },
  { id: 'nearly', label: 'Nearly parallel', a1: { x: 2, y: 1 }, a2: { x: 2.1, y: 1.1 } },
  { id: 'parallel', label: 'Parallel', a1: { x: 2, y: 1 }, a2: { x: -1, y: -0.5 } },
  { id: 'zero', label: 'Zero matrix', a1: { x: 0, y: 0 }, a2: { x: 0, y: 0 } },
];

const snap = (x: number) => {
  const r = Math.round(Math.max(-LIMIT, Math.min(LIMIT, x)) / SNAP) * SNAP;
  return Math.abs(r) < 1e-9 ? 0 : Number(r.toFixed(1));
};

const fromCols = (a1: P, a2: P): Matrix => [
  [a1.x, a2.x],
  [a1.y, a2.y],
];

export function UndoIt() {
  const [t, setT] = useState(1);
  const [target, setTarget] = useState(1);
  const running = t !== target;

  const { ref, bind, points, setPoints } = useBoard<Cols>({
    view: VIEW,
    initial: { a1: PRESETS[2].a1, a2: PRESETS[2].a2 },
    constrain: (_id, p) => {
      setT(1);
      setTarget(1);
      return { x: snap(p.x), y: snap(p.y) };
    },
    draw: (b, pts) => {
      const a = fromCols(pts.a1, pts.a2);
      // The matrix shown at stage t: I → A, then A → A⁻¹A = I.
      const m = t <= 1 ? lerpMatrix(I2, a, ease(t)) : lerpMatrix(a, I2, ease(t - 1));
      drawMatrixScene(b, m, { ghost: t <= 1 ? I2 : a, arrows: false });
      const twins = collidingInputs(a, PROBE);
      if (twins && t >= 1) {
        const out = apply(a, { x: PROBE[0], y: PROBE[1] });
        // The line everything lands on (unless everything lands on the origin), and the line sent to 0.
        const colDir = Math.hypot(pts.a1.x, pts.a1.y) > 1e-9 ? pts.a1 : pts.a2;
        if (Math.hypot(colDir.x, colDir.y) > 1e-9) b.line({ x: 0, y: 0 }, colDir, { colour: INK.column, width: 2 });
        const [x1, x2] = twins.map(([x, y]) => ({ x, y }));
        const dir = { x: x2.x - x1.x, y: x2.y - x1.y };
        b.line({ x: 0, y: 0 }, dir, { colour: INK.nullSpace, width: 1.5, dash: [6, 4] });
        b.line(x1, { x: x1.x + dir.x, y: x1.y + dir.y }, { colour: 'rgba(226, 232, 240, 0.35)', width: 1, dash: [2, 4] });
        for (const x of [x1, x2]) {
          b.segment(x, out, { colour: 'rgba(226, 232, 240, 0.6)', width: 1.25, dash: [5, 4] });
          b.point(x, INK.vector, 5);
        }
        b.text(x1, 'x', { colour: INK.vector, dx: 8, dy: -8 });
        b.text(x2, 'x′', { colour: INK.vector, dx: 8, dy: -8 });
        b.point(out, INK.image, 6);
        b.text(out, 'Ax = Ax′', { colour: INK.image, dx: 10, dy: 14 });
      }
      const o = { x: 0, y: 0 };
      b.arrow(o, pts.a1, INK.e1, 2.5);
      b.arrow(o, pts.a2, INK.e2, 2.5);
      b.handle(pts.a1, 'a_1', INK.e1);
      b.handle(pts.a2, 'a_2', INK.e2);
    },
    deps: [t],
  });

  const a = useMemo(() => fromCols(points.a1, points.a2), [points]);
  const key = a.map((r) => r.join(',')).join(';');
  const result = useMemo(() => gaussJordanInverse(a), [a]);
  const singular = result.kind === 'singular';
  const inv = result.kind === 'invertible' ? fromFractions(result.inverse) : null;
  const detF = useMemo(() => detExact(toFractions(a)), [a]);

  useAnimationLoop((dt) => {
    setT((cur) => (cur < target ? Math.min(target, cur + dt * SPEED) : Math.max(target, cur - dt * SPEED)));
  }, running);

  const goTo = (stage: number) => {
    if (stage === 2 && singular) return;
    if (stage === 2 && t >= 2) setT(1);
    if (stage === 1 && t >= 1) setT(0);
    setTarget(stage);
  };

  const relation = result.kind === 'singular' ? describeRelation(result.relation) : '';
  const big = inv ? maxAbs(inv) : null;
  const detAbs = detF.n < BigInt(0) ? fNeg(detF) : detF;

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          role="img"
          aria-label="Drag the tips of A's two columns. The F shows A's effect, and then A inverse bringing it back."
          className="h-[360px] w-full touch-none rounded-md"
        />
        <Legend>
          <Key colour={INK.e1}>a₁, the first column of A (drag it)</Key>
          <Key colour={INK.e2}>a₂, the second column (drag it)</Key>
          <Key colour={INK.image}>the F now</Key>
          {singular && (
            <>
              <Key colour={INK.column}>where every point lands</Key>
              <Key colour={INK.nullSpace} dashed>
                points sent to 0
              </Key>
            </>
          )}
        </Legend>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from:</span>
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              onClick={() => {
                setPoints({ a1: p.a1, a2: p.a2 });
                setT(1);
                setTarget(1);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Show the F:</span>
          <OptionGroup<number>
            aria-label="Stage of the animation"
            options={[
              { value: 0, label: 'at the start' },
              { value: 1, label: 'after A' },
              { value: 2, label: 'after A, then A⁻¹', disabled: singular },
            ]}
            value={target}
            onValueChange={goTo}
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixView label="A =" entries={a} columnColours={BASIS} digits={1} />
          {result.kind === 'invertible' ? (
            <MatrixView label="A⁻¹ =" entries={result.inverse.map((r) => r.map(fFormat))} />
          ) : (
            <span className="text-sm text-rose-300">A⁻¹ does not exist</span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fFormat(detF)} label="det A (exact)" alarming={singular} />
          <DemoStat value={big === null ? '—' : fmt(big, 2)} label="largest entry of A⁻¹" alarming={big !== null && big >= 10} />
          <DemoStat value={result.kind === 'not-square' ? '—' : String(result.rank)} label="rank (pivots found)" />
        </div>

        {singular ? (
          <DemoCallout tone="rose">
            {result.rank === 0
              ? 'No inverse: A sends the whole plane to the single point 0, so every input gives the same output and there is nothing to undo.'
              : `No inverse: the columns are parallel (${relation}), so the plane is squashed onto a line, and many points land on the same point. Both white dots land on the lime dot; an inverse would have to send it back to two places at once.`}
          </DemoCallout>
        ) : (
          <DemoCallout>
            {big !== null && big >= 10
              ? `A shrinks every area to ${fFormat(detAbs)} of its size, so A⁻¹ has to stretch areas back ${fmt(1 / fToNumber(detAbs), 2)} times over: its entries blow up as the columns close in on each other.`
              : 'A⁻¹ undoes A: choose “after A, then A⁻¹” and the F returns exactly to where it started, because A⁻¹A = I.'}
          </DemoCallout>
        )}

        <EliminationSteps key={key} result={result} />

        <DemoNote>
          Column tips snap to steps of 0.1 and stay within ±4 (with the canvas focused, the arrow keys move them; Space switches column). Inverse entries are exact
          fractions; det A = 0 exactly when the columns are parallel.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
