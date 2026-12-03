'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useChunkedLoop } from '../shared/canvas';
import { reportFor, type Status } from './data';

/**
 * The tiles 1 … 60 (and 157), coloured by what is known: a triangle found, proved not congruent by
 * Tunnell's counts, or predicted congruent by the conjecture with no small triangle found. The
 * statuses are computed a few per frame, so a larger search size fills in visibly.
 */

const TILES = [...Array.from({ length: 60 }, (_, i) => i + 1), 157];

const STYLE: Record<Status, string> = {
  found: 'border-sky-500/60 bg-sky-500/20 text-sky-800 dark:text-sky-200',
  'not-congruent': 'border-slate-500/30 bg-slate-500/10 text-slate-500 dark:text-slate-400',
  predicted: 'border-amber-500/70 bg-amber-500/25 text-amber-900 dark:text-amber-100',
};

const NAME: Record<Status, string> = {
  found: 'triangle found',
  'not-congruent': 'proved not congruent',
  predicted: 'predicted congruent, no small triangle found',
};

export function NumberStrip({ limit, selected, onSelect }: { limit: number; selected: number; onSelect: (n: number) => void }) {
  const [state, setState] = useState<{ limit: number; statuses: Record<number, Status> }>({ limit, statuses: {} });
  const [running, setRunning] = useState(true);
  const cursor = useRef(0);

  useEffect(() => {
    cursor.current = 0;
    setState({ limit, statuses: {} });
    setRunning(true);
  }, [limit]);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const added: Record<number, Status> = {};
      while (cursor.current < TILES.length && performance.now() - start < budgetMs) {
        const m = TILES[cursor.current++];
        added[m] = reportFor(m, limit).status;
      }
      setState((old) => (old.limit === limit ? { limit, statuses: { ...old.statuses, ...added } } : old));
      return cursor.current < TILES.length;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const statuses = state.limit === limit ? state.statuses : {};
  const counts = { found: 0, 'not-congruent': 0, predicted: 0 };
  for (const m of TILES) if (m <= 60 && statuses[m]) counts[statuses[m]]++;
  const done = TILES.every((m) => statuses[m]);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-10 gap-1 sm:grid-cols-[repeat(15,minmax(0,1fr))]">
        {TILES.map((m) => {
          const st = statuses[m];
          return (
            <button
              key={m}
              type="button"
              onClick={() => onSelect(m)}
              title={st ? `${m}: ${NAME[st]}` : `${m}: checking`}
              aria-label={st ? `${m}: ${NAME[st]}` : `${m}: checking`}
              aria-pressed={selected === m}
              className={cn(
                'rounded border py-1 text-center font-mono text-xs tabular-nums transition-colors',
                st ? STYLE[st] : 'border-border bg-muted/40 text-muted-foreground',
                selected === m && 'ring-2 ring-amber-400 ring-offset-1 ring-offset-background',
                m === 157 && 'col-span-2',
              )}
            >
              {m}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        {done ? 'Of 1 to 60: ' : 'Checking… so far, of 1 to 60: '}
        <span className="text-sky-700 dark:text-sky-300">{counts.found} with a triangle found</span>,{' '}
        <span>{counts['not-congruent']} proved not congruent</span>,{' '}
        <span className="text-amber-700 dark:text-amber-300">{counts.predicted} predicted congruent with no small triangle found</span>.
        Tap a tile to choose it.
      </p>
    </div>
  );
}
