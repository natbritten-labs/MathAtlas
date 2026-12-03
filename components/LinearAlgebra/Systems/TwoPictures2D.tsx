'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeBoard, useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { fToNumber } from '@/lib/linear-algebra/fraction';
import { detExact, solveExact, toFractions } from '@/lib/linear-algebra/elimination';
import { formatSig, systemCondition, systemVerdict } from '@/lib/linear-algebra/systems';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useReplay } from './replay';
import { EQUATION_INK } from './colours';

/**
 * Two pictures of a system of two equations in x and y.
 *  - Row picture: each equation is a line; the solution is where they cross.
 *  - Column picture: the columns a₁ and a₂ of A as arrows, b as a target, and the solution as the
 *    amounts x and y of each column that reach b, laid tip to tail.
 * Sliders and the draggable arrow tips edit the same numbers, so both pictures move together. The
 * replay animates Gauss–Jordan elimination: lines turn about the solution, which never moves.
 */

const VIEW = { xMin: -5, xMax: 5, yMin: -5, yMax: 5 };
const COEF = 3;
const RHS = 4;
const SNAP = 0.1;
const O: P = { x: 0, y: 0 };

type Handle = 'a1' | 'a2' | 'b';

const snapTo = (x: number, limit: number) => {
  const r = Math.round(Math.max(-limit, Math.min(limit, x)) / SNAP) * SNAP;
  return Math.abs(r) < 1e-9 ? 0 : Number(r.toFixed(1));
};

const INITIAL: Record<Handle, P> = { a1: { x: 1, y: 2 }, a2: { x: 1, y: -1 }, b: { x: 3, y: 0 } };

const along = (p: P, d: P, t: number): P => ({ x: p.x + d.x * t, y: p.y + d.y * t });

/** The line a·x + b·y = c as a point and a direction, or null when a = b = 0. */
function lineOf(a: number, b: number, c: number): { p: P; d: P } | null {
  const s = a * a + b * b;
  if (s < 1e-12) return null;
  return { p: { x: (a * c) / s, y: (b * c) / s }, d: { x: -b, y: a } };
}

/** The point of a line nearest `anchor`, for placing its name. */
function nearest(line: { p: P; d: P }, anchor: P): P {
  const dd = line.d.x * line.d.x + line.d.y * line.d.y;
  const t = ((anchor.x - line.p.x) * line.d.x + (anchor.y - line.p.y) * line.d.y) / dd;
  return along(line.p, line.d, t);
}

const inView = (p: P) => p.x >= VIEW.xMin && p.x <= VIEW.xMax && p.y >= VIEW.yMin && p.y <= VIEW.yMax;

/** The lines x·a₁ + y·a₂ for integer x and y: the grid of combinations of the columns. */
function columnGrid(b: Board, a1: P, a2: P) {
  const colour = 'rgba(129, 140, 248, 0.22)';
  for (let k = -12; k <= 12; k++) {
    if (Math.hypot(a2.x, a2.y) > 1e-9) b.line(along(O, a1, k), along(along(O, a1, k), a2, 1), { colour, width: 1 });
    if (Math.hypot(a1.x, a1.y) > 1e-9) b.line(along(O, a2, k), along(along(O, a2, k), a1, 1), { colour, width: 1 });
  }
}

