'use client';

import React from 'react';
import { fmt } from '@/lib/linear-algebra/dense';

/**
 * A matrix written as it is on paper: entries in a grid between tall brackets, in a monospace font.
 * Shared by every Linear Algebra demo so matrices look the same everywhere.
 *
 *   <MatrixView entries={[[2, 1], [1, 3]]} columnColours={BASIS} />
 *   <MatrixView entries={fractionStrings} augmentAt={3} highlightRow={1} />
 *
 * Entries may be numbers (shown with `fmt`, minus as −) or strings (shown as given: use this for
 * exact fractions from `fFormat`). Wide matrices scroll inside their own box on a phone.
 */
export function MatrixView({
  entries,
  columnColours,
  rowColours,
  highlightRow,
  highlightCell,
  augmentAt,
  digits = 2,
  label,
  size = 'md',
  ariaLabel,
}: {
  entries: readonly (readonly (number | string)[])[];
  /** Colour for each column's entries (for example BASIS: column j is where e_j lands). */
  columnColours?: readonly (string | undefined)[];
  /** Colour for each row's entries (overrides column colours). */
  rowColours?: readonly (string | undefined)[];
  /** A row to highlight (the row a step is changing). */
  highlightRow?: number;
  /** A single cell to ring (the pivot), as [row, column]. */
  highlightCell?: readonly [number, number];
  /** Draw a vertical bar before this column (an augmented matrix [A | b]). */
  augmentAt?: number;
  /** Decimal places for numeric entries. */
  digits?: number;
  /** A name written before the matrix, such as "A =". */
  label?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
}) {
  const m = entries.length;
  const n = m === 0 ? 0 : entries[0].length;
  const text = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm';
  const cell = size === 'sm' ? 'px-1.5 py-0.5' : 'px-2 py-1';
  const show = (x: number | string) => (typeof x === 'number' ? fmt(x, digits) : x);
  const readable =
    ariaLabel ??
    `Matrix with ${m} rows and ${n} columns: ${entries.map((r) => r.map(show).join(', ')).join('; ')}`;
  return (
    <div className="relative max-w-full overflow-x-auto">
      <div className={`inline-flex items-center gap-2 font-mono ${text} text-slate-200`} role="img" aria-label={readable}>
        {label && <span className="whitespace-nowrap font-sans text-slate-300">{label}</span>}
        <div className="relative inline-flex items-stretch">
          <span aria-hidden className="w-1.5 rounded-l border-y-2 border-l-2 border-slate-400" />
          <table className="border-collapse">
            <tbody>
              {entries.map((row, i) => (
                <tr key={i} className={highlightRow === i ? 'bg-indigo-500/20' : undefined}>
                  {row.map((x, j) => {
                    const colour = rowColours?.[i] ?? columnColours?.[j];
                    const ring = highlightCell && highlightCell[0] === i && highlightCell[1] === j;
                    return (
                      <td
                        key={j}
                        className={`${cell} text-right tabular-nums ${augmentAt !== undefined && j === augmentAt ? 'border-l border-slate-500' : ''} ${ring ? 'rounded outline outline-2 outline-indigo-400' : ''}`}
                        style={colour ? { color: colour } : undefined}
                      >
                        {show(x)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <span aria-hidden className="w-1.5 rounded-r border-y-2 border-r-2 border-slate-400" />
        </div>
      </div>
    </div>
  );
}

/**
 * A small matrix the reader edits: one number box per entry, between brackets. Values outside
 * [min, max] are clamped; an empty or unparsable box keeps the previous value.
 */
export function MatrixInput({
  value,
  onChange,
  columnColours,
  min = -9,
  max = 9,
  step = 1,
  label,
  ariaLabel = 'Matrix entries',
}: {
  value: readonly (readonly number[])[];
  onChange: (next: number[][]) => void;
  columnColours?: readonly (string | undefined)[];
  min?: number;
  max?: number;
  step?: number;
  label?: React.ReactNode;
  ariaLabel?: string;
}) {
  const set = (i: number, j: number, raw: string) => {
    const x = Number(raw.replace('−', '-'));
    if (raw.trim() === '' || !Number.isFinite(x)) return;
    const next = value.map((r) => r.slice());
    next[i][j] = Math.min(max, Math.max(min, x));
    onChange(next);
  };
  return (
    <div className="inline-flex items-center gap-2 font-mono text-sm" role="group" aria-label={ariaLabel}>
      {label && <span className="whitespace-nowrap font-sans text-slate-300">{label}</span>}
      <div className="inline-flex items-stretch">
        <span aria-hidden className="w-1.5 rounded-l border-y-2 border-l-2 border-slate-400" />
        <div className="grid gap-1 p-1" style={{ gridTemplateColumns: `repeat(${value[0]?.length ?? 0}, minmax(0, 1fr))` }}>
          {value.map((row, i) =>
            row.map((x, j) => (
              <input
                key={`${i}-${j}`}
                type="number"
                inputMode="decimal"
                value={x}
                min={min}
                max={max}
                step={step}
                onChange={(e) => set(i, j, e.target.value)}
                aria-label={`Row ${i + 1}, column ${j + 1}`}
                className="w-14 rounded border border-slate-600 bg-slate-900 px-1.5 py-1 text-right tabular-nums focus:border-indigo-400 focus:outline-none"
                style={columnColours?.[j] ? { color: columnColours[j] } : undefined}
              />
            )),
          )}
        </div>
        <span aria-hidden className="w-1.5 rounded-r border-y-2 border-r-2 border-slate-400" />
      </div>
    </div>
  );
}
