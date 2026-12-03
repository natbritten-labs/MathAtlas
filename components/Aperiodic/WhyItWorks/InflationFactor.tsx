'use client';

/**
 * Where phi to the fourth comes from, twice.
 *
 * Once from the substitution matrix, by applying it to a population of tiles and
 * watching the total multiply by the same factor every step. Once from the
 * geometry, by building the patch and counting the tiles that are actually
 * there. The two agree on the growth rate and disagree on the totals, and the
 * disagreement is not an error — the matrix allocates a bisected P or F as half
 * a tile to each of its two owners, while the patch has to emit whole tiles,
 * since the other half's owner may lie outside the patch entirely.
 */

import React, { useMemo, useState } from 'react';

import { buildPatch } from '@/lib/aperiodic/hierarchy';
import { METATILES, type Metatile } from '@/lib/aperiodic/metatiles';
import {
  GOLDEN_RATIO,
  INFLATION_EIGENVALUE,
  SUBSTITUTION,
  inflationEigenvalue,
  substituteRepeatedly,
  totalMetatiles,
  type MetatileCounts,
} from '@/lib/aperiodic/substitution';
import { ToggleButton } from '@/components/shared/DemoControls';

/** Building past this takes long enough for the reader to notice. */
const MAX_GENERATION = 5;

function seedCounts(seed: Metatile): MetatileCounts {
  return {
    H: seed === 'H' ? 1 : 0,
    T: seed === 'T' ? 1 : 0,
    P: seed === 'P' ? 1 : 0,
    F: seed === 'F' ? 1 : 0,
  };
}

export function InflationFactor() {
  const [seed, setSeed] = useState<Metatile>('H');

  const rows = useMemo(() => {
    const out: {
      generation: number;
      matrix: number;
      tiles: number;
      ratio: number | null;
      counts: MetatileCounts;
    }[] = [];
    for (let generation = 0; generation <= MAX_GENERATION; generation++) {
      const counts = substituteRepeatedly(seedCounts(seed), generation);
      const tiles = buildPatch(seed, generation).tileCount;
      out.push({
        generation,
        matrix: totalMetatiles(counts),
        tiles,
        ratio: generation > 0 ? tiles / out[generation - 1].tiles : null,
        counts,
      });
    }
    return out;
  }, [seed]);

  const measured = useMemo(() => inflationEigenvalue(), []);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">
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

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-1 pr-3">gen</th>
              {METATILES.map((type) => (
                <th key={type} className="py-1 pr-3 font-mono">
                  {type}
                </th>
              ))}
              <th className="py-1 pr-3">matrix total</th>
              <th className="py-1 pr-3">tiles in the patch</th>
              <th className="py-1">growth</th>
            </tr>
          </thead>
          <tbody className="font-mono text-xs text-foreground">
            {rows.map((row) => (
              <tr key={row.generation} className="border-t border-gray-100 dark:border-gray-700">
                <td className="py-1.5 pr-3">{row.generation}</td>
                {METATILES.map((type) => (
                  <td key={type} className="py-1.5 pr-3">
                    {row.counts[type].toLocaleString()}
                  </td>
                ))}
                <td className="py-1.5 pr-3">{row.matrix.toLocaleString()}</td>
                <td className="py-1.5 pr-3 text-module">
                  {row.tiles.toLocaleString()}
                </td>
                <td className="py-1.5">{row.ratio === null ? '—' : row.ratio.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-primary/10 p-3">
        <Figure value={INFLATION_EIGENVALUE.toFixed(9)} label="φ⁴, the inflation eigenvalue" />
        <Figure value={measured.toFixed(9)} label="the same, by power iteration on the matrix" />
        <Figure
          value={(GOLDEN_RATIO ** 2).toFixed(9)}
          label="φ², the factor lengths grow by"
        />
      </div>

      <div className="text-xs text-muted-foreground space-y-2">
        <p>
          The matrix is{' '}
          <span className="font-mono">
            {METATILES.map(
              (from) => `${from} → ${METATILES.map((to) => `${SUBSTITUTION[from][to]}${to}`).filter((s) => !s.startsWith('0')).join(' + ')}`,
            ).join('; ')}
          </span>
          . Its characteristic polynomial factors as λ(λ − 1)(λ² − 7λ + 1), whose largest root is
          (7 + 3√5)/2 — which is φ⁴ exactly.
        </p>
        <p>
          The half-tiles are the paper&rsquo;s own accounting, not a convenience: a P or an F
          straddles two supertiles and each owns half of it. That is why the matrix total is
          fractional and why the patch, which must emit whole tiles, holds roughly twice as many.
          Both grow by the same factor, and it is the factor that matters.
        </p>
      </div>
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-base font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
