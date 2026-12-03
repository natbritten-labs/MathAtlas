'use client';

import React, { useMemo, useState } from 'react';
import { RAMSEY_VALUES, type RamseyValue } from '@/lib/ramsey/constants';
import { MathText } from '@/components/shared/MathText';

/**
 * The table of R(s, t), drawn entirely from the reference data.
 *
 * The point the grid has to make visually is not what we know, it is how
 * little: everything settled sits in a tiny corner, and by the time you are a
 * few rows out the entries are intervals rather than numbers.
 */

/** Rows and columns the grid covers. */
const AXIS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

interface Cell {
  s: number;
  t: number;
  /** Null when nothing is tabulated for this pair. */
  record: RamseyValue | null;
  /** R(2, t) = t, which is true but not interesting. */
  trivial: boolean;
  lower: number;
  upper: number;
  known: boolean;
}

function lookup(s: number, t: number): RamseyValue | null {
  return (
    RAMSEY_VALUES.find((r) => r.s === s && r.t === t) ??
    RAMSEY_VALUES.find((r) => r.s === t && r.t === s) ??
    null
  );
}

function buildCell(s: number, t: number): Cell {
  if (s === 2 || t === 2) {
    const value = s === 2 ? t : s;
    return { s, t, record: null, trivial: true, lower: value, upper: value, known: true };
  }
  const record = lookup(s, t);
  if (!record) {
    return { s, t, record: null, trivial: false, lower: 0, upper: 0, known: false };
  }
  return {
    s,
    t,
    record,
    trivial: false,
    lower: record.lower,
    upper: record.upper,
    known: record.known,
  };
}

