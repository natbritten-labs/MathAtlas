'use client';

import React from 'react';
import type { SymmetryGroup } from '@/lib/geometry/isometries';
import { cn } from '@/lib/utils';

/** A symmetry's name, such as "r_2" or "s_1", with a real subscript. */
export function SymName({ name }: { name: string }) {
  const [letter, index] = name.split('_');
  return (
    <span className="whitespace-nowrap">
      <i>{letter}</i>
      <sub>{index}</sub>
    </span>
  );
}

/**
 * The composition table of a shape's symmetries: the entry in row a, column b
 * is the single symmetry that does the same as "first a, then b". Pressing an
 * entry plays the pair.
 */
export function CayleyTable({
  group,
  table,
  selected,
  onPick,
  disabled,
}: {
  group: SymmetryGroup;
  table: number[][];
  selected: { first: number; then: number } | null;
  onPick: (first: number, then: number) => void;
  disabled: boolean;
}) {
  const names = group.elements.map((s) => s.name);
  return (
    <div className="relative overflow-x-auto rounded-md border">
      <table className="border-collapse text-center font-mono text-xs tabular-nums">
        <caption className="caption-top px-2 py-1 text-left font-sans text-xs text-muted-foreground">
          Row: do this first. Column: then this. Entry: the single symmetry that does both. Press an entry to watch the pair.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 bg-card px-2 py-1 text-muted-foreground">
              then →
            </th>
            {names.map((n, j) => (
              <th key={n} scope="col" className={cn('min-w-[2.25rem] px-1.5 py-1', selected?.then === j && 'bg-primary/20 text-primary')}>
                <SymName name={n} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((rowName, i) => (
            <tr key={rowName}>
              <th scope="row" className={cn('sticky left-0 z-10 bg-card px-2 py-1', selected?.first === i && 'bg-primary/20 text-primary')}>
                <SymName name={rowName} />
              </th>
              {table[i].map((k, j) => {
                const isSel = selected?.first === i && selected?.then === j;
                const isRotation = group.elements[k]?.kind === 'rotation';
                return (
                  <td key={j} className="p-0.5">
                    <button
                      type="button"
                      disabled={disabled || k < 0}
                      onClick={() => onPick(i, j)}
                      aria-label={`${rowName.replace('_', ' ')} then ${names[j].replace('_', ' ')} equals ${k >= 0 ? names[k].replace('_', ' ') : 'nothing found'}`}
                      className={cn(
                        'w-full rounded px-1.5 py-1 transition-colors hover:bg-primary/25 disabled:cursor-default',
                        isRotation ? 'bg-sky-500/10' : 'bg-violet-500/15',
                        isSel && 'ring-2 ring-primary',
                      )}
                    >
                      {k >= 0 ? <SymName name={names[k]} /> : '—'}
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
