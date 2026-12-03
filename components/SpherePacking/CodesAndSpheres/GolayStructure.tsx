'use client';

import React, { useMemo, useState } from 'react';
import { golayOctads, golayWeightDistribution, support } from '@/lib/sphere-packing/golay';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Golay Structure
// ---------------------------------------------------------------------------
// The 24 coordinates laid out as the 4 × 6 grid of the Miracle Octad Generator,
// so the weight-8 codewords can be looked at one at a time. Two things are on
// display: the weight enumerator 1 + 759x⁸ + 2576x¹² + 759x¹⁶ + x²⁴, which no
// other code has, and the Steiner property — pick any five of the 24 positions
// and exactly one of the 759 octads contains all five. Not at least one, not on
// average one. Exactly one, every time.
// ---------------------------------------------------------------------------

const ROWS = 4;
const COLS = 6;

/** MOG layout: coordinates run down each column of four before moving right. */
function coordinateAt(row: number, col: number): number {
  return col * ROWS + row;
}

const CELLS: { row: number; col: number; index: number }[] = [];
for (let row = 0; row < ROWS; row++) {
  for (let col = 0; col < COLS; col++) {
    CELLS.push({ row, col, index: coordinateAt(row, col) });
  }
}

type Mode = 'browse' | 'steiner';

const WEIGHT_LABELS: Record<number, string> = {
  0: 'the all-zero word',
  8: 'octads',
  12: 'dodecads',
  16: 'complements of octads',
  24: 'the all-one word',
};

