'use client';

import React, { useMemo, useState } from 'react';
import {
  logUnitBallVolume,
  PEAK_BALL_VOLUME_DIMENSION,
} from '@/lib/sphere-packing/highdim';
import {
  PACKING_RECORDS,
  KISSING_RECORDS,
  type PackingRecord,
  type KissingRecord,
} from '@/lib/sphere-packing/constants';
import { formatFromLog10, formatPercentFromLog10 } from './format';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Dimension Dial
// ---------------------------------------------------------------------------
// One slider, one panel: everything the record books have to say about a given
// dimension. Volumes come from the log-space helpers; densities and kissing
// numbers come from the tables, with a hard visual line between what is proven
// and what is merely the best anyone has managed.
// ---------------------------------------------------------------------------

const N_MIN = 1;
const N_MAX = 48;

const packingByDimension = new Map<number, PackingRecord>(
  PACKING_RECORDS.map((r) => [r.dimension, r]),
);
const kissingByDimension = new Map<number, KissingRecord>(
  KISSING_RECORDS.map((r) => [r.dimension, r]),
);

type Tier = 'solved' | 'tabulated' | 'open';

function tierOf(n: number): Tier {
  const record = packingByDimension.get(n);
  if (record?.proven) return 'solved';
  if (record) return 'tabulated';
  return 'open';
}

const TIER_STRIP: Record<Tier, string> = {
  solved: 'bg-emerald-500/80 hover:bg-emerald-400',
  tabulated: 'bg-violet-500/70 hover:bg-violet-400',
  open: 'bg-gray-300 dark:bg-gray-700 hover:bg-gray-400 dark:hover:bg-gray-600',
};

const TIER_BADGE: Record<Tier, { label: string; className: string }> = {
  solved: {
    label: 'Solved',
    className: 'bg-emerald-600 text-white',
  },
  tabulated: {
    label: 'Best known',
    className: 'bg-primary text-primary-foreground',
  },
  open: {
    label: 'Open',
    className: 'bg-gray-500 text-white',
  },
};

