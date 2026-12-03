'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { fFormat, frac, fromNumber, fToNumber, type Fraction } from '@/lib/linear-algebra/fraction';
import { parseEquation } from '@/lib/linear-algebra/systems';
import { MatrixInput } from '../shared/MatrixView';
import { BASIS, INK } from '../shared/canvas';
import { EliminationRun } from './EliminationRun';

/**
 * Demo 1, "Elimination, row by row". The reader sets up a system of 2 equations in 2 unknowns or 3 in
 * 3, by editing the augmented matrix [A | b] or by typing the equations, then steps through forward
 * elimination and back-substitution in exact fractions (EliminationRun, remounted for each new system).
 */

type Size = 2 | 3;
type Mode = 'matrix' | 'equations';

const PRESETS: { id: string; label: string; size: Size; rows: number[][] }[] = [
  {
    id: 'unique',
    label: 'One solution',
    size: 2,
    rows: [
      [1, 2, 5],
      [3, -1, 1],
    ],
  },
  {
    id: 'parallel',
    label: 'Parallel lines',
    size: 2,
    rows: [
      [1, 2, 4],
      [2, 4, 3],
    ],
  },
  {
    id: 'same',
    label: 'Same line',
    size: 2,
    rows: [
      [1, 2, 4],
      [2, 4, 8],
    ],
  },
  {
    id: 'swap',
    label: '3 × 3, needs a swap',
    size: 3,
    rows: [
      [1, 1, 1, 6],
      [2, 2, 1, 9],
      [1, 3, 2, 13],
    ],
  },
  {
    id: 'free',
    label: '3 × 3, a free unknown',
    size: 3,
    rows: [
      [1, 2, -1, 3],
      [2, 4, 1, 9],
      [-1, -2, 3, -1],
    ],
  },
];

const toAug = (rows: number[][]): Fraction[][] => rows.map((r) => r.map((x) => frac(x)));
const keyOf = (aug: Fraction[][]) => aug.map((r) => r.map(fFormat).join(',')).join(';');

/** A row of [A | b] typed back as an equation the parser reads (entries are always terminating decimals). */
function equationText(row: Fraction[]): string {
  const n = row.length - 1;
  const names = ['x', 'y', 'z'];
  let out = '';
  for (let j = 0; j < n; j++) {
    const v = fToNumber(row[j]);
    if (v === 0) continue;
    const mag = Math.abs(v);
    out += out === '' ? (v < 0 ? '−' : '') : v < 0 ? ' − ' : ' + ';
    out += `${mag === 1 ? '' : mag}${names[j]}`;
  }
  const rhs = fToNumber(row[n]);
  return `${out === '' ? '0' : out} = ${rhs < 0 ? '−' : ''}${Math.abs(rhs)}`;
}

/** Keep typed numbers to a readable size: |value| < 1000 with at most 4 decimal places. */
function tooBig(values: Fraction[]): string | null {
  for (const v of values) {
    const x = Math.abs(fToNumber(v));
    if (x >= 1000) return 'Keep the numbers below 1000 in size.';
    const d = Number(v.d);
    if (d > 10000 || 10000 % d !== 0) return 'Use at most four decimal places.';
  }
  return null;
}

export function RowByRow() {
  const [aug, setAug] = useState<Fraction[][]>(() => toAug(PRESETS[0].rows));
  const [mode, setMode] = useState<Mode>('matrix');
  const [texts, setTexts] = useState<string[]>(() => toAug(PRESETS[0].rows).map(equationText));
  const [errors, setErrors] = useState<(string | null)[]>([null, null]);
  const [preset, setPreset] = useState<string | null>(PRESETS[0].id);
  const size = aug.length as Size;

  const load = (rows: number[][], id: string | null) => {
    const next = toAug(rows);
    setAug(next);
    setTexts(next.map(equationText));
    setErrors(next.map(() => null));
    setPreset(id);
  };

  const setSize = (s: Size) => {
    if (s === size) return;
    const first = PRESETS.find((p) => p.size === s) as (typeof PRESETS)[number];
    load(first.rows, first.id);
  };

  const onMatrix = (next: number[][]) => {
    const rows = next.map((r) => r.map((x) => fromNumber(x, 4)));
    setAug(rows);
    setTexts(rows.map(equationText));
    setErrors(rows.map(() => null));
    setPreset(null);
  };

  const onText = (i: number, text: string) => {
    const nextTexts = texts.slice();
    nextTexts[i] = text;
    setTexts(nextTexts);
    const parsed = parseEquation(text, size);
    const nextErrors = errors.slice();
    if (!parsed.ok) nextErrors[i] = parsed.reason;
    else {
      const row = [...parsed.coefficients, parsed.rhs];
      const problem = tooBig(row);
      nextErrors[i] = problem;
      if (!problem) {
        const next = aug.map((r) => r.slice());
        next[i] = row;
        setAug(next);
        setPreset(null);
      }
    }
    setErrors(nextErrors);
  };

  const key = keyOf(aug);
  const numbers = useMemo(() => aug.map((r) => r.map(fToNumber)), [aug]);
  const pending = errors.some((e) => e !== null);

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <EliminationRun key={key} aug={aug} />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Size>
            aria-label="Number of unknowns"
            value={size}
            onValueChange={setSize}
            options={[
              { value: 2, label: '2 equations, x and y' },
              { value: 3, label: '3 equations, x, y and z' },
            ]}
          />
          <OptionGroup<Mode>
            aria-label="How to enter the system"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: 'matrix', label: 'Edit the matrix' },
              { value: 'equations', label: 'Type the equations' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from:</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.id} onClick={() => load(p.rows, p.id)} primary={preset === p.id}>
              {p.label}
            </ActionButton>
          ))}
        </div>

        {mode === 'matrix' ? (
          <MatrixInput
            value={numbers}
            onChange={onMatrix}
            min={-99}
            max={99}
            columnColours={[...BASIS.slice(0, size), INK.image]}
            label="[A | b] ="
            ariaLabel="The augmented matrix: one row per equation, the last column is the right-hand side"
          />
        ) : (
          <div className="space-y-2">
            {texts.map((t, i) => (
              <div key={`${size}-${i}`}>
                <label className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-24 text-xs text-muted-foreground">Equation {i + 1}</span>
                  <input
                    type="text"
                    value={t}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    onChange={(e) => onText(i, e.target.value)}
                    aria-invalid={errors[i] !== null}
                    className={`min-w-0 flex-1 rounded border bg-slate-900 px-2 py-1 font-mono text-slate-100 focus:outline-none ${errors[i] ? 'border-rose-500' : 'border-slate-600 focus:border-indigo-400'}`}
                  />
                </label>
                {errors[i] && <p className="mt-1 pl-0 text-xs text-rose-300 sm:pl-26">{errors[i]}</p>}
              </div>
            ))}
            {pending && <p className="text-xs text-muted-foreground">Until the red equation can be read, the steps above use its last good version.</p>}
          </div>
        )}

        <DemoCallout>
          Row operations (swap two rows, add a multiple of one row to another) never change the solutions, because each can be undone. Elimination uses them to
          clear the entries below each pivot, then back-substitution reads the answer from the bottom row up.
        </DemoCallout>

        <DemoNote>
          The ringed entry is the pivot being used; the shaded row is the one that just changed. Columns are coloured as in the rest of the module (x sky, y
          amber, z fuchsia) and the right-hand side b is lime. Type equations like 2x − y + 3z = 4: spaces, decimals and either minus sign are fine.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