export function GolayStructure() {
  const octads = useMemo(() => golayOctads(), []);
  const weights = useMemo(() => {
    const dist = golayWeightDistribution();
    return [...dist.entries()].sort((a, b) => a[0] - b[0]);
  }, []);
  const maxWeightCount = Math.max(...weights.map(([, count]) => count));

  const [mode, setMode] = useState<Mode>('browse');
  const [octadIndex, setOctadIndex] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);

  const browsed = octads[octadIndex];

  const pickedMask = picked.reduce((m, i) => m | (1 << i), 0);
  const matches = useMemo(
    () => (picked.length === 5 ? octads.filter((o) => (o & pickedMask) === pickedMask) : []),
    [octads, picked.length, pickedMask],
  );
  const steinerOctad = matches.length === 1 ? matches[0] : null;
  const completion = steinerOctad === null ? 0 : steinerOctad & ~pickedMask;

  const togglePick = (index: number) => {
    setPicked((current) => {
      if (current.includes(index)) return current.filter((i) => i !== index);
      if (current.length >= 5) return current;
      return [...current, index];
    });
  };

  const highlighted = mode === 'browse' ? browsed : pickedMask | completion;

  const cellClass = (index: number): string => {
    if (mode === 'browse') {
      return (browsed >> index) & 1
        ? 'bg-primary text-primary-foreground border-violet-400'
        : 'bg-secondary text-gray-400 dark:text-gray-600 border-border';
    }
    if (picked.includes(index)) {
      return 'bg-primary text-primary-foreground border-violet-400';
    }
    if ((completion >> index) & 1) {
      return 'bg-amber-400 text-amber-950 border-amber-300';
    }
    return 'bg-secondary text-gray-500 dark:text-gray-500 border-border hover:bg-violet-100 dark:hover:bg-violet-900/40';
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border bg-muted/50">
        <ToggleButton
          pressed={mode === 'browse'}
          onPressedChange={() => setMode('browse')}
          size="default"
        >
          Walk the 759 octads
        </ToggleButton>
        <ToggleButton
          pressed={mode === 'steiner'}
          onPressedChange={() => setMode('steiner')}
          size="default"
        >
          Pick any 5 positions
        </ToggleButton>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2">
        <div className="p-4 border-b lg:border-b-0 lg:border-r border-border">
          <div className="grid grid-cols-6 gap-1.5 max-w-sm mx-auto">
            {CELLS.map(({ index }) => (
              <button
                key={index}
                type="button"
                disabled={mode === 'browse'}
                onClick={() => togglePick(index)}
                className={`aspect-square rounded-md border font-mono text-[11px] sm:text-xs flex items-center justify-center transition-colors ${cellClass(index)} ${
                  mode === 'browse' ? 'cursor-default' : 'cursor-pointer'
                }`}
                aria-label={`Coordinate ${index}`}
                aria-pressed={mode === 'steiner' ? picked.includes(index) : undefined}
              >
                {index}
              </button>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            The 24 coordinates in the 4 × 6 arrangement Curtis called the Miracle
            Octad Generator — the layout in which the code&rsquo;s symmetries
            become visible.
          </p>
          <p className="mt-2 text-center font-mono text-[11px] text-muted-foreground break-all">
            {Array.from({ length: 24 }, (_, i) => ((highlighted >> i) & 1 ? '1' : '0')).join('')}
          </p>
        </div>

        <div className="p-4 space-y-4">
          {mode === 'browse' ? (
            <>
              <div className="flex items-center gap-2">
                <ActionButton
                  onClick={() => setOctadIndex((i) => (i + octads.length - 1) % octads.length)}
                >
                  Previous
                </ActionButton>
                <ActionButton primary onClick={() => setOctadIndex((i) => (i + 1) % octads.length)}>
                  Next octad
                </ActionButton>
                <ActionButton
                  onClick={() => setOctadIndex(Math.floor(Math.random() * octads.length))}
                >
                  Random
                </ActionButton>
                <span className="ml-auto font-mono text-xs text-muted-foreground">
                  {octadIndex + 1} / {octads.length}
                </span>
              </div>
              <RangeInput
                min={0}
                max={octads.length - 1}
                value={octadIndex}
                onChange={(e) => setOctadIndex(Number(e.target.value))}
                className="w-full"
                aria-label="Octad index"
              />
              <p className="text-xs text-foreground/80">
                Support:{' '}
                <span className="font-mono text-module">
                  {support(browsed).join(', ')}
                </span>
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Every octad is a codeword of weight exactly 8, and any two of
                them meet in 0, 2 or 4 places — never in 1, 3, 5 or 6. That
                rigidity is what forces the minimum distance up to 8: the
                difference of two octads is another codeword, and it cannot be
                light.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-foreground">
                Chosen: {picked.length} / 5
                {picked.length > 0 && (
                  <ActionButton onClick={() => setPicked([])} className="ml-3">
                    Clear
                  </ActionButton>
                )}
                <ActionButton
                  primary
                  onClick={() => {
                    const pool = Array.from({ length: 24 }, (_, i) => i);
                    for (let i = 23; i > 0; i--) {
                      const j = Math.floor(Math.random() * (i + 1));
                      [pool[i], pool[j]] = [pool[j], pool[i]];
                    }
                    setPicked(pool.slice(0, 5).sort((a, b) => a - b));
                  }}
                  className="ml-2"
                >
                  Random 5
                </ActionButton>
              </p>

              {picked.length < 5 ? (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Click cells in the grid until five are chosen. There are 42,504
                  ways to choose five of the 24 positions, and the code is about
                  to answer every one of them the same way.
                </p>
              ) : steinerOctad !== null ? (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    Exactly one octad contains all five.
                  </p>
                  <p className="text-xs text-foreground/80">
                    Your five:{' '}
                    <span className="font-mono text-module">
                      {[...picked].sort((a, b) => a - b).join(', ')}
                    </span>
                    <br />
                    Completed by:{' '}
                    <span className="font-mono text-amber-600 dark:text-amber-400">
                      {support(completion).join(', ')}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Five points determine the other three, with no freedom left
                    over. This is the Steiner system S(5, 8, 24), and the
                    bookkeeping is exact: 759 octads × 56 five-subsets each =
                    42,504 = the number of five-subsets of 24 points. Every
                    five-set is used once and none is used twice.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-rose-600 dark:text-rose-400">
                  {matches.length} octads found — which would mean the code is
                  broken.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          The weight enumerator
        </h4>
        <div className="space-y-1.5">
          {weights.map(([weight, count]) => (
            <div key={weight} className="flex items-center gap-3">
              <span className="w-16 shrink-0 text-right font-mono text-xs text-muted-foreground">
                weight {weight}
              </span>
              <div className="flex-1 h-4 rounded-sm bg-gray-200 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full bg-violet-500 dark:bg-violet-400"
                  style={{ width: `${Math.max(1.5, (Math.sqrt(count) / Math.sqrt(maxWeightCount)) * 100)}%` }}
                />
              </div>
              <span className="w-32 shrink-0 font-mono text-xs text-foreground/80">
                {count.toLocaleString()}
                <span className="ml-2 text-muted-foreground font-sans">
                  {WEIGHT_LABELS[weight]}
                </span>
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
          Bars are drawn on a square-root scale so the two lonely words at
          weights 0 and 24 stay visible. Note what is missing: there is no
          codeword of weight 1 through 7, none of weight 9, 10 or 11. Every
          weight is a multiple of four — the code is doubly even — and that
          empty band below 8 is the elbow room the spheres need.
        </p>
      </div>
    </div>
  );
}