export function RamseyTable() {
  const [selected, setSelected] = useState<{ s: number; t: number }>({ s: 5, t: 5 });

  const grid = useMemo(
    () => AXIS.map((s) => AXIS.map((t) => buildCell(s, t))),
    [],
  );

  const stats = useMemo(() => {
    let known = 0;
    let bracketed = 0;
    let blank = 0;
    for (const row of grid) {
      for (const cell of row) {
        if (cell.trivial) continue;
        if (cell.known) known++;
        else if (cell.record) bracketed++;
        else blank++;
      }
    }
    return { known, bracketed, blank };
  }, [grid]);

  const active = buildCell(selected.s, selected.t);
  const widestGap = useMemo(() => {
    let widest = 1;
    for (const record of RAMSEY_VALUES) {
      widest = Math.max(widest, record.upper / record.lower);
    }
    return widest;
  }, []);

  const gapRatio = active.lower > 0 ? active.upper / active.lower : 1;
  const gapWidth = Math.min(100, ((gapRatio - 1) / (widestGap - 1)) * 100);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full min-w-[520px] border-separate border-spacing-[3px]">
          <thead>
            <tr>
              <th className="w-9 text-[10px] font-mono text-muted-foreground text-right pr-1">
                s \ t
              </th>
              {AXIS.map((t) => (
                <th
                  key={t}
                  className="text-[11px] font-mono font-medium text-muted-foreground pb-1"
                >
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, rowIndex) => (
              <tr key={AXIS[rowIndex]}>
                <th className="text-[11px] font-mono font-medium text-muted-foreground text-right pr-1">
                  {AXIS[rowIndex]}
                </th>
                {row.map((cell) => {
                  const isActive = cell.s === selected.s && cell.t === selected.t;
                  const ring = isActive
                    ? 'ring-2 ring-rose-500 dark:ring-rose-400'
                    : 'ring-1 ring-transparent';

                  if (cell.trivial) {
                    return (
                      <td key={cell.t} className="p-0">
                        <button
                          type="button"
                          onClick={() => setSelected({ s: cell.s, t: cell.t })}
                          className={`w-full rounded-md px-1 py-1.5 text-[11px] font-mono text-muted-foreground bg-muted/50 hover:bg-gray-100 dark:hover:bg-gray-900/70 transition-colors ${ring}`}
                        >
                          {cell.lower}
                        </button>
                      </td>
                    );
                  }

                  if (!cell.record) {
                    return (
                      <td key={cell.t} className="p-0">
                        <button
                          type="button"
                          onClick={() => setSelected({ s: cell.s, t: cell.t })}
                          className={`w-full rounded-md px-1 py-1.5 text-[11px] font-mono text-gray-300 dark:text-gray-600 bg-gray-50/60 dark:bg-gray-900/20 hover:bg-gray-100 dark:hover:bg-gray-900/50 transition-colors ${ring}`}
                        >
                          ·
                        </button>
                      </td>
                    );
                  }

                  if (cell.known) {
                    return (
                      <td key={cell.t} className="p-0">
                        <button
                          type="button"
                          onClick={() => setSelected({ s: cell.s, t: cell.t })}
                          className={`w-full rounded-md px-1 py-1.5 text-[12px] font-mono font-semibold text-white bg-rose-600 dark:bg-rose-500 hover:bg-primary/90 dark:hover:bg-rose-400 transition-colors ${ring}`}
                        >
                          {cell.lower}
                        </button>
                      </td>
                    );
                  }

                  return (
                    <td key={cell.t} className="p-0">
                      <button
                        type="button"
                        onClick={() => setSelected({ s: cell.s, t: cell.t })}
                        className={`w-full rounded-md px-1 py-1 bg-primary/10 hover:bg-rose-100 dark:hover:bg-rose-900/45 transition-colors ${ring}`}
                      >
                        <span className="block text-[10px] font-mono leading-tight text-module">
                          {cell.lower}–{cell.upper}
                        </span>
                        <span className="mt-0.5 block h-1 rounded-full bg-rose-200 dark:bg-rose-800/70 overflow-hidden">
                          <span
                            className="block h-full bg-rose-500/70 dark:bg-rose-400/70"
                            style={{
                              width: `${Math.min(100, ((cell.upper / cell.lower - 1) / (widestGap - 1)) * 100)}%`,
                            }}
                          />
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-rose-600 dark:bg-rose-500" /> exact
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-primary/10" /> bracketed, gap
          shaded
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-gray-100 dark:bg-gray-900/50" /> trivial, R(2,t) = t
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-muted/50 border border-border" />{' '}
          no bound tabulated
        </span>
      </div>

      <div className="rounded-lg bg-muted/50 p-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-foreground">
            R({active.s}, {active.t})
          </span>
          <span className="font-mono text-sm text-module">
            <MathText>{active.trivial
              ? `= ${active.lower}`
              : !active.record
                ? 'not tabulated'
                : active.known
                  ? `= ${active.lower}`
                  : `between ${active.lower} and ${active.upper}`}</MathText>
          </span>
        </div>

        {active.record && !active.known && (
          <div className="mt-2">
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-rose-500 dark:bg-rose-400"
                style={{ width: `${Math.max(4, gapWidth)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {active.upper - active.lower + 1} candidate values remain; the upper bound is{' '}
              <MathText>{(gapRatio).toFixed(2)}</MathText>× the lower.
            </p>
          </div>
        )}

        <p className="mt-2 text-xs text-foreground/80">
          <MathText>{active.trivial
            ? 'A clique on two vertices is a single edge, so R(2, t) is just t — true, and the only part of the table that comes for free.'
            : !active.record
              ? 'Nothing worth tabulating here. Bounds exist for every pair, because Ramsey’s theorem says the number is finite — they are simply too weak to be interesting.'
              : (active.record.note ??
                (active.known
                  ? 'Settled, at considerable computational cost.'
                  : 'Open. The theorem guarantees a value in this range; no one knows which.'))}</MathText>
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        Of the {stats.known + stats.bracketed + stats.blank} non-trivial pairs shown, exactly{' '}
        <strong className="text-module">{stats.known}</strong> have a known
        value. Every one of them sits in the top-left corner, and the whole table is symmetric
        because swapping the two colours swaps s and t. Ramsey&rsquo;s theorem says each of these
        cells holds a finite number. It says nothing about which.
      </p>
    </div>
  );
}
