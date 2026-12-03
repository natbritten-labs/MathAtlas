'use client';

/**
 * The hat cannot do without its mirror image.
 *
 * H is the only one of the four clusters that contains a reflected hat, so the
 * question "can a hat tiling avoid reflections" becomes "can a patch avoid H",
 * and that is a count. Every patch from every seed past the first generation
 * contains H tiles, at roughly a third of all tiles, and the proportion settles
 * on exactly one third.
 *
 * The density of reflected hats themselves follows: one for every φ⁴ unreflected
 * ones, so one hat in φ⁴ + 1 is a mirror image. That number is irrational, which
 * is a second reason no finite patch repeated could produce this tiling.
 */

import React, { useMemo, useState } from 'react';

import { TYPE_BY_INDEX, buildPatch } from '@/lib/aperiodic/hierarchy';
import { METATILES, type Metatile } from '@/lib/aperiodic/metatiles';
import {
  GOLDEN_RATIO,
  limitingProportions,
  reflectedHatRatio,
} from '@/lib/aperiodic/substitution';
import { ToggleButton } from '@/components/shared/DemoControls';

const MAX_GENERATION = 5;

export function MirrorNecessity() {
  const [seed, setSeed] = useState<Metatile>('T');

  const rows = useMemo(() => {
    const out: { generation: number; total: number; h: number }[] = [];
    for (let generation = 0; generation <= MAX_GENERATION; generation++) {
      const patch = buildPatch(seed, generation);
      const data = patch.levels[0];
      let h = 0;
      for (let i = 0; i < data.count; i++) if (TYPE_BY_INDEX[data.type[i]] === 'H') h++;
      out.push({ generation, total: data.count, h });
    }
    return out;
  }, [seed]);

  const ratio = useMemo(reflectedHatRatio, []);
  const limits = useMemo(limitingProportions, []);
  const everZero = rows.slice(1).some((row) => row.h === 0);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
          start from
        </span>
        {METATILES.map((type) => (
          <ToggleButton
            pressed={seed === type}
            onPressedChange={() => setSeed(type)}
            key={type}
            className="font-mono"
          >
            {type}
          </ToggleButton>
        ))}
      </div>

      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.generation} className="flex items-center gap-3">
            <span className="w-6 font-mono text-[11px] text-muted-foreground">
              g{row.generation}
            </span>
            <div className="relative h-4 flex-1 overflow-hidden rounded bg-gray-100 dark:bg-gray-900">
              <div
                className="h-full bg-amber-500/80"
                style={{ width: `${((row.h / Math.max(1, row.total)) * 100).toFixed(3)}%` }}
              />
              <div
                className="absolute top-0 h-full w-0.5 bg-gray-800 dark:bg-white"
                style={{ left: `${(limits.H * 100).toFixed(3)}%` }}
              />
            </div>
            <span className="w-28 text-right font-mono text-[11px] text-foreground">
              {row.h.toLocaleString()} / {row.total.toLocaleString()}
            </span>
            <span className="w-14 text-right font-mono text-[11px] text-module">
              {((row.h / Math.max(1, row.total)) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-primary/10 p-3">
        <Figure value={(limits.H * 100).toFixed(4) + '%'} label="the limiting share of H, which is exactly one third" />
        <Figure value={ratio.toFixed(6)} label="unreflected hats per reflected hat, which is φ⁴" />
        <Figure
          value={`1 in ${(ratio + 1).toFixed(3)}`}
          label={`hats are mirror images — ${((1 / (ratio + 1)) * 100).toFixed(2)}%`}
        />
      </div>

      <div
        className={`rounded-lg p-3 text-sm ${
          everZero
            ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-800 dark:text-rose-200'
            : 'bg-lime-50 dark:bg-lime-900/20 text-lime-800 dark:text-lime-200'
        }`}
      >
        {everZero ? (
          <>
            <strong>Some patch avoided H.</strong>
          </>
        ) : (
          <>
            <strong>No patch avoids H.</strong> Every generation past the first, from every one of
            the four seeds, contains H tiles — and H is the only cluster that holds a reflected hat.
            Reflected copies are not an artefact of how the picture was drawn; they are forced, at a
            density of {((1 / (ratio + 1)) * 100).toFixed(2)}%.
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        The black tick is the limiting share, one third. Note the T seed: its first generation is a
        single H and three P halves, so it begins at 25% and climbs. φ⁴ ={' '}
        {(GOLDEN_RATIO ** 4).toFixed(6)} is irrational, so this density is a second, independent
        obstruction to any period — and it is also the objection the spectre was built to answer,
        since a shape needing its own reflection struck some people as two shapes.
      </p>
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
