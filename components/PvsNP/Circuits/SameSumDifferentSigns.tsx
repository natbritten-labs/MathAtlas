'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  determinantByElimination,
  eliminationOperations,
  eliminationStep,
  equal,
  expansionOperations,
  formatFrac,
  isNegative,
  isZero,
  magnitude,
  permanentByRyser,
  ryserOperations,
  signedSums,
  toMatrix,
  type Matrix,
  type RowStep,
} from '@/lib/pnp/determinant-permanent';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The determinant and the permanent of a matrix the reader edits. Elimination
 * is run one row operation at a time: every step keeps the determinant and
 * spoils the permanent. Below, the operation counts of the methods as n grows.
 */

type Size = '2' | '3' | '4' | '5';

const START: Record<Size, number[][]> = {
  '2': [
    [1, 2],
    [2, 1],
  ],
  '3': [
    [1, 2, 1],
    [1, 1, 2],
    [2, 1, 1],
  ],
  '4': [
    [1, 2, 0, 1],
    [1, 1, 2, 0],
    [0, 1, 1, 2],
    [2, 0, 1, 1],
  ],
  '5': [
    [1, 1, 0, 0, 2],
    [2, 1, 1, 0, 0],
    [0, 2, 1, 1, 0],
    [0, 0, 2, 1, 1],
    [1, 0, 0, 2, 1],
  ],
};

const MAX_N = 40;
const PER_SECOND = 1e9;

function powerOfTen(k: number): string {
  return `10${String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`;
}

function count(x: number): string {
  if (x < 1e6) return Math.round(x).toLocaleString('en-GB');
  const k = Math.floor(Math.log10(x));
  return `${(x / 10 ** k).toFixed(1)} × ${powerOfTen(k)}`;
}

function duration(seconds: number): string {
  if (seconds < 1e-3) return 'under a millisecond';
  if (seconds < 1) return `${Math.round(seconds * 1000)} milliseconds`;
  const units: [number, string][] = [
    [31557600, 'year'],
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
    [1, 'second'],
  ];
  const [size, name] = units.find(([s]) => seconds >= s)!;
  const v = seconds / size;
  const shown = v < 10 ? v.toFixed(1) : v < 1e6 ? Math.round(v).toLocaleString('en-GB') : count(v);
  return `${shown} ${name}s`;
}

function describe(step: RowStep): string {
  const { factor, source, target } = step;
  const size = formatFrac(magnitude(factor));
  const times = size === '1' ? `row ${source + 1}` : `${size} × row ${source + 1}`;
  return `${isNegative(factor) ? `Subtracted ${times} from` : `Added ${times} to`} row ${target + 1}.`;
}

