'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeBoard, type Board, type View } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import { congruentCurve, isRightTriangle, pointToTriangle, triangleArea, triangleToPoint } from '@/lib/bsd/congruent';
import { addPoints, curve, negate, rpoint, type RPoint } from '@/lib/bsd/curve';
import { eq, formatQ, isZero, q, toNumber } from '@/lib/bsd/rational';
import { INK, drawRealCurve, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { DEFAULT_LIMIT, cachedSearch, digitsOf, shortNumber, sideLabel } from './data';

/**
 * A triangle of area n is a point on y² = x³ − n²x. Start from the point a triangle makes, then
 * double it or add one of the three points of order 2 with exact chords and tangents: every new
 * point with y ≠ 0 is a new triangle of the same area, with ever longer fractions.
 */

const CHOICES = [5, 6, 7, 13, 15, 21, 30] as const;
type Choice = (typeof CHOICES)[number];

// The curve is drawn scaled: X = x/n, Y = y/n^(3/2) turns y² = x³ − n²x into Y² = X³ − X for every n.
const UNIT = curve(0, 0, 0, -1, 0);
const VIEW: View = { xMin: -1.7, xMax: 3.1, yMin: -3.4, yMax: 3.4 };
const MAX_DIGITS = 1500;

type Op = 'start' | 'double' | 'addStart' | 'addT0' | 'addTplus' | 'addTminus' | 'negate';

interface Step {
  op: Op;
  point: RPoint;
  /** The two points the line went through (equal for a tangent), for the picture. */
  inputs?: [RPoint, RPoint];
}

function startPoint(n: Choice): RPoint {
  if (n === 6) return triangleToPoint(q(3), q(4), q(5), 6);
  const found = cachedSearch(n, DEFAULT_LIMIT);
  if (!found) return null;
  const T = found.triangle;
  return triangleToPoint(T.a, T.b, T.c, n);
}

function opName(op: Op, n: number): string {
  switch (op) {
    case 'start':
      return 'the point from the triangle';
    case 'double':
      return 'doubled (tangent)';
    case 'addStart':
      return 'plus the starting point';
    case 'addT0':
      return 'plus (0, 0)';
    case 'addTplus':
      return `plus (${n}, 0)`;
    case 'addTminus':
      return `plus (−${n}, 0)`;
    case 'negate':
      return 'reflected in the x-axis';
  }
}

const sizeOf = (P: RPoint) => (P === null ? 0 : Math.max(digitsOf(P.x), digitsOf(P.y)));

export function FromTriangleToCurve() {
  const [n, setN] = useState<Choice>(6);
  const start = useMemo(() => startPoint(n), [n]);
  const [history, setHistory] = useState<Step[]>(() => [{ op: 'start', point: startPoint(6) }]);
  const E = useMemo(() => congruentCurve(n), [n]);

  const choose = (m: Choice) => {
    setN(m);
    setHistory([{ op: 'start', point: startPoint(m) }]);
  };

  const current = history[history.length - 1].point;
  const tooBig = sizeOf(current) > MAX_DIGITS;

  const apply = (op: Op) => {
    let other: RPoint = null;
    if (op === 'double') other = current;
    else if (op === 'addStart') other = start;
    else if (op === 'addT0') other = rpoint(0, 0);
    else if (op === 'addTplus') other = rpoint(n, 0);
    else if (op === 'addTminus') other = rpoint(-n, 0);
    const point = op === 'negate' ? negate(E, current) : addPoints(E, current, other);
    const inputs: [RPoint, RPoint] | undefined = op === 'negate' ? undefined : [current, other];
    setHistory((h) => [...h, { op, point, inputs }]);
  };

  const step = history[history.length - 1];
  const tri = pointToTriangle(current, n);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <TrianglePanel n={n} point={current} />
        <CurvePanel n={n} history={history} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Area n"
          options={CHOICES.map((m) => ({ value: m, label: `n = ${m}` }))}
          value={n}
          onValueChange={choose}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => apply('double')} disabled={tooBig}>
            Double the point
          </ActionButton>
          <ActionButton onClick={() => apply('addStart')} disabled={tooBig}>
            Add the starting point
          </ActionButton>
          <ActionButton onClick={() => apply('addT0')} disabled={tooBig} tone="violet">
            Add (0, 0)
          </ActionButton>
          <ActionButton onClick={() => apply('addTplus')} disabled={tooBig} tone="violet">
            Add ({n}, 0)
          </ActionButton>
          <ActionButton onClick={() => apply('addTminus')} disabled={tooBig} tone="violet">
            Add (−{n}, 0)
          </ActionButton>
          <ActionButton onClick={() => apply('negate')}>Reflect</ActionButton>
          <ActionButton onClick={() => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))} disabled={history.length < 2}>
            Undo
          </ActionButton>
          <ActionButton onClick={() => setHistory([{ op: 'start', point: start }])}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={history.length - 1} label="operations so far" />
          <DemoStat value={current === null ? '—' : digitsOf(current.x)} label="digits in x (numerator and denominator)" />
          <DemoStat
            value={tri ? (eq(triangleArea(tri), q(n)) ? `${n} exactly` : 'wrong') : '—'}
            label="area ab/2 of its triangle"
            tone="blue"
          />
          <DemoStat value={tri ? (isRightTriangle(tri) ? '0 exactly' : 'not zero') : '—'} label="a² + b² − c²" />
        </div>
        <StepCallout step={step} n={n} tooBig={tooBig} />
        <ExactSides n={n} point={current} />
        <HistoryTable history={history} n={n} />
        <Legend>
          <Key colour={INK.curve}>y² = x³ − n²x</Key>
          <Key colour={INK.point}>points made so far</Key>
          <Key colour={INK.sum}>the newest point</Key>
          <Key colour={INK.torsion}>the three points of order 2</Key>
          <Key colour={INK.chord} dashed>
            the chord or tangent, and the reflection
          </Key>
        </Legend>
        <DemoNote>
          The curve is drawn scaled (x divided by n, y by n√n) so that one picture serves every n; the arithmetic is exact. Points
          that leave the picture are marked by an arrow at its edge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function StepCallout({ step, n, tooBig }: { step: Step; n: number; tooBig: boolean }) {
  const P = step.point;
  let text: string;
  if (P === null) {
    text = 'The result is O, the point at infinity: the line was vertical. O gives no triangle. Add a point of order 2 or Undo.';
  } else if (isZero(P.y)) {
    text = `This is a point of order 2, (${formatQ(P.x)}, 0). With y = 0 the formulas for the sides divide by zero: it gives no triangle. Doubling it gives O.`;
  } else if (step.op === 'start') {
    text = `The triangle gives the point (${formatQ(P.x, 16)}, ${formatQ(P.y, 16)}) on y² = x³ − ${n * n}x. Double it, or add a point of order 2, to make new triangles of area ${n}.`;
  } else {
    text = `A new rational point, ${opName(step.op, n)}, and with it a new right triangle of area ${n}.`;
  }
  if (tooBig) text += ` Its coordinates have passed ${MAX_DIGITS} digits, so adding stops here.`;
  return <DemoCallout tone={P !== null && !isZero(P.y) ? 'rose' : 'violet'}>{text}</DemoCallout>;
}

