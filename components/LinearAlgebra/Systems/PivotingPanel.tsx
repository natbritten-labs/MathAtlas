'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeBoard } from '@/components/Geometry/shared/board';
import { fFormat, fToNumber } from '@/lib/linear-algebra/fraction';
import { floatEliminate, formatSig, relativeError, sub, tinyPivotSystem, type FloatElimination, type FloatOp } from '@/lib/linear-algebra/systems';
import { MatrixView } from '../shared/MatrixView';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Part A of "When rounding bites": [[ε, 1], [1, 1]] x = [1, 2], eliminated with every operation rounded
 * to k significant digits, once without pivoting and once with partial pivoting. Each operation is
 * listed with its value before and after rounding; the answers are compared with the exact one, and
 * drawn on the two lines.
 */

const VIEW = { xMin: -0.6, xMax: 2.6, yMin: -0.4, yMax: 2.2 };

function opText(op: FloatOp, digits: number): { left: string; exact: string; rounded: string } {
  const f = (x: number) => formatSig(x, digits);
  // Up to 16 significant digits: enough to show what rounding removes, without binary dust.
  const full = (x: number) => formatSig(x, Math.max(15, digits));
  if (op.kind === 'multiplier') {
    return { left: `ℓ = ${f(op.numerator)} ÷ ${f(op.denominator)}`, exact: full(op.exact), rounded: f(op.rounded) };
  }
  if (op.kind === 'update') {
    const name = op.col === 2 ? `b${sub(op.row)}` : `a${sub(op.row)}${sub(op.col)}`;
    return { left: `${name} = ${f(op.old)} − ${f(op.multiplier)} × ${f(op.pivotEntry)}`, exact: full(op.exact), rounded: f(op.rounded) };
  }
  const known = op.known === 0 ? f(op.rhs) : `(${f(op.rhs)} − ${f(op.known)})`;
  return { left: `x${sub(op.variable)} = ${known} ÷ ${f(op.divisor)}`, exact: full(op.exact), rounded: f(op.rounded) };
}

function Run({ title, run, digits, truth, colour }: { title: string; run: FloatElimination; digits: number; truth: number[]; colour: string }) {
  const err = run.x ? relativeError(run.x, truth) : null;
  const lines: { key: string; text: { left: string; exact: string; rounded: string } | null; heading?: string }[] = [];
  run.steps.forEach((s, i) => {
    lines.push({ key: `s${i}`, text: null, heading: s.description });
    s.ops.forEach((op, j) => lines.push({ key: `s${i}o${j}`, text: opText(op, digits) }));
  });
  if (run.back.length > 0) lines.push({ key: 'bh', text: null, heading: 'Back-substitution' });
  run.back.forEach((op, j) => lines.push({ key: `b${j}`, text: opText(op, digits) }));
  return (
    <div className="min-w-0 space-y-2 rounded-md border border-slate-700 p-3" style={{ background: INK.background }}>
      <div className="flex items-center gap-2 text-sm font-medium" style={{ color: colour }}>
        <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: colour }} />
        {title}
      </div>
      <ol className="space-y-0.5 font-mono text-xs text-slate-300">
        {lines.map((l) =>
          l.heading ? (
            <li key={l.key} className="pt-1 font-sans text-[11px] uppercase tracking-wide text-slate-400">
              {l.heading}
            </li>
          ) : l.text ? (
            <li key={l.key} className="break-all">
              {l.text.left} = {l.text.exact}
              {l.text.exact !== l.text.rounded && (
                <>
                  {' '}
                  → <span style={{ color: INK.error }}>{l.text.rounded}</span>
                </>
              )}
            </li>
          ) : null,
        )}
      </ol>
      <MatrixView entries={run.upper.map((r) => r.map((x) => formatSig(x, digits)))} augmentAt={2} size="sm" label="after elimination:" />
      {run.x ? (
        <div className="font-mono text-sm text-slate-100">
          x = ({run.x.map((v) => formatSig(v, digits)).join(', ')})
        </div>
      ) : (
        <div className="text-sm" style={{ color: INK.error }}>
          {run.failure}
        </div>
      )}
      <div className="text-xs">
        relative error:{' '}
        <span className="font-mono" style={{ color: err !== null && err > 1e-3 ? INK.error : INK.projection }}>
          {err === null ? '—' : formatSig(err, 3)}
        </span>
      </div>
    </div>
  );
}

