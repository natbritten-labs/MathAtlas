'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { countSolutions, formatClause, mulberry32, randomKCnf, subscript, type Formula } from '@/lib/complexity/cnf';
import {
  arithmetise,
  cubePoint,
  evaluateArithmetised,
  evaluatePolynomial,
  formatClauseFactor,
  formatTerms,
  formulaAt,
  sumOverCube,
} from '@/lib/pnp/barriers';
import { INK, MONO, label, pointerPos, useCanvas } from '../shared/canvas';

/**
 * Part 1 of the third demo: a small 3-CNF turned into a polynomial over F_p.
 * The reader edits the formula, compares formula and polynomial on the
 * Boolean points, and then evaluates the polynomial where no truth table has
 * a row.
 */

const PRIMES = [5, 7, 13, 31];
const MAX_CLAUSES = 4;
const MIN_CLAUSES = 2;

const START: number[][] = [
  [1, 2, -3],
  [-1, 2, 3],
  [-1, -2, -3],
];

export function ArithmetisationPanel() {
  const [n, setN] = useState(3);
  const [clauses, setClauses] = useState(START);
  const [p, setP] = useState(7);
  const [point, setPoint] = useState([3, 5, 2, 4]);
  const [seed, setSeed] = useState(1);

  const formula: Formula = useMemo(() => ({ n, clauses }), [n, clauses]);
  const poly = useMemo(() => arithmetise(formula, p), [formula, p]);
  const terms = useMemo(() => formatTerms(poly), [poly]);
  const at = point.slice(0, n).map((v) => v % p);
  const value = evaluateArithmetised(formula, at, p);
  const expandedAgrees = evaluatePolynomial(poly, at) === value;
  const solutions = countSolutions(formula);
  const sum = sumOverCube(formula, p);
  const onCube = at.every((v) => v <= 1);
  const restBoolean = at.slice(2).every((v) => v <= 1);

  const changeN = (next: number) => {
    setN(next);
    setClauses(clauses.map((clause) => clause.map((lit) => (Math.abs(lit) > next ? Math.sign(lit) * next : lit))));
  };
  const editLiteral = (c: number, l: number, change: (lit: number) => number) =>
    setClauses(clauses.map((clause, i) => (i === c ? clause.map((lit, j) => (j === l ? change(lit) : lit)) : clause)));
  const setCoordinate = (i: number, v: number) => setPoint(point.map((old, j) => (j === i ? v : old)));
  const randomise = () => {
    setClauses(randomKCnf(n, clauses.length, 3, mulberry32(seed * 101 + n)).clauses);
    setSeed(seed + 1);
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const size = Math.min(width - 56, height - 52);
      const left = Math.max(40, (width - size) / 2);
      const top = 10;
      const cell = size / p;
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) {
          const v = evaluateArithmetised(formula, [a, b, ...at.slice(2)], p);
          const x = left + a * cell;
          const y = top + (p - 1 - b) * cell;
          ctx.fillStyle = v === 0 ? INK.panel : `rgba(56, 189, 248, ${(0.18 + (0.72 * v) / (p - 1)).toFixed(3)})`;
          ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
          if (cell >= 17) label(ctx, String(v), x + cell / 2, y + cell / 2, v === 0 ? INK.muted : INK.text, 'center', MONO);
        }
      }
      // The four Boolean corners: rows of the truth table, when the other variables are 0 or 1.
      if (restBoolean) {
        ctx.strokeStyle = INK.witness;
        ctx.lineWidth = 2;
        for (const a of [0, 1]) for (const b of [0, 1]) ctx.strokeRect(left + a * cell + 1, top + (p - 1 - b) * cell + 1, cell - 2, cell - 2);
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(left + at[0] * cell - 1, top + (p - 1 - at[1]) * cell - 1, cell + 2, cell + 2);
      const step = p > 13 ? 5 : p > 7 ? 2 : 1;
      for (let t = 0; t < p; t += step) {
        label(ctx, String(t), left + (t + 0.5) * cell, top + size + 10, INK.muted, 'center');
        label(ctx, String(t), left - 8, top + (p - 1 - t + 0.5) * cell, INK.muted, 'right');
      }
      label(ctx, 'x_1', left + size / 2, top + size + 28, INK.dim, 'center');
      label(ctx, 'x_2', left - 28, top + size / 2, INK.dim, 'center');
    },
    [formula, p, at.join(','), restBoolean],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    const height = e.currentTarget.clientHeight;
    const size = Math.min(width - 56, height - 52);
    const left = Math.max(40, (width - size) / 2);
    const a = Math.floor(((px - left) / size) * p);
    const b = p - 1 - Math.floor(((py - 10) / size) * p);
    if (a < 0 || a >= p || b < 0 || b >= p) return;
    setPoint(point.map((old, j) => (j === 0 ? a : j === 1 ? b : old)));
  };

  const rest = at.slice(2).map((v, i) => `x${subscript(i + 3)} = ${v}`).join(', ');

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="text-xs" style={{ color: INK.dim }}>
          The formula. Tap ¬ to negate a literal and tap a variable to change it.
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
          {clauses.map((clause, c) => (
            <React.Fragment key={c}>
              {c > 0 && <span className="font-mono text-sm">∧</span>}
              <span className="flex items-center gap-1 rounded-md border px-1.5 py-1" style={{ borderColor: INK.grid, background: INK.panel }}>
                {clause.map((lit, l) => (
                  <React.Fragment key={l}>
                    {l > 0 && <span className="font-mono text-xs" style={{ color: INK.muted }}>∨</span>}
                    <button
                      type="button"
                      onClick={() => editLiteral(c, l, (x) => -x)}
                      aria-label={`Clause ${c + 1}, literal ${l + 1}: ${lit < 0 ? 'remove the negation' : 'negate'}`}
                      aria-pressed={lit < 0}
                      className="h-7 w-5 rounded font-mono text-sm"
                      style={{ color: lit < 0 ? INK.hard : INK.muted, opacity: lit < 0 ? 1 : 0.45 }}
                    >
                      ¬
                    </button>
                    <button
                      type="button"
                      onClick={() => editLiteral(c, l, (x) => Math.sign(x) * ((Math.abs(x) % n) + 1))}
                      aria-label={`Clause ${c + 1}, literal ${l + 1}: variable x${Math.abs(lit)}, tap for the next variable`}
                      className="h-7 rounded border px-1.5 font-mono text-sm"
                      style={{ borderColor: INK.accent, color: INK.text }}
                    >
                      x{subscript(Math.abs(lit))}
                    </button>
                  </React.Fragment>
                ))}
              </span>
            </React.Fragment>
          ))}
        </div>
        <div>
          <div className="mb-1 text-xs" style={{ color: INK.dim }}>
            The same thing as a polynomial: one factor for each clause.
          </div>
          <div className="flex flex-wrap gap-x-1 gap-y-1 font-mono text-xs">
            {clauses.map((clause, c) => (
              <span key={c} className="whitespace-nowrap" title={formatClause(clause)}>
                [{formatClauseFactor(clause)}]{c < clauses.length - 1 ? ' ×' : ''}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-xs" style={{ color: INK.dim }}>
            Multiplied out, with coefficients mod {p}: {terms.length} {terms.length === 1 ? 'term' : 'terms'}.
          </div>
          <div className="max-h-20 overflow-y-auto rounded-md border p-2 font-mono text-xs leading-relaxed" style={{ borderColor: INK.grid, color: INK.easy }}>
            {terms.join(' + ')}
          </div>
        </div>
        <div className="overflow-x-auto rounded-md border" style={{ borderColor: INK.grid }}>
          <table className="w-full border-collapse text-center font-mono text-[11px]">
            <caption className="sr-only">The formula and the polynomial on every Boolean point</caption>
            <tbody>
              <tr>
                <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-sans font-medium" style={{ color: INK.dim }}>
                  x{subscript(1)}…x{subscript(n)}
                </th>
                {Array.from({ length: 2 ** n }, (_, index) => (
                  <td key={index} className="px-1.5 py-1" style={{ color: INK.text }}>
                    {cubePoint(n, index).join('')}
                  </td>
                ))}
              </tr>
              <tr style={{ borderTop: `1px solid ${INK.grid}` }}>
                <th scope="row" className="px-2 py-1 text-left font-sans font-medium" style={{ color: INK.dim }}>
                  formula
                </th>
                {Array.from({ length: 2 ** n }, (_, index) => {
                  const truth = formulaAt(formula, cubePoint(n, index));
                  return (
                    <td key={index} className="px-1.5 py-1 font-bold" style={{ color: truth ? INK.yes : INK.no }}>
                      {truth ? 'T' : 'F'}
                    </td>
                  );
                })}
              </tr>
              <tr style={{ borderTop: `1px solid ${INK.grid}` }}>
                <th scope="row" className="px-2 py-1 text-left font-sans font-medium" style={{ color: INK.dim }}>
                  polynomial
                </th>
                {Array.from({ length: 2 ** n }, (_, index) => {
                  const v = evaluateArithmetised(formula, cubePoint(n, index), p);
                  return (
                    <td key={index} className="px-1.5 py-1 font-bold" style={{ color: v ? INK.yes : INK.no }}>
                      {v}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="text-xs" style={{ color: INK.dim }}>
          Below: the polynomial at every pair (x{subscript(1)}, x{subscript(2)}) in the field
          {rest ? `, with ${rest}` : ''}. Tap a cell to move the point.
        </div>
        <canvas
          ref={canvasRef}
          onPointerDown={pick}
          className="block w-full cursor-pointer"
          style={{ height: 300 }}
          role="img"
          aria-label={`The polynomial’s value at every pair of field elements for the first two variables. At the chosen point (${at.join(', ')}) the value is ${value}.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <OptionGroup
            aria-label="Number of variables"
            options={[3, 4].map((v) => ({ value: v, label: `${v} variables` }))}
            value={n}
            onValueChange={changeN}
          />
          <OptionGroup
            aria-label="The prime p"
            options={PRIMES.map((v) => ({ value: v, label: `p = ${v}` }))}
            value={p}
            onValueChange={setP}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setClauses([...clauses, [1, 2, 3]])} disabled={clauses.length >= MAX_CLAUSES}>
            Add a clause
          </ActionButton>
          <ActionButton onClick={() => setClauses(clauses.slice(0, -1))} disabled={clauses.length <= MIN_CLAUSES}>
            Remove a clause
          </ActionButton>
          <ActionButton onClick={randomise}>Random formula</ActionButton>
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {at.map((v, i) => (
            <LabeledSlider
              key={i}
              label={`x${subscript(i + 1)}, any element of the field`}
              value={v}
              min={0}
              max={p - 1}
              onValueChange={(next) => setCoordinate(i, next)}
            />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={value} label={`the polynomial at (${at.join(', ')}), mod ${p}`} tone="cyan" alarming={!expandedAgrees} />
          <DemoStat value={sum} label={`sum of the polynomial over all ${2 ** n} Boolean points, mod ${p}`} tone="emerald" />
          <DemoStat value={solutions} label="satisfying assignments, counted directly" tone="amber" />
        </div>
        <DemoCallout tone="indigo">
          {onCube ? (
            <>
              ({at.join(', ')}) is a Boolean point, so this is a row of the truth table: the polynomial gives {value},
              and the formula is {value === 1 ? 'true' : 'false'} there. Move any slider past 1 to leave the table.
            </>
          ) : (
            <>
              ({at.join(', ')}) is not a row of any truth table: asking whether the formula is “true” there means
              nothing. The polynomial still has a value, {value}. Every such value is tied to the formula by algebra,
              and none of them can be read off from yes-or-no answers.
            </>
          )}{' '}
          {solutions < p ? (
            <>
              Summed over the {2 ** n} Boolean points the polynomial gives {sum}, the number of satisfying
              assignments.
            </>
          ) : (
            <>
              The formula has {solutions} satisfying assignments, and the sum shows {sum} because {solutions} wraps
              round mod {p}. A real protocol takes p larger than 2<sup>n</sup> so that this cannot happen.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The rules: x ∧ y becomes xy, ¬x becomes 1 − x, and x ∨ y becomes 1 − (1 − x)(1 − y). In the grid, brighter
          sky means a larger value and dark means 0; the white outline is your point; the amber outlines, shown when
          the remaining variables are 0 or 1, are the only cells a truth table knows about. This is a toy: three or
          four variables and a field of at most 31 elements. Interactive proofs use the same polynomial with a field
          far larger than the formula. See also: Proofs as Conversations.
        </DemoNote>
      </DemoControls>
    </>
  );
}