export function DimensionDial() {
  const [n, setN] = useState(8);

  const dimensions = useMemo(
    () => Array.from({ length: N_MAX - N_MIN + 1 }, (_, i) => i + N_MIN),
    [],
  );

  const logVolume = logUnitBallVolume(n) / Math.LN10;
  const logRatio = logVolume - (n * Math.LN2) / Math.LN10;

  const packing = packingByDimension.get(n);
  const kissing = kissingByDimension.get(n);
  const tier = tierOf(n);
  const badge = TIER_BADGE[tier];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20">
        <div className="flex items-baseline gap-3">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Dimension
          </span>
          <span className="font-mono text-3xl font-semibold text-module">
            {n}
          </span>
        </div>
        <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      <div className="p-4 space-y-4">
        <div>
          <RangeInput
            min={N_MIN}
            max={N_MAX}
            step={1}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-full"
            aria-label="Dimension"
          />
          <div
            className="mt-2 grid gap-1"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(22px, 1fr))' }}
          >
            {dimensions.map((d) => (
              <button
                key={d}
                onClick={() => setN(d)}
                title={`Dimension ${d}`}
                aria-label={`Dimension ${d}`}
                className={`h-5 rounded-sm text-[9px] font-mono leading-5 text-center transition-colors ${
                  TIER_STRIP[tierOf(d)]
                } ${
                  d === n
                    ? 'ring-2 ring-violet-600 dark:ring-violet-300 text-white'
                    : 'text-white/70 dark:text-white/60'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-sm bg-emerald-500/80" />
              proven optimal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-sm bg-violet-500/70" />
              best known packing tabulated
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-sm bg-gray-300 dark:bg-gray-700" />
              no record on file
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Geometry */}
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Geometry of the unit ball
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm text-foreground/80">
                Volume V<sub>{n}</sub>
              </span>
              <span className="font-mono text-base text-module">
                {formatFromLog10(logVolume, 4)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm text-foreground/80">Share of its cube</span>
              <span className="font-mono text-base text-cyan-600 dark:text-cyan-400">
                {formatPercentFromLog10(logRatio)}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              {n < PEAK_BALL_VOLUME_DIMENSION
                ? 'Still climbing toward the maximum at dimension 5.'
                : n === PEAK_BALL_VOLUME_DIMENSION
                  ? 'The largest the unit ball ever gets: 8π²/15 ≈ 5.264.'
                  : `Past the peak at dimension 5 — the ball has shed a factor of ${formatFromLog10(
                      logUnitBallVolume(PEAK_BALL_VOLUME_DIMENSION) / Math.LN10 - logVolume,
                      3,
                    )} since then.`}
            </p>
          </div>

          {/* Packing density */}
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Densest packing
            </div>
            {packing ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm text-foreground/80">Density</span>
                  <span
                    className={`font-mono text-base ${
                      packing.proven
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-module'
                    }`}
                  >
                    {(packing.density * 100).toFixed(4)}%
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm text-foreground/80">Arrangement</span>
                  <span className="font-mono text-sm text-foreground text-right">
                    {packing.packing}
                  </span>
                </div>
                {packing.formula && (
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm text-foreground/80">Closed form</span>
                    <span className="font-mono text-sm text-foreground">
                      {packing.formula}
                    </span>
                  </div>
                )}
                <p className="text-xs text-gray-500">
                  {packing.proven
                    ? `Proven optimal — ${packing.provenBy}. No packing in this dimension can do better.`
                    : 'Best known only. Nobody has found anything denser, and nobody has proved that nothing is.'}
                </p>
              </>
            ) : (
              <>
                <div className="font-mono text-base text-muted-foreground">unknown</div>
                <p className="text-xs text-gray-500">
                  Unknown — best known construction only. No record is tabulated here: the
                  densest arrangement anyone has built in dimension {n} comes from a particular
                  lattice or code, and even it carries no proof of optimality.
                </p>
              </>
            )}
          </div>

          {/* Kissing number */}
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Kissing number
            </div>
            {kissing ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm text-foreground/80">
                    {kissing.proven ? 'Exact value' : 'Known range'}
                  </span>
                  <span
                    className={`font-mono text-base ${
                      kissing.proven
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {kissing.proven
                      ? kissing.lower.toLocaleString()
                      : `${kissing.lower.toLocaleString()} – ${kissing.upper.toLocaleString()}`}
                  </span>
                </div>
                {kissing.arrangement && (
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm text-foreground/80">From</span>
                    <span className="font-mono text-sm text-foreground text-right">
                      {kissing.arrangement}
                    </span>
                  </div>
                )}
                <p className="text-xs text-gray-500">
                  {kissing.note
                    ? kissing.note
                    : kissing.proven
                      ? 'Construction and proof meet exactly.'
                      : 'A construction from below, a proof from above, and a stubborn gap in between.'}
                </p>
              </>
            ) : (
              <>
                <div className="font-mono text-base text-muted-foreground">unknown</div>
                <p className="text-xs text-gray-500">
                  No tabulated value. Bounds exist for every dimension, but in dimension {n} they
                  are far apart and are improved a few percent at a time.
                </p>
              </>
            )}
          </div>

          {/* Status */}
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              What is actually settled
            </div>
            <p className="text-sm text-foreground/80">
              {tier === 'solved'
                ? `Dimension ${n} is one of the five where the packing problem is finished: 1, 2, 3, 8 and 24. Everywhere else the answer is a construction plus a hope.`
                : tier === 'tabulated'
                  ? `Dimension ${n} has a champion arrangement that has stood unbeaten for decades — and no proof that it wins. It might be optimal. Nobody can say.`
                  : `Dimension ${n} is wide open. Not only is the optimal density unknown, so is the shape of the answer: ordered, disordered, or something nobody has thought of.`}
            </p>
            <p className="text-xs text-gray-500">
              Five dimensions solved out of infinitely many, and every one of the five is 3 or below
              or else was cracked in a single year, 2016.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 8, 12, 16, 24, 48].map((d) => (
            <ToggleButton
              pressed={n === d}
              onPressedChange={() => setN(d)}
              key={d}
              className="font-mono"
            >
              n = {d}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