export function TwoPictures2D() {
  const [pts, setPts] = useState<Record<Handle, P>>(INITIAL);
  const A: Matrix = [
    [pts.a1.x, pts.a2.x],
    [pts.a1.y, pts.a2.y],
  ];
  const rhs = [pts.b.x, pts.b.y];
  const aug = useMemo(
    () =>
      toFractions(
        [
          [pts.a1.x, pts.a2.x, pts.b.x],
          [pts.a1.y, pts.a2.y, pts.b.y],
        ],
        1,
      ),
    [pts],
  );
  const { verdict, solved } = useMemo(() => {
    const a = aug.map((r) => r.slice(0, 2));
    const b = aug.map((r) => r[2]);
    return { verdict: systemVerdict(a, b), solved: solveExact(a, b) };
  }, [aug]);
  const replay = useReplay(aug, 2);
  const M = replay.matrix;

  const weights: [number, number] | null =
    solved.kind === 'unique'
      ? [fToNumber(solved.solution[0]), fToNumber(solved.solution[1])]
      : solved.kind === 'infinite'
        ? [fToNumber(solved.particular[0]), fToNumber(solved.particular[1])]
        : null;
  const solutionLine =
    solved.kind === 'infinite' && solved.nullBasis.length === 1 && weights
      ? { p: { x: weights[0], y: weights[1] }, d: { x: fToNumber(solved.nullBasis[0][0]), y: fToNumber(solved.nullBasis[0][1]) } }
      : null;
  const everything = solved.kind === 'infinite' && solved.nullBasis.length === 2;

  // The column picture is drawn from the current (replayed) matrix; its handles are the original columns.
  const drawColumns = (b: Board, handles: Record<Handle, P>) => {
    const a1 = { x: M[0][0], y: M[1][0] };
    const a2 = { x: M[0][1], y: M[1][1] };
    const target = { x: M[0][2], y: M[1][2] };
    b.grid(1, INK.gridBefore);
    columnGrid(b, a1, a2);
    b.axes(undefined, INK.axis);
    const spanDir = Math.hypot(a1.x, a1.y) > 1e-9 ? a1 : Math.hypot(a2.x, a2.y) > 1e-9 ? a2 : null;
    const parallel = Math.abs(a1.x * a2.y - a1.y * a2.x) < 1e-9;
    if (parallel && spanDir) b.line(O, spanDir, { colour: INK.column, width: 2 });
    if (weights) {
      const mid = along(O, a1, weights[0]);
      const end = along(mid, a2, weights[1]);
      b.arrow(O, mid, INK.e1, 3.5);
      b.arrow(mid, end, INK.e2, 3.5);
      if (Math.abs(weights[0]) > 1e-9) b.text(along(O, a1, weights[0] / 2), `${fmt(weights[0], 2)}·a_1`, { colour: INK.e1, dx: 6, dy: 14 });
      if (Math.abs(weights[1]) > 1e-9) b.text(along(mid, a2, weights[1] / 2), `${fmt(weights[1], 2)}·a_2`, { colour: INK.e2, dx: 6, dy: -10 });
    }
    // The columns themselves, thinner, from the origin.
    b.arrow(O, a1, 'rgba(56, 189, 248, 0.75)', 1.75);
    b.arrow(O, a2, 'rgba(251, 191, 36, 0.75)', 1.75);
    b.arrow(O, target, INK.image, 2.5);
    b.text(target, 'b', { colour: INK.image, dx: 8, dy: -8 });
    if (solved.kind === 'none' && spanDir) b.text(target, 'out of reach', { colour: INK.error, dx: 8, dy: 10 });
    if (!replay.active) {
      b.handle(handles.a1, 'a_1', INK.e1);
      b.handle(handles.a2, 'a_2', INK.e2);
      b.handle(handles.b, '', INK.image);
    } else {
      b.text(a1, 'a_1', { colour: INK.e1, dx: 8, dy: -8 });
      b.text(a2, 'a_2', { colour: INK.e2, dx: 8, dy: -8 });
    }
  };

  const { ref, bind, setPoints } = useBoard<Handle>({
    view: VIEW,
    initial: INITIAL,
    draggable: () => !replay.active,
    constrain: (id, p) => {
      const limit = id === 'b' ? RHS : COEF;
      const q = { x: snapTo(p.x, limit), y: snapTo(p.y, limit) };
      setPts((old) => ({ ...old, [id]: q }));
      return q;
    },
    draw: drawColumns,
    deps: [M, replay.active, solved, weights],
  });

  const rowRef = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.grid(1, INK.gridBefore);
      b.axes(1, INK.axis);
      if (everything) {
        ctx.save();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      if (solutionLine) b.line(solutionLine.p, along(solutionLine.p, solutionLine.d, 1), { colour: 'rgba(226, 232, 240, 0.35)', width: 9 });
      M.forEach((row, i) => {
        const line = lineOf(row[0], row[1], row[2]);
        const colour = EQUATION_INK[i];
        if (!line) return;
        b.line(line.p, along(line.p, line.d, 1), { colour, width: 2.5 });
        const anchor = nearest(line, i === 0 ? { x: -3.6, y: 3.6 } : { x: 3.6, y: 3.6 });
        if (inView(anchor)) b.text(anchor, `R${'₁₂'[i]}`, { colour, dx: 8, dy: -8 });
      });
      if (solved.kind === 'unique' && weights) {
        const p = { x: weights[0], y: weights[1] };
        if (inView(p)) {
          b.circle(p, 0.18, { colour: INK.vector, width: 2 });
          b.point(p, INK.vector, 4);
          b.text(p, `(${fmt(p.x, 2)}, ${fmt(p.y, 2)})`, { colour: INK.vector, dx: 10, dy: 16 });
        } else {
          label(ctx, `they cross off the board, at (${fmt(p.x, 2)}, ${fmt(p.y, 2)})`, 8, height - 12, INK.vector);
        }
      }
      M.forEach((row, i) => {
        if (lineOf(row[0], row[1], row[2])) return;
        const msg = Math.abs(row[2]) < 1e-9 ? `R${'₁₂'[i]} reads 0 = 0: true everywhere` : `R${'₁₂'[i]} reads 0 = ${fmt(row[2], 2)}: true nowhere`;
        label(ctx, msg, 8, 16 + 18 * i, Math.abs(row[2]) < 1e-9 ? EQUATION_INK[i] : INK.error);
      });
    },
    [M, solved, weights, everything, solutionLine],
  );

  const setEntry = (i: number, j: number, v: number) => {
    const key: Handle = j === 0 ? 'a1' : j === 1 ? 'a2' : 'b';
    const next = { ...pts, [key]: i === 0 ? { ...pts[key], x: v } : { ...pts[key], y: v } };
    setPts(next);
    setPoints(next);
  };

  const det = fToNumber(detExact(aug.map((r) => r.slice(0, 2))));
  const kappa = systemCondition(A);
  const opNote =
    replay.step?.op.kind === 'scale'
      ? 'Scaling a row does not move its line at all.'
      : replay.step?.op.kind === 'swap'
        ? 'Swapping rows only renames the lines.'
        : replay.step
          ? 'Adding a multiple of one equation to another turns that line about the solution.'
          : null;

  return (
    <>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <div className="grid gap-3 md:grid-cols-2">
          <figure className="space-y-1">
            <figcaption className="text-xs font-medium text-slate-300">Row picture: one line per equation</figcaption>
            <canvas ref={rowRef} role="img" aria-label={`The two equations drawn as lines. ${verdict.geometry}`} className="h-[300px] w-full rounded-md" />
          </figure>
          <figure className="space-y-1">
            <figcaption className="text-xs font-medium text-slate-300">Column picture: x·a₁ + y·a₂ = b</figcaption>
            <canvas
              ref={ref}
              {...bind}
              role="img"
              aria-label="The columns of A and the target b as arrows. Drag the tips of a1, a2 and b."
              className="h-[300px] w-full touch-none rounded-md"
            />
          </figure>
        </div>
        <Legend>
          <Key colour={EQUATION_INK[0]}>row 1’s line</Key>
          <Key colour={EQUATION_INK[1]}>row 2’s line</Key>
          <Key colour={INK.vector}>the solution</Key>
          <Key colour={INK.e1}>a₁ (drag)</Key>
          <Key colour={INK.e2}>a₂ (drag)</Key>
          <Key colour={INK.image}>b (drag)</Key>
          <Key colour={INK.column}>all combinations, when a₁ ∥ a₂</Key>
        </Legend>
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-2 rounded-md border p-3">
              <div className="font-mono text-sm" style={{ color: EQUATION_INK[i] }}>
                {fmt(A[i][0], 1)}x {A[i][1] < 0 ? '−' : '+'} {fmt(Math.abs(A[i][1]), 1)}y = {fmt(rhs[i], 1)}
              </div>
              <LabeledSlider label="x coefficient" value={A[i][0]} min={-COEF} max={COEF} step={SNAP} displayValue={fmt(A[i][0], 1)} onValueChange={(v) => setEntry(i, 0, v)} />
              <LabeledSlider label="y coefficient" tone="amber" value={A[i][1]} min={-COEF} max={COEF} step={SNAP} displayValue={fmt(A[i][1], 1)} onValueChange={(v) => setEntry(i, 1, v)} />
              <LabeledSlider label="right side" value={rhs[i]} min={-RHS} max={RHS} step={SNAP} displayValue={fmt(rhs[i], 1)} onValueChange={(v) => setEntry(i, 2, v)} />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Replay elimination in both pictures:</span>
          <SimButtons running={replay.running} onToggle={replay.toggle} onStep={replay.stepOnce} onReset={replay.reset} />
          <span className="font-mono text-sm text-slate-200" aria-live="polite">
            {replay.active ? `${replay.description ?? ''}  (${Math.min(replay.done + (replay.running ? 1 : 0), replay.total)} of ${replay.total})` : `${replay.total} row operations`}
          </span>
        </div>
        {replay.active && (
          <p className="text-xs text-muted-foreground">
            {opNote} The solution stays put, and so do the amounts x and y in the column picture. Press Reset to drag the arrows again.
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={verdict.headline} label="verdict" alarming={verdict.kind === 'none'} />
          <DemoStat value={solved.kind === 'unique' && weights ? `(${fmt(weights[0], 3)}, ${fmt(weights[1], 3)})` : solved.kind === 'infinite' ? 'a whole line' : '—'} label="(x, y)" />
          <DemoStat value={fmt(det, 3)} label="det A (0 when a₁ ∥ a₂)" />
          <DemoStat value={Number.isFinite(kappa) ? formatSig(kappa, 3) : 'no inverse'} label="condition number of A" alarming={!Number.isFinite(kappa) || kappa > 100} />
        </div>

        <DemoCallout tone={verdict.kind === 'none' ? 'rose' : undefined}>
          <strong>Rows:</strong> {verdict.geometry}{' '}
          <strong>Columns:</strong>{' '}
          {solved.kind === 'unique'
            ? `${fmt(weights![0], 3)} of a₁ plus ${fmt(weights![1], 3)} of a₂ lands exactly on b.`
            : solved.kind === 'none'
              ? det === 0 && (A[0].some((x) => x !== 0) || A[1].some((x) => x !== 0))
                ? 'a₁ and a₂ point along one line, every combination stays on it, and b is off it: no amounts reach b.'
                : 'Every column is 0, so every combination is 0, and b is not.'
              : solved.nullBasis.length === 2
                ? 'Both columns and b are 0: any amounts work.'
                : 'b lies on the line of a₁ and a₂, so it can be reached in infinitely many ways; one is shown.'}
        </DemoCallout>

        <DemoNote>
          Equation i is a<sub>i1</sub>x + a<sub>i2</sub>y = b<sub>i</sub>; the x coefficients form the column a₁ (sky) and the y coefficients a₂ (amber). The faint
          slanted grid in the column picture marks whole-number amounts of a₁ and a₂. Values snap to steps of 0.1.
        </DemoNote>
      </DemoControls>
    </>
  );
}
