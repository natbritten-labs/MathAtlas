'use client';

import React, { useState, useMemo } from 'react';
import { sampleDensities, ROGERS_CIRCLE_DENSITY } from '@/lib/sphere-packing/ellipsoid';
import { makeSeededRandom } from '@/lib/sphere-packing/pour';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * The argument itself, run a few thousand times.
 *
 * Any single growth run is luck. The theorem is about the average — and the
 * average of the random process sits well above the density the deterministic
 * circle gives you. That gap, in dimension n rather than 2, is the factor of n
 * that Klartag's paper wins.
 */

const BIN_COUNT = 44;

export function RandomBeatsDeterministic() {
  const [trials, setTrials] = useState(1500);
  const [seed, setSeed] = useState(1);

  const sample = useMemo(
    () => sampleDensities(trials, makeSeededRandom(seed * 22695477 + 1)),
    [trials, seed],
  );

  const { bins, maxCount } = useMemo(() => {
    const low = ROGERS_CIRCLE_DENSITY;
    const high = HEXAGONAL_DENSITY;
    const counts = new Array(BIN_COUNT).fill(0);
    for (const d of sample.densities) {
      const fraction = (d - low) / (high - low);
      const index = Math.min(BIN_COUNT - 1, Math.max(0, Math.floor(fraction * BIN_COUNT)));
      counts[index]++;
    }
    return { bins: counts, maxCount: Math.max(...counts, 1) };
  }, [sample]);

  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
  const gain = sample.mean / ROGERS_CIRCLE_DENSITY;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-xs text-muted-foreground">Runs</label>
        <RangeInput
          min={200}
          max={4000}
          step={100}
          value={trials}
          onChange={(e) => setTrials(parseInt(e.target.value, 10))}
          className="flex-1 min-w-[140px]"
        />
        <span className="text-xs font-mono text-muted-foreground w-12 text-right">
          {trials}
        </span>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>
          Resample
        </ActionButton>
      </div>

      {/* Histogram */}
      <div className="relative">
        <div className="flex items-end gap-[2px] h-40">
          {bins.map((count, i) => (
            <div
              key={i}
              className="flex-1 bg-violet-500/80 dark:bg-violet-400/80 rounded-t-sm transition-all"
              style={{ height: `${(count / maxCount) * 100}%` }}
              title={`${count} runs`}
            />
          ))}
        </div>

        {/* Reference markers */}
        <div className="relative h-0">
          <div
            className="absolute top-0 h-3 border-l-2 border-gray-400 dark:border-gray-500"
            style={{ left: '0%' }}
          />
          <div
            className="absolute top-0 h-3 border-l-2 border-amber-500"
            style={{ left: '100%' }}
          />
          <div
            className="absolute top-0 h-3 border-l-2 border-cyan-500"
            style={{
              left: `${
                ((sample.mean - ROGERS_CIRCLE_DENSITY) /
                  (HEXAGONAL_DENSITY - ROGERS_CIRCLE_DENSITY)) *
                100
              }%`,
            }}
          />
        </div>

        <div className="flex justify-between text-[10px] text-muted-foreground mt-4">
          <span>
            circle
            <br />
            {pct(ROGERS_CIRCLE_DENSITY)}
          </span>
          <span className="text-amber-600 dark:text-amber-400 text-right">
            hexagonal optimum
            <br />
            {pct(HEXAGONAL_DENSITY)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <div className="text-base font-bold font-mono text-cyan-600 dark:text-cyan-400">
            {pct(sample.mean)}
          </div>
          <div className="text-[10px] text-muted-foreground">mean density</div>
        </div>
        <div>
          <div className="text-base font-bold font-mono text-module">
            {pct(sample.best)}
          </div>
          <div className="text-[10px] text-muted-foreground">best run</div>
        </div>
        <div>
          <div className="text-base font-bold font-mono text-muted-foreground">
            {pct(sample.worst)}
          </div>
          <div className="text-[10px] text-muted-foreground">worst run</div>
        </div>
        <div>
          <div className="text-base font-bold font-mono text-module">
            {gain.toFixed(3)}×
          </div>
          <div className="text-[10px] text-muted-foreground">
            gain over the circle
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Every run lands at or above the deterministic circle, and the worst
        possible outcome <em>is</em> the circle — randomising the growth
        direction cannot lose. In the plane the gain is a modest{' '}
        {gain.toFixed(2)}×. The reason the 2025 paper matters is that in
        dimension <em>n</em> the same mechanism gains a factor proportional to{' '}
        <em>n</em>: roughly a hundredfold in 100 dimensions, and a millionfold
        in a million.
      </p>
    </div>
  );
}