function ExactSides({ n, point }: { n: number; point: RPoint }) {
  const T = pointToTriangle(point, n);
  if (!T || point === null) return null;
  const flipped = T.signs.some((s) => s < 0);
  const rows: [string, string][] = [
    ['x =', formatQ(point.x, 60)],
    ['y =', formatQ(point.y, 60)],
    ['a = |x² − n²|/|y| =', formatQ(T.a, 60)],
    ['b = |2nx|/|y| =', formatQ(T.b, 60)],
    ['c = (x² + n²)/|y| =', formatQ(T.c, 60)],
  ];
  return (
    <div className="relative max-h-64 overflow-auto rounded-lg border p-3 font-mono text-xs">
      <div className="mb-1 font-sans text-muted-foreground">
        The newest point and its triangle, exactly
        {flipped && ' (the formulas gave some negative sides; the triangle has their sizes)'}
      </div>
      <div className="grid gap-1 break-all sm:grid-cols-[auto_1fr]">
        {rows.map(([k, v]) => (
          <React.Fragment key={k}>
            <span className="text-muted-foreground">{k}</span>
            <span className={k.startsWith('x') || k.startsWith('y') ? 'text-rose-600 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400'}>{v}</span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function HistoryTable({ history, n }: { history: Step[]; n: number }) {
  return (
    <div className="relative max-h-56 overflow-auto rounded-lg border">
      <table className="w-full min-w-[360px] text-left text-xs">
        <thead className="sticky top-0 bg-card text-muted-foreground">
          <tr>
            <th className="px-2 py-1 font-normal">#</th>
            <th className="px-2 py-1 font-normal">operation</th>
            <th className="px-2 py-1 font-normal">x</th>
            <th className="px-2 py-1 text-right font-normal">digits of x</th>
            <th className="px-2 py-1 font-normal">triangle?</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {history.map((s, i) => (
            <tr key={i} className="border-t">
              <td className="px-2 py-1">{i}</td>
              <td className="px-2 py-1 font-sans">{opName(s.op, n)}</td>
              <td className="break-all px-2 py-1">{s.point === null ? 'O' : formatQ(s.point.x, 10)}</td>
              <td className="px-2 py-1 text-right">{s.point === null ? '—' : digitsOf(s.point.x)}</td>
              <td className="px-2 py-1 font-sans">{s.point === null || isZero(s.point.y) ? 'none (y = 0 or O)' : 'yes'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The triangle of the current point, drawn to fit, with its sides. */
function TrianglePanel({ n, point }: { n: number; point: RPoint }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const T = pointToTriangle(point, n);
      if (!T) {
        label(ctx, 'no triangle', width / 2, height / 2 - 12, INK.torsion, 'center', '600 15px system-ui, sans-serif');
        label(ctx, point === null ? 'the point at infinity O' : 'a point with y = 0', width / 2, height / 2 + 12, INK.muted, 'center');
        return;
      }
      // Shape from the logarithms, so even huge fractions give finite ratios.
      const la = Math.log(Math.abs(toNumber(T.a)));
      const lb = Math.log(Math.abs(toNumber(T.b)));
      const ratio = Math.exp(Math.max(-12, Math.min(12, lb - la))); // b/a
      const pad = 44;
      const w = width - 2 * pad;
      const h = height - 2 * pad - 16;
      // Fit legs a (horizontal) and b (vertical) into the box.
      let A = w;
      let B = A * ratio;
      if (B > h) {
        B = h;
        A = B / ratio;
      }
      const x0 = pad;
      const y0 = pad + 8 + h;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + A, y0);
      ctx.lineTo(x0, y0 - B);
      ctx.closePath();
      ctx.fillStyle = INK.pointSoft;
      ctx.fill();
      ctx.strokeStyle = INK.point;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x0, y0 - 12, 12, 12);
      ctx.restore();
      label(ctx, `a = ${sideLabel(T.a)}`, x0 + A / 2, y0 + 14, INK.point, 'center');
      label(ctx, `b = ${sideLabel(T.b)}`, x0 + 6, y0 - B - 12, INK.point, 'left');
      label(ctx, `c = ${sideLabel(T.c)}`, x0 + A / 2 + 10, y0 - B / 2 - 6, INK.point, 'left');
      label(ctx, `area ${n}`, 12, 16, INK.muted, 'left');
      if (Math.abs(lb - la) > Math.log(40)) {
        label(ctx, `legs in ratio about 1 : ${shortNumber(Math.exp(Math.abs(lb - la)))}`, width - 12, 16, INK.muted, 'right');
      }
    },
    [n, point],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full"
      aria-label={`The right triangle of area ${n} that the newest point gives, drawn to fit.`}
    />
  );
}

function scaled(P: RPoint, n: number): Vec | null {
  if (P === null) return null;
  return { x: toNumber(P.x) / n, y: toNumber(P.y) / Math.pow(n, 1.5) };
}

function inside(p: Vec): boolean {
  return p.x >= VIEW.xMin && p.x <= VIEW.xMax && p.y >= VIEW.yMin && p.y <= VIEW.yMax;
}

/** The curve, the three points of order 2, every point made, and the last chord or tangent. */
function CurvePanel({ n, history }: { n: number; history: Step[] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.grid(1);
      b.axes(1);
      drawRealCurve(b, UNIT);
      const last = history[history.length - 1];
      drawLine(b, last, n);
      for (const [x, name] of [
        [0, '(0, 0)'],
        [1, `(${n}, 0)`],
        [-1, `(−${n}, 0)`],
      ] as const) {
        b.point({ x, y: 0 }, INK.torsion, 5);
        b.text({ x, y: 0 }, name, { colour: INK.torsion, dy: x === 0 ? 14 : -14, align: 'center' });
      }
      history.slice(0, -1).forEach((s) => {
        const p = scaled(s.point, n);
        if (p && inside(p) && s.point && !isZero(s.point.y)) b.point(p, INK.point, 4);
      });
      const p = scaled(last.point, n);
      if (p === null) {
        b.text({ x: VIEW.xMax, y: VIEW.yMax }, 'O, the point at infinity', { colour: INK.sum, align: 'right', dy: 10 });
      } else if (inside(p)) {
        b.point(p, last.op === 'start' ? INK.point : INK.sum, 6.5);
        b.text(p, last.op === 'start' ? 'P' : 'new point', { colour: last.op === 'start' ? INK.point : INK.sum, dx: 10, dy: -12 });
      } else {
        // Off the picture: an arrow at the edge pointing at it.
        const cx = Math.min(VIEW.xMax - 0.15, Math.max(VIEW.xMin + 0.15, p.x));
        const cy = Math.min(VIEW.yMax - 0.25, Math.max(VIEW.yMin + 0.25, p.y));
        const dx = p.x - cx;
        const dy = p.y - cy;
        const len = Math.hypot(dx, dy) || 1;
        const tail = { x: cx - (0.5 * dx) / len, y: cy - (0.5 * dy) / len };
        b.arrow(tail, { x: cx, y: cy }, INK.sum, 2.5);
        const xLabel = shortNumber(toNumber(last.point!.x));
        b.text(tail, `x ≈ ${xLabel}`, { colour: INK.sum, align: cx > 0 ? 'right' : 'left', dx: cx > 0 ? -6 : 6, dy: dy > 0 ? 14 : -14 });
      }
    },
    [n, history],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full"
      aria-label={`The curve y² = x³ − ${n * n}x drawn scaled, with the points of order 2 and the points made so far.`}
    />
  );
}

/** The chord or tangent of the last operation, through −R, and the reflection to R. */
function drawLine(b: Board, step: Step, n: number) {
  const style = { colour: INK.chord, width: 1.3, dash: [6, 5] };
  if (step.op === 'negate') {
    const p = scaled(step.point, n);
    if (p) b.line({ x: p.x, y: 0 }, { x: p.x, y: 1 }, style);
    return;
  }
  if (!step.inputs) return;
  const [P, Q] = step.inputs.map((v) => scaled(v, n));
  if (!P || !Q) return;
  const R = scaled(step.point, n);
  if (Math.hypot(P.x - Q.x, P.y - Q.y) < 1e-12) {
    // Tangent at P: slope dy/dx = (3x² − n²)/(2y), which is (3X² − 1)/(2Y) after scaling.
    if (Math.abs(P.y) < 1e-12) {
      b.line(P, { x: P.x, y: P.y + 1 }, style);
      return;
    }
    const slope = (3 * P.x * P.x - 1) / (2 * P.y);
    b.line(P, { x: P.x + 1, y: P.y + slope }, style);
  } else {
    b.line(P, Q, style);
  }
  if (R) {
    // The line meets the curve again at −R; reflecting gives R.
    const minus = { x: R.x, y: -R.y };
    if (inside(minus) && inside(R)) {
      b.segment(minus, R, { colour: INK.chord, width: 1, dash: [2, 4] });
      b.circle(minus, 4.5 / b.scale, { colour: INK.chord, width: 1.5 });
    }
  }
}