export function PivotingPanel() {
  const [exponent, setExponent] = useState(4);
  const [digits, setDigits] = useState(3);
  const sys = useMemo(() => tinyPivotSystem(exponent), [exponent]);
  const truth = useMemo(() => sys.exact.map(fToNumber), [sys]);
  const bad = useMemo(() => floatEliminate(sys.aug, { digits, pivoting: false }), [sys, digits]);
  const good = useMemo(() => floatEliminate(sys.aug, { digits, pivoting: true }), [sys, digits]);
  const badErr = bad.x ? relativeError(bad.x, truth) : Infinity;
  const goodErr = good.x ? relativeError(good.x, truth) : Infinity;
  const eps = fToNumber(sys.epsilon);
  const epsText = formatSig(eps, 2);

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.grid(0.5, INK.gridBefore);
      b.axes(0.5, INK.axis);
      // εx + y = 1 and x + y = 2.
      b.line({ x: 0, y: 1 }, { x: 1, y: 1 - eps }, { colour: '#a78bfa', width: 2.5 });
      b.line({ x: 0, y: 2 }, { x: 1, y: 1 }, { colour: '#f472b6', width: 2.5 });
      b.text({ x: -0.45, y: 1 - eps * -0.45 }, `${epsText}x + y = 1`, { colour: '#a78bfa', dy: -12 });
      b.text({ x: 0.15, y: 1.85 }, 'x + y = 2', { colour: '#f472b6', dx: 8 });
      const p = { x: truth[0], y: truth[1] };
      b.circle(p, 0.07, { colour: INK.vector, width: 2 });
      const mark = (x: number[] | null, colour: string, dy: number, name: string) => {
        if (!x) return;
        const q = { x: Math.max(VIEW.xMin, Math.min(VIEW.xMax, x[0])), y: Math.max(VIEW.yMin, Math.min(VIEW.yMax, x[1])) };
        b.point(q, colour, 5);
        if (Math.hypot(q.x - p.x, q.y - p.y) > 0.12) b.text(q, name, { colour, dx: 8, dy });
      };
      mark(bad.x, INK.error, 16, 'without pivoting');
      mark(good.x, INK.projection, -10, 'with pivoting');
    },
    [eps, epsText, truth, bad, good],
  );

  return (
    <>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
          <Run title="Without pivoting: divide by ε" run={bad} digits={digits} truth={truth} colour={INK.error} />
          <Run title="With partial pivoting: swap first" run={good} digits={digits} truth={truth} colour={INK.projection} />
        </div>
        <canvas ref={ref} role="img" aria-label="The two lines of the system, the true solution, and the two computed answers" className="h-[240px] w-full rounded-md" />
        <Legend>
          <Key colour={INK.vector}>exact solution (ring)</Key>
          <Key colour={INK.error}>answer without pivoting</Key>
          <Key colour={INK.projection}>answer with pivoting</Key>
        </Legend>
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="ε, the tiny pivot" value={exponent} min={1} max={12} step={1} displayValue={epsText} onValueChange={setExponent} />
          <LabeledSlider label="precision (significant digits)" value={digits} min={3} max={16} step={1} displayValue={`${digits} digits`} onValueChange={setDigits} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <div className="break-all font-mono text-sm font-bold text-foreground">({sys.exact.map(fFormat).join(', ')})</div>
            <div className="text-[10px] leading-tight text-muted-foreground">exact solution (fractions)</div>
          </div>
          <DemoStat value={formatSig(badErr, 3)} label="error without pivoting" alarming={badErr > 1e-3} />
          <DemoStat value={formatSig(goodErr, 3)} label="error with pivoting" alarming={goodErr > 1e-3} />
        </div>

        <DemoCallout tone={badErr > 1e-3 ? 'rose' : undefined}>
          {badErr > 1e-3
            ? `Without pivoting the multiplier is 1/ε = ${formatSig(1 / eps, 3)}, so the second row becomes 1 − ${formatSig(1 / eps, 3)}, which rounds to ${formatSig(bad.steps[0]?.matrix[1][1] ?? NaN, digits)}: the 1 that row carried is lost. Back-substitution then divides a rounding error by ε, and x₁ comes out wrong. Swapping the rows first makes the multiplier ε, which is harmless.`
            : `At ${digits} digits with ε = ${epsText}, nothing important is rounded away, so both orders work. Make ε smaller than 10⁻${digits} or lower the precision, and watch the first answer fail.`}
        </DemoCallout>

        <DemoNote>
          Every multiplication, subtraction and division is rounded to the chosen number of significant digits, as a calculator with that many digits would. Each
          line shows the result of one operation, then (in red, after the arrow) what it rounds to when rounding changes it. The exact solution is x₁ = 1/(1 − ε), x₂ =
          (1 − 2ε)/(1 − ε).
        </DemoNote>
      </DemoControls>
    </>
  );
}
