'use client';

/**
 * The census that turns the edge labels from decoration into a rule.
 *
 * Walk a patch, split every tile's boundary into unit lattice steps, and for
 * each step that has a tile on both sides, record the pair of labels that meet
 * there. If the labels were merely annotation the pairs would be a mess. They
 * are not: across every patch, at every size, from every seed, a label meets
 * only its own kind and the mismatch count is zero.
 */

import React, { useMemo, useState } from 'react';

import { buildPatch } from '@/lib/aperiodic/hierarchy';
import { METATILES, type EdgeLabel, type Metatile } from '@/lib/aperiodic/metatiles';
import { edgeCensus } from '@/lib/aperiodic/matching';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const LABEL_COLOURS: Record<EdgeLabel, string> = {
  A: '#ef4444',
  B: '#3b82f6',
  X: '#22c55e',
  F: '#ec4899',
  L: '#cbd5e1',
};

const MAX_GENERATION = 4;

export function EdgeMatchCensus() {
  const [seed, setSeed] = useState<Metatile>('H');
  const [generation, setGeneration] = useState(3);

  const census = useMemo(
    () => edgeCensus(buildPatch(seed, generation)),
    [seed, generation],
  );

  const largest = census.pairs[0]?.count ?? 1;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            seed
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
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          size
          <RangeInput
            min={1}
            max={MAX_GENERATION}
            value={generation}
            onChange={(event) => setGeneration(Number(event.target.value))}
            className="w-24"
          />
          <span className="w-3 font-mono text-foreground">{generation}</span>
        </label>
      </div>

      <div className="space-y-2">
        {census.pairs.map((pair) => (
          <div key={pair.labels.join('-')} className="flex items-center gap-3">
            <span className="flex w-14 items-center gap-1 font-mono text-xs text-foreground">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: LABEL_COLOURS[pair.labels[0]] }}
              />
              {pair.labels[0]}–{pair.labels[1]}
            </span>
            <div className="h-4 flex-1 overflow-hidden rounded bg-gray-100 dark:bg-gray-900">
              <div
                className="h-full"
                style={{
                  width: `${((pair.count / largest) * 100).toFixed(3)}%`,
                  backgroundColor: LABEL_COLOURS[pair.labels[0]],
                  opacity: 0.8,
                }}
              />
            </div>
            <span className="w-16 text-right font-mono text-xs text-foreground">
              {pair.count.toLocaleString()}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat value={census.internal.toLocaleString()} label="shared segments" />
        <Stat value={census.boundary.toLocaleString()} label="segments on the rim" />
        <Stat value={String(census.pairs.length)} label="distinct label pairings" />
        <Stat
          value={census.mismatched.toLocaleString()}
          label="segments where the labels disagree"
        />
      </div>

      <div
        className={`rounded-lg p-3 text-sm ${
          census.mismatched === 0
            ? 'bg-lime-50 dark:bg-lime-900/20 text-lime-800 dark:text-lime-200'
            : 'bg-rose-50 dark:bg-rose-900/20 text-rose-800 dark:text-rose-200'
        }`}
      >
        {census.mismatched === 0 ? (
          <>
            <strong>Every shared segment matches.</strong> Across{' '}
            {census.internal.toLocaleString()} segments there are only{' '}
            {census.pairs.length} pairings, and each one puts a label against itself. The labels are
            a matching rule.
          </>
        ) : (
          <>
            <strong>{census.mismatched} segments disagree.</strong> The labels would not be a
            matching rule.
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        The census is taken one unit lattice step at a time rather than one labelled edge at a time,
        because two neighbouring tiles need not split a shared side the same way. Nothing about this
        is a tolerance: a segment is shared when the same two integer endpoints are walked in
        opposite directions, and that is either true or it is not.
      </p>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
