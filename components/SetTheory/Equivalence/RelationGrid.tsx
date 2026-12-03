'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { INK } from '../shared/canvas';
import { classColour, ELEMENT_NAMES } from './classColour';

/** A cell to ring: `present` cells are part of a witness, `missing` cells are the pair that should be there. */
export interface GridMark {
  cell: [number, number];
  kind: 'present' | 'missing';
}

/**
 * The relation as a grid of pairs: row a, column b is filled when a R b. Every cell is a button that
 * toggles that one pair. Rows and columns follow `order`, so sorting by block makes an equivalence
 * relation block-diagonal. Filled cells take their block's colour when `labels` is given (the relation
 * is an equivalence), otherwise the result colour. `added` cells (just added by the closure) glow
 * emerald; `marks` ring a failed property's witness in rose.
 */
export function RelationGrid({
  r,
  order,
  labels,
  blockCount,
  added,
  marks,
  onToggle,
  disabled,
}: {
  r: readonly (readonly boolean[])[];
  order: readonly number[];
  labels: readonly number[] | null;
  blockCount: number;
  added: readonly (readonly boolean[])[] | null;
  marks: readonly GridMark[];
  onToggle: (a: number, b: number) => void;
  disabled: boolean;
}) {
  const markAt = (a: number, b: number) => marks.find((m) => m.cell[0] === a && m.cell[1] === b);
  const name = (i: number) => ELEMENT_NAMES[i];
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto border-separate" style={{ borderSpacing: 3 }} aria-label="The relation as a grid of pairs: row a, column b is filled when a is related to b">
        <thead>
          <tr>
            <th className="h-7 w-7" />
            {order.map((b) => (
              <th key={b} scope="col" className="h-7 w-8 text-center font-mono text-sm font-semibold sm:w-9" style={{ color: labels ? classColour(labels[b], blockCount) : INK.text }}>
                {name(b)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {order.map((a) => (
            <tr key={a}>
              <th scope="row" className="w-7 pr-1 text-right font-mono text-sm font-semibold" style={{ color: labels ? classColour(labels[a], blockCount) : INK.text }}>
                {name(a)}
              </th>
              {order.map((b) => {
                const on = r[a][b];
                const mark = markAt(a, b);
                const isAdded = !!added?.[a][b];
                const fill = on ? (isAdded ? INK.good : labels ? classColour(labels[a], blockCount) : INK.result) : 'transparent';
                return (
                  <td key={b} className="p-0">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onToggle(a, b)}
                      aria-pressed={on}
                      aria-label={`${name(a)} related to ${name(b)}: ${on ? 'yes' : 'no'}${mark ? (mark.kind === 'missing' ? ', this pair is needed' : ', part of the witness') : ''}`}
                      className={cn(
                        'relative block h-8 w-8 rounded-md border transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary sm:h-9 sm:w-9',
                        a === b && !on && 'border-dashed',
                      )}
                      style={{
                        background: on ? fill : 'rgba(148, 163, 184, 0.06)',
                        borderColor: on ? fill : 'rgba(148, 163, 184, 0.3)',
                        opacity: on ? 0.92 : 1,
                        boxShadow: mark
                          ? `0 0 0 3px ${INK.bad}${mark.kind === 'missing' ? ', inset 0 0 0 2px ' + INK.bad : ''}`
                          : isAdded
                            ? `0 0 10px ${INK.good}`
                            : undefined,
                      }}
                    >
                      {mark?.kind === 'missing' && (
                        <span aria-hidden className="absolute inset-0 grid place-items-center font-mono text-xs font-bold" style={{ color: INK.bad }}>
                          ?
                        </span>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The number of pairs in the relation (filled cells). */
export function pairCount(r: readonly (readonly boolean[])[]): number {
  return r.reduce((s, row) => s + row.filter(Boolean).length, 0);
}
