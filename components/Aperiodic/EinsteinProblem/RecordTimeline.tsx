'use client';

/**
 * Sixty-two years of the record coming down.
 *
 * The tile counts are as published. Two of the entries need their caveats
 * printed next to them rather than buried, because a bare number would be
 * misleading: Berger's 20,426 was reduced by Berger himself soon after, and the
 * Socolar-Taylor tile is a single tile only if you accept either a matching rule
 * or a disconnected shape. Those caveats are the whole reason the problem stayed
 * open after 2010.
 */

import React, { useState } from 'react';

interface Entry {
  year: number;
  who: string;
  tiles: number | null;
  label: string;
  note: string;
  caveat?: string;
}

const RECORD: Entry[] = [
  {
    year: 1961,
    who: 'Hao Wang',
    tiles: null,
    label: 'the question',
    note: 'Wang introduced tiles with coloured edges and conjectured that any set able to tile the plane could also tile it periodically. If true, whether a set tiles would be decidable.',
  },
  {
    year: 1964,
    who: 'Robert Berger',
    tiles: 20426,
    label: 'the first aperiodic set',
    note: "Berger, Wang's student, disproved the conjecture and with it the decidability. His construction encodes a Turing machine into the tiles.",
    caveat: 'Berger reduced his own set to 104 tiles shortly afterwards.',
  },
  {
    year: 1968,
    who: 'Donald Knuth',
    tiles: 92,
    label: 'a tidier encoding',
    note: 'A smaller Wang set along the same lines, published in the first volume of The Art of Computer Programming.',
  },
  {
    year: 1971,
    who: 'Raphael Robinson',
    tiles: 6,
    label: 'shapes, not colours',
    note: 'Six square-ish tiles with bumps and notches, so that the matching rule is built into the shape and no decoration is needed. A large drop, and the first set anyone could draw on one page.',
  },
  {
    year: 1974,
    who: 'Roger Penrose',
    tiles: 2,
    label: 'two',
    note: 'Penrose found a set of six, then reduced it to two: the kite and dart, and equivalently the two rhombi. The tiles need matching rules, which can be replaced by bumps and notches.',
  },
  {
    year: 1977,
    who: 'Robert Ammann',
    tiles: 2,
    label: 'two again, differently',
    note: 'Ammann found several further two-tile sets, including one with eightfold rather than fivefold order — evidence that two was not a fluke of the pentagon.',
  },
  {
    year: 2010,
    who: 'Socolar and Taylor',
    tiles: 1,
    label: 'one, with an asterisk',
    note: 'A single hexagonal tile that forces aperiodicity — but only with matching rules on its decorations. Making the rules geometric turns it into a disconnected shape in the plane, or a connected one in three dimensions.',
    caveat: 'Not an einstein under the usual reading: a tile has to be a connected region, undecorated.',
  },
  {
    year: 2015,
    who: 'Jeandel and Rao',
    tiles: 11,
    label: 'the Wang record settled',
    note: 'Eleven Wang tiles, and a computer-assisted proof that ten is impossible. The Wang branch of the problem is finished.',
  },
  {
    year: 2023,
    who: 'Smith, Myers, Kaplan, Goodman-Strauss',
    tiles: 1,
    label: 'the hat',
    note: 'One connected polygon, no decorations, no matching rules. David Smith found it with cut-out cardboard in November 2022; the proof appeared in March 2023.',
    caveat: 'A hat tiling uses both the tile and its mirror image.',
  },
  {
    year: 2023,
    who: 'the same four',
    tiles: 1,
    label: 'the spectre',
    note: 'Two months later, a tile that tiles aperiodically without ever needing its reflection — closing the last objection anyone had raised to the hat.',
  },
];

const MAX_LOG = Math.log10(20426);

export function RecordTimeline() {
  const [selected, setSelected] = useState(RECORD.length - 2);
  const entry = RECORD[selected];

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="space-y-1.5">
        {RECORD.map((row, i) => {
          const width = row.tiles === null ? 0 : (Math.log10(row.tiles) / MAX_LOG) * 100;
          return (
            <button
              key={`${row.year}-${row.label}`}
              type="button"
              onClick={() => setSelected(i)}
              className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left transition-colors ${
                selected === i ? 'bg-primary/10' : 'hover:bg-muted/50'
              }`}
            >
              <span className="w-10 shrink-0 font-mono text-[11px] text-muted-foreground">
                {row.year}
              </span>
              <span className="relative h-4 flex-1 overflow-hidden rounded bg-gray-100 dark:bg-gray-900">
                <span
                  className="absolute left-0 top-0 h-full rounded"
                  style={{
                    width: `${Math.max(width, row.tiles === null ? 0 : 1.5).toFixed(3)}%`,
                    backgroundColor: row.caveat ? '#a16207' : '#f59e0b',
                    opacity: selected === i ? 1 : 0.55,
                  }}
                />
              </span>
              <span className="w-16 shrink-0 text-right font-mono text-[11px] text-foreground">
                {row.tiles === null ? '—' : row.tiles.toLocaleString()}
              </span>
              <span className="hidden w-40 shrink-0 truncate text-[11px] text-muted-foreground sm:block">
                {row.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-muted/50 p-3">
        <div className="text-sm font-semibold text-foreground">
          {entry.year} · {entry.who}
          {entry.tiles !== null && (
            <span className="ml-2 font-mono text-module">
              {entry.tiles.toLocaleString()} tile{entry.tiles === 1 ? '' : 's'}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-foreground/80">{entry.note}</p>
        {entry.caveat && (
          <p className="mt-2 text-xs text-module">
            <strong>Caveat:</strong> {entry.caveat}
          </p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        The bars are logarithmic, or the last sixty years would be invisible next to the first. Note
        how the interesting part of the story is not the drop from twenty thousand to six — that took
        seven years — but the forty-nine years spent stuck at two.
      </p>
    </div>
  );
}
