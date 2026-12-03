'use client';

import React, { useState } from 'react';
import { PACKING_RECORDS } from '@/lib/sphere-packing/constants';
import { unitBallVolume } from '@/lib/sphere-packing/highdim';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * How you climb from a line of beads to E8, one dimension at a time.
 *
 * The laminated lattices are built greedily: take the best you have in
 * dimension n, then stack copies of it in a new direction as tightly as they
 * will go. That recipe alone produces the densest lattice packing in
 * dimensions 1 through 8 — proven optimal among all packings in 1, 2, 3
 * and 8. Higher up it can be beaten — the Coxeter–Todd lattice K₁₂ is
 * denser than Λ₁₂ — but the greedy climb still lands on the Leech lattice
 * at 24.
 */

interface Rung {
  dimension: number;
  name: string;
  note: string;
  /** Center density, the dimension-free way to compare lattices. */
  kissing?: number;
}

const LADDER: Rung[] = [
  { dimension: 1, name: 'Λ₁ = ℤ', note: 'Beads on a string, touching end to end.', kissing: 2 },
  {
    dimension: 2,
    name: 'Λ₂ = A₂',
    note: 'Stack lines of circles into the hollows. The hexagonal packing.',
    kissing: 6,
  },
  {
    dimension: 3,
    name: 'Λ₃ = A₃',
    note: 'Stack hexagonal sheets into the hollows. The grocer’s stack.',
    kissing: 12,
  },
  {
    dimension: 4,
    name: 'Λ₄ = D₄',
    note: 'The 24-cell appears, and with it a kissing number of 24.',
    kissing: 24,
  },
  { dimension: 5, name: 'Λ₅ = D₅', note: 'The checkerboard pattern continues.', kissing: 40 },
  { dimension: 6, name: 'Λ₆ = E₆', note: 'The exceptional family begins.', kissing: 72 },
  { dimension: 7, name: 'Λ₇ = E₇', note: 'One rung below the summit.', kissing: 126 },
  {
    dimension: 8,
    name: 'Λ₈ = E₈',
    note: 'The greedy climb lands on a lattice so symmetric it is its own dual. Proven optimal in 2016.',
    kissing: 240,
  },
  {
    dimension: 12,
    name: 'K₁₂',
    note: 'The Coxeter–Todd lattice — not laminated, and denser than Λ₁₂: here the greedy recipe falls behind.',
    kissing: 756,
  },
  {
    dimension: 16,
    name: 'Λ₁₆ = Barnes–Wall',
    note: 'Built from a different code, and still the best known.',
    kissing: 4320,
  },
  {
    dimension: 24,
    name: 'Λ₂₄ = Leech',
    note: 'The summit. No lattice point has any neighbour closer than 2, and 196,560 sit exactly there.',
    kissing: 196560,
  },
];

export function LaminatedTower() {
  const [selected, setSelected] = useState(8);

  const rung = LADDER.find((r) => r.dimension === selected)!;
  const record = PACKING_RECORDS.find((r) => r.dimension === selected);

  // Center density is density / (volume of the unit ball) — the standard way
  // to compare lattices across dimensions, since raw density falls off a
  // cliff no matter how good the lattice is.
  const centerDensity = record
    ? record.density / unitBallVolume(record.dimension)
    : null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      {/* The ladder */}
      <div className="space-y-1">
        {LADDER.map((r) => {
          const rec = PACKING_RECORDS.find((p) => p.dimension === r.dimension);
          const cd = rec ? rec.density / unitBallVolume(rec.dimension) : 0;
          // Centre densities run from about 0.037 (K12) up to exactly 1
          // (Leech), so log2 spans roughly -4.8 to 0. Mapping that range onto
          // the bar keeps every rung distinguishable.
          // Rounded, because Math.log2 lands on a different last bit in Node
          // than in the browser, and an unrounded width renders as
          // "53.00000000000005%" on the server against "53%" on the client —
          // a hydration mismatch React refuses to patch up.
          const width = Math.max(6, Math.min(100, ((Math.log2(cd) + 5) / 5) * 94 + 6)).toFixed(2);
          const isSelected = r.dimension === selected;
          return (
            <ToggleButton
              pressed={isSelected}
              onPressedChange={() => setSelected(r.dimension)}
              key={r.dimension}
              className="w-full gap-3 text-left"
            >
              <span className="text-[10px] font-mono text-muted-foreground w-6 shrink-0 text-right">
                {r.dimension}
              </span>
              <span
                className={`text-xs font-medium w-32 shrink-0 truncate ${
                  isSelected
                    ? 'text-module'
                    : 'text-foreground/80'
                }`}
              >
                {r.name}
              </span>
              <span className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                <span
                  className={`block h-full rounded-full ${
                    rec?.proven ? 'bg-violet-500' : 'bg-gray-400 dark:bg-gray-500'
                  }`}
                  style={{ width: `${width}%` }}
                />
              </span>
              {rec?.proven && (
                <span className="text-[9px] text-module shrink-0">
                  proven
                </span>
              )}
            </ToggleButton>
          );
        })}
      </div>

      {/* Detail on the selected rung */}
      <div className="rounded-lg bg-muted/50 p-3 space-y-2">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-module">
            {rung.name}
          </span>
          <span className="text-[10px] text-muted-foreground">
            dimension {rung.dimension}
          </span>
        </div>
        <p className="text-xs text-foreground/80">{rung.note}</p>
        <div className="grid grid-cols-3 gap-3 pt-1">
          <div>
            <div className="text-sm font-bold font-mono text-module">
              {record ? `${(record.density * 100).toPrecision(4)}%` : '—'}
            </div>
            <div className="text-[10px] text-muted-foreground">density</div>
          </div>
          <div>
            <div className="text-sm font-bold font-mono text-cyan-600 dark:text-cyan-400">
              {centerDensity ? centerDensity.toFixed(4) : '—'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              centre density
            </div>
          </div>
          <div>
            <div className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">
              {rung.kissing?.toLocaleString() ?? '—'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              kissing number
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        The bars show <em>centre density</em> — the density divided by the volume
        of the unit ball — because raw density collapses toward zero in every
        dimension no matter how good the lattice is, which would make any
        comparison across dimensions meaningless. Note that it does not climb
        steadily: it sags through the middle dimensions, bottoming out around
        K₁₂, and then rises to exactly <span className="font-mono">1</span> at
        the Leech lattice. That the summit lands on a round number is not a
        coincidence — Leech is unimodular, so its fundamental cell has volume 1,
        and its minimum distance is exactly 2.
      </p>
    </div>
  );
}