export function SameSumDifferentSigns() {
  const [size, setSize] = useState<Size>('4');
  const [original, setOriginal] = useState<number[][]>(START['4']);
  // One step is already done, so the first view shows what a row operation does.
  const [steps, setSteps] = useState<RowStep[]>(() => [eliminationStep(toMatrix(START['4']))!]);
  const [seed, setSeed] = useState(1);
  const [n, setN] = useState(20);

  const first = useMemo<Matrix>(() => toMatrix(original), [original]);
  const last = steps[steps.length - 1];
  const current = last ? last.matrix : first;
  const next = useMemo(() => eliminationStep(current), [current]);
  const sums = useMemo(() => signedSums(first), [first]);
  const det = useMemo(() => determinantByElimination(first).value, [first]);
  const perBefore = useMemo(() => permanentByRyser(first).value, [first]);
  const detNow = useMemo(() => determinantByElimination(current).value, [current]);
  const perNow = useMemo(() => permanentByRyser(current).value, [current]);

  const start = (rows: number[][]) => {
    setOriginal(rows);
    setSteps([]);
  };
  const editCell = (r: number, c: number) => start(original.map((row, i) => row.map((v, j) => (i === r && j === c ? (v + 1) % 4 : v))));
  const finish = () => {
    const all = [...steps];
    for (let s = eliminationStep(current); s; s = eliminationStep(s.matrix)) all.push(s);
    setSteps(all);
  };

  const elimination = eliminationOperations(n);
  const ryser = ryserOperations(n);
  const top = Math.ceil(Math.log10(expansionOperations(MAX_N)));

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, MAX_N], [0, top], { left: 46, right: 14, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [5, 10, 15, 20, 25, 30, 35, 40], [0, 10, 20, 30, 40], { fmtY: (v) => powerOfTen(v), xLabel: 'n' });
      label(ctx, 'operations', 6, 12, INK.dim);
      const curve = (f: (k: number) => number, colour: string) => {
        const points: [number, number][] = [];
        for (let k = 2; k <= MAX_N; k++) points.push([k, Math.log10(f(k))]);
        drawCurve(ctx, plot, points, colour, 2.4);
        disc(ctx, plot.x(n), plot.y(Math.log10(f(n))), 5, colour);
      };
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(n), plot.y(0));
      ctx.lineTo(plot.x(n), plot.y(top));
      ctx.stroke();
      ctx.restore();
      curve(expansionOperations, INK.open);
      curve(ryserOperations, INK.hard);
      curve(eliminationOperations, INK.easy);
      label(ctx, 'all n! products', plot.x(27), plot.y(Math.log10(expansionOperations(27))) - 14, INK.dim, 'right');
      label(ctx, 'permanent, Ryser', plot.x(39), plot.y(Math.log10(ryserOperations(39))) - 14, INK.hard, 'right');
      label(ctx, plot.x(39) < 420 ? 'determinant' : 'determinant, elimination', plot.x(39), plot.y(Math.log10(eliminationOperations(39))) - 12, INK.easy, 'right');
    },
    [n]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 sm:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <MatrixGrid title="Your matrix: tap an entry to change it" matrix={first} onTap={editCell} />
        <MatrixGrid
          title={steps.length === 0 ? 'After no row operations' : `After ${steps.length} row operation${steps.length === 1 ? '' : 's'}`}
          matrix={current}
          highlight={last?.target}
          triangle
        />
        <p className="min-h-[2.5rem] text-xs sm:col-span-2" style={{ color: INK.dim }} aria-live="polite">
          {last ? `Last step: ${describe(last)}` : 'Press “Next row operation” to start clearing the entries below the diagonal.'}
          {!next && ' Everything below the diagonal is zero, so one product is left: the diagonal.'}
        </p>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={!next} onClick={() => next && setSteps([...steps, next])}>
            Next row operation
          </ActionButton>
          <ActionButton disabled={!next} onClick={finish}>
            Finish
          </ActionButton>
          <ActionButton disabled={steps.length === 0} onClick={() => setSteps([])}>
            Undo all
          </ActionButton>
          <ActionButton
            onClick={() => {
              const rng = mulberry32(seed * 7919);
              setSeed(seed + 1);
              start(original.map((row) => row.map(() => Math.floor(rng() * 4))));
            }}
          >
            Random matrix
          </ActionButton>
          <OptionGroup
            aria-label="Size of the matrix"
            options={(['2', '3', '4', '5'] as const).map((s) => ({ value: s, label: `${s} × ${s}` }))}
            value={size}
            onValueChange={(s) => {
              setSize(s);
              start(START[s]);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatFrac(det)} label="determinant of your matrix" tone="cyan" />
          <DemoStat value={formatFrac(detNow)} label="determinant after the row operations" tone="cyan" />
          <DemoStat value={formatFrac(perBefore)} label="permanent of your matrix" tone="rose" />
          <DemoStat value={formatFrac(perNow)} label="permanent after the row operations" tone="rose" />
        </div>
        <DemoCallout tone="indigo">
          Both add up the same {sums.terms} products, one entry from each row and column. Half of the products get a plus sign in the determinant and
          half a minus sign: here they come to {formatFrac(sums.even)} and {formatFrac(sums.odd)}. The determinant is the difference,{' '}
          {formatFrac(det)}, and the permanent is the sum, {formatFrac(perBefore)}.{' '}
          {steps.length === 0
            ? 'Row operations keep the first and, in general, not the second.'
            : equal(perNow, perBefore)
              ? 'So far the row operations have happened to keep both. Only the determinant is guaranteed.'
              : `The row operations kept the determinant and moved the permanent to ${formatFrac(perNow)}, so the shortcut cannot be used for it.`}
        </DemoCallout>
      </DemoControls>
      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="block h-[260px] w-full"
          role="img"
          aria-label={`Operations needed for an n by n matrix, on a log scale. At n = ${n}: elimination ${count(elimination)}, Ryser’s formula ${count(ryser)}, all n factorial products ${count(expansionOperations(n))}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Size n of the matrix, for the chart" value={n} min={2} max={MAX_N} step={1} onValueChange={setN} displayValue={String(n)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(elimination)} label="operations for the determinant, by elimination" tone="cyan" />
          <DemoStat value={count(ryser)} label="operations for the permanent, by Ryser’s formula" tone="rose" />
        </div>
        <DemoCallout tone="rose">
          At a billion operations a second, a {n} × {n} determinant takes {duration(elimination / PER_SECOND)} and the permanent{' '}
          {duration(ryser / PER_SECOND)}.
        </DemoCallout>
        <DemoNote>
          The matrices use exact fractions. An operation is one addition, subtraction, multiplication or division; the counts are the closed forms for
          elimination and for Ryser’s 1963 formula, checked against measured runs. Ryser’s method needs about 2ⁿ steps and nobody has found an
          essentially faster one. The curves show these methods, not lower bounds.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function MatrixGrid({
  title,
  matrix,
  onTap,
  highlight,
  triangle = false,
}: {
  title: string;
  matrix: Matrix;
  onTap?: (r: number, c: number) => void;
  highlight?: number;
  triangle?: boolean;
}) {
  const n = matrix.length;
  return (
    <div className="min-w-0">
      <div className="mb-2 text-xs" style={{ color: INK.dim }}>
        {title}
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {matrix.flatMap((row, r) =>
          row.map((v, c) => {
            const cleared = triangle && r > c && isZero(v);
            const style: React.CSSProperties = {
              background: r === highlight ? INK.accentSoft : INK.panel,
              color: cleared ? INK.muted : INK.text,
              border: `1px solid ${triangle && r === c ? INK.easy : INK.grid}`,
            };
            const text = formatFrac(v);
            const className = `flex h-11 items-center justify-center rounded font-mono tabular-nums ${text.length > 5 ? 'text-[11px]' : 'text-sm'}`;
            return onTap ? (
              <button key={`${r}-${c}`} type="button" className={className} style={style} onClick={() => onTap(r, c)} aria-label={`Row ${r + 1}, column ${c + 1}: ${text}. Tap to change.`}>
                {text}
              </button>
            ) : (
              <div key={`${r}-${c}`} className={className} style={style}>
                {text}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
