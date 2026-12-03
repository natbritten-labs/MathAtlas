'use client';

/**
 * What the question was actually asking.
 *
 * "One tile that tiles the plane aperiodically" hides four separate conditions,
 * and every near miss of the last sixty years failed a different one. Setting
 * them out as a table is the honest way to explain why 2010's single tile did
 * not close the problem and 2023's did.
 */

import React, { useState } from 'react';

const CONDITIONS = [
  { key: 'single', label: 'One tile', detail: 'A single shape, used in every position.' },
  {
    key: 'connected',
    label: 'Connected and undecorated',
    detail: 'A connected region of the plane, with no markings, colours or matching rules attached.',
  },
  { key: 'tiles', label: 'Tiles the plane', detail: 'Copies of it cover the plane with no gaps and no overlaps.' },
  {
    key: 'never',
    label: 'Never periodically',
    detail: 'No tiling it admits has a translation symmetry — not merely that some arrangement fails to repeat.',
  },
] as const;

type ConditionKey = (typeof CONDITIONS)[number]['key'];

interface Candidate {
  name: string;
  year: number;
  verdict: Record<ConditionKey, boolean>;
  note: string;
}

const CANDIDATES: Candidate[] = [
  {
    name: 'A square',
    year: 0,
    verdict: { single: true, connected: true, tiles: true, never: false },
    note: 'Passes everything except the one that matters. It tiles the plane, but among its tilings are periodic ones — and admitting even one periodic tiling is disqualifying.',
  },
  {
    name: 'Any quadrilateral',
    year: 0,
    verdict: { single: true, connected: true, tiles: true, never: false },
    note: 'Also one connected undecorated tile that covers the plane — and the construction that proves it produces a periodic tiling every time.',
  },
  {
    name: 'Penrose rhombs',
    year: 1974,
    verdict: { single: false, connected: true, tiles: true, never: true },
    note: 'Two tiles, not one. Aperiodicity is genuine, and the matching rules can be replaced by bumps and notches so the shapes carry the rule themselves.',
  },
  {
    name: 'Socolar–Taylor, decorated',
    year: 2010,
    verdict: { single: true, connected: true, tiles: true, never: true },
    note: 'A single connected hexagon that forces aperiodicity — but only because of the markings printed on it, which the second condition does not allow.',
  },
  {
    name: 'Socolar–Taylor, geometric',
    year: 2010,
    verdict: { single: true, connected: false, tiles: true, never: true },
    note: 'Turning those markings into geometry works, at the cost of a shape that falls into separate pieces in the plane. The connected version needs three dimensions.',
  },
  {
    name: 'The hat',
    year: 2023,
    verdict: { single: true, connected: true, tiles: true, never: true },
    note: 'A connected thirteen-sided polygon with no decorations at all. Its tilings use both the tile and its mirror image, which some argued should count as two tiles.',
  },
  {
    name: 'The spectre',
    year: 2023,
    verdict: { single: true, connected: true, tiles: true, never: true },
    note: 'Two months after the hat, a tile that never needs its reflection, which settles the objection as well as the question.',
  },
];

export function WhatWouldCount() {
  const [selected, setSelected] = useState(CANDIDATES.length - 2);
  const candidate = CANDIDATES[selected];

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left uppercase tracking-wide text-muted-foreground">
              <th className="py-1 pr-3">candidate</th>
              {CONDITIONS.map((condition) => (
                <th key={condition.key} className="py-1 px-2 text-center font-normal">
                  {condition.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CANDIDATES.map((row, i) => {
              const all = CONDITIONS.every((c) => row.verdict[c.key]);
              return (
                <tr
                  key={row.name}
                  onClick={() => setSelected(i)}
                  className={`cursor-pointer border-t border-gray-100 dark:border-gray-700 ${
                    selected === i ? 'bg-primary/10' : ''
                  }`}
                >
                  <td className="py-1.5 pr-3 text-foreground">
                    {row.name}
                    {row.year > 0 && (
                      <span className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                        {row.year}
                      </span>
                    )}
                  </td>
                  {CONDITIONS.map((condition) => (
                    <td key={condition.key} className="py-1.5 px-2 text-center">
                      <span
                        className={
                          row.verdict[condition.key]
                            ? all
                              ? 'text-lime-600 dark:text-lime-400'
                              : 'text-muted-foreground'
                            : 'text-rose-500 dark:text-rose-400'
                        }
                      >
                        {row.verdict[condition.key] ? '✓' : '✗'}
                      </span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg bg-muted/50 p-3">
        <div className="text-sm font-semibold text-foreground">
          {candidate.name}
        </div>
        <p className="mt-1 text-sm text-foreground/80">{candidate.note}</p>
      </div>

      <div className="space-y-1">
        {CONDITIONS.map((condition) => (
          <p key={condition.key} className="text-xs text-muted-foreground">
            <strong className="text-foreground">{condition.label}:</strong>{' '}
            {condition.detail}
          </p>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        The fourth condition is the one that makes this a hard problem, and it is easy to misread.
        It is not enough to arrange the tiles so that they fail to repeat — you can do that with
        squares by sliding one row along. The tile must make repetition <em>impossible</em>, in every
        arrangement, of which there are infinitely many.
      </p>
    </div>
  );
}
