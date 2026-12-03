'use client';

import React from 'react';
import type { Relation } from '@/lib/set-theory/relations';
import { INK } from '../shared/canvas';

/**
 * A relation drawn as its grid: one row per element of the first set (names in INK.a), one column per
 * element of the second (names in INK.b), and a cell for every ordered pair. A filled cell is a pair
 * in the relation. Every cell is a real <button> when `onToggle` is given, with an aria-label naming
 * its pair; the grid scrolls inside its own box on a narrow screen.
 *
 * `mark(a, b)` decorates a cell: 'witness' (in the relation, and part of a failing property: rose),
 * 'missing' (should be there for the property to hold: dashed rose outline), 'added' (just added by a
 * closure: blue), 'focus' (the pivot row or column of a step: a faint highlight). `rowTone(a)` tints a
 * whole row ('bad' for a row that stops a relation being a function). `rowEnd(a)` is shown after the
 * last cell of row a.
 */

export type CellMark = 'witness' | 'missing' | 'added' | 'focus' | null;

interface RelationGridProps {
  value: Relation;
  rowNames: readonly string[];
  colNames: readonly string[];
  /** The names of the two sets, shown in the corner: "A" and "B". */
  rowSet: string;
  colSet: string;
  onToggle?: (a: number, b: number) => void;
  /** Show the pair "(a, 1)" inside each cell (the product demo); otherwise a dot. */
  showPairs?: boolean;
  mark?: (a: number, b: number) => CellMark;
  rowTone?: (a: number) => 'bad' | null;
  rowEnd?: (a: number) => React.ReactNode;
  /** Colours of the row and column names (default INK.a and INK.b). */
  rowColour?: string;
  colColour?: string;
  ariaLabel: string;
  /** Called when a cell gains focus or the pointer enters it (null when it leaves). */
  onHover?: (cell: [number, number] | null) => void;
  /** A cell to outline in white (the pair being compared in another picture). */
  hovered?: [number, number] | null;
}

export function RelationGrid({
  value,
  rowNames,
  colNames,
  rowSet,
  colSet,
  onToggle,
  showPairs = false,
  mark,
  rowTone,
  rowEnd,
  rowColour = INK.a,
  colColour = INK.b,
  ariaLabel,
  onHover,
  hovered,
}: RelationGridProps) {
  const n = rowNames.length;
  const m = colNames.length;
  const cell = showPairs ? 'min-w-[3.1rem] h-9' : 'w-9 h-9';
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-1 text-sm" aria-label={ariaLabel}>
        <thead>
          <tr>
            <th scope="col" className="px-1 text-xs font-normal text-muted-foreground">
              <span style={{ color: rowColour }}>{rowSet}↓</span> <span style={{ color: colColour }}>{colSet}→</span>
            </th>
            {colNames.map((c, j) => (
              <th key={j} scope="col" className="font-mono font-semibold" style={{ color: colColour }}>
                {c}
              </th>
            ))}
            {rowEnd && <th aria-hidden className="w-2" />}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: n }, (_, a) => {
            const tone = rowTone?.(a) ?? null;
            return (
              <tr key={a}>
                <th scope="row" className="pr-1 text-right font-mono font-semibold" style={{ color: rowColour }}>
                  {rowNames[a]}
                </th>
                {Array.from({ length: m }, (_, b) => {
                  const on = !!value[a]?.[b];
                  const mk = mark?.(a, b) ?? null;
                  const isHover = !!hovered && hovered[0] === a && hovered[1] === b;
                  const pair = `(${rowNames[a]}, ${colNames[b]})`;
                  const fill = on ? (mk === 'witness' ? INK.bad : INK.result) : tone === 'bad' ? INK.badSoft : mk === 'focus' ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.07)';
                  const border =
                    mk === 'missing' ? INK.bad : mk === 'added' ? '#e2e8f0' : mk === 'witness' ? INK.bad : isHover ? '#f8fafc' : tone === 'bad' ? INK.bad : 'rgba(148, 163, 184, 0.25)';
                  const style: React.CSSProperties = {
                    background: fill,
                    borderColor: border,
                    borderStyle: mk === 'missing' ? 'dashed' : 'solid',
                    borderWidth: mk === 'missing' || mk === 'added' || isHover ? 2 : 1,
                    color: on ? '#0b1020' : INK.muted,
                    boxShadow: mk === 'added' && on ? `0 0 0 2px ${INK.resultSoft}` : undefined,
                  };
                  const content = showPairs ? (
                    <span className="font-mono text-[11px] leading-none">{pair}</span>
                  ) : on ? (
                    <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-[#0b1020]" />
                  ) : null;
                  const common = {
                    className: `${cell} rounded-md border px-0.5 text-center align-middle transition-colors`,
                    style,
                    onMouseEnter: onHover ? () => onHover([a, b]) : undefined,
                    onMouseLeave: onHover ? () => onHover(null) : undefined,
                  };
                  return (
                    <td key={b} className="p-0">
                      {onToggle ? (
                        <button
                          type="button"
                          {...common}
                          aria-pressed={on}
                          aria-label={`${pair}: ${on ? 'in the relation' : 'not in the relation'}`}
                          onClick={() => onToggle(a, b)}
                          onFocus={onHover ? () => onHover([a, b]) : undefined}
                          onBlur={onHover ? () => onHover(null) : undefined}
                        >
                          {content}
                        </button>
                      ) : (
                        <div {...common} role="img" aria-label={`${pair}${on ? ', in the relation' : ''}`}>
                          <div className="flex h-full items-center justify-center">{content}</div>
                        </div>
                      )}
                    </td>
                  );
                })}
                {rowEnd && <td className="whitespace-nowrap pl-1 text-xs">{rowEnd(a)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
