'use client';

import React, { useMemo, useState } from 'react';
import { KISSING_RECORDS } from '@/lib/sphere-packing/constants';

// ---------------------------------------------------------------------------
// Kissing Numbers by Dimension
// ---------------------------------------------------------------------------
// Every dimension we know anything about, on one logarithmic axis. The bar is
// what somebody has built; the cap above it is the smallest ceiling anybody has
// proved. Where the two meet, the dimension is solved. Everywhere else there is
// a shaded band of numbers that nobody can rule in or out.
// ---------------------------------------------------------------------------

const W = 760;
const H = 330;
const PAD = { l: 46, r: 16, t: 18, b: 44 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const Y_MIN = 1; // log10 = 0
const Y_MAX = 400000;

const logY = (v: number) => {
  const t = Math.log10(Math.max(v, Y_MIN)) / Math.log10(Y_MAX);
  return PAD.t + (1 - t) * PLOT_H;
};

const GRID = [1, 10, 100, 1000, 10000, 100000];

function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}

export function KissingByDimension() {
  const [active, setActive] = useState<number | null>(2); // dimension 3 by default

  const records = KISSING_RECORDS;
  const bandWidth = PLOT_W / records.length;
  const barWidth = Math.min(30, bandWidth * 0.56);

  const provenCount = useMemo(
    () => records.filter((r) => r.proven).length,
    [records]
  );
  const widestGap = useMemo(() => {
    let best = records[0];
    for (const r of records) {
      if (r.upper / r.lower > best.upper / best.lower) best = r;
    }
    return best;
  }, [records]);

  const detail = active === null ? null : records[active];
  const x = (i: number) => PAD.l + bandWidth * (i + 0.5);

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-xs sm:text-sm font-mono text-muted-foreground">
          What we can build, and what we can prove
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-violet-600 text-violet-50">
          {provenCount} dimensions solved
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ minWidth: 620 }}
          role="img"
          aria-label="Kissing numbers by dimension on a logarithmic scale, showing proven values and the gaps between lower and upper bounds"
        >
          {/* gridlines */}
          {GRID.map((g) => (
            <g key={g}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={logY(g)}
                y2={logY(g)}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-700"
                strokeWidth={1}
              />
              <text
                x={PAD.l - 7}
                y={logY(g) + 3}
                textAnchor="end"
                fontSize="9"
                fill="currentColor"
                className="text-muted-foreground"
              >
                {g >= 1000 ? `${g / 1000}k` : g}
              </text>
            </g>
          ))}

          {records.map((r, i) => {
            const cx = x(i);
            const isActive = active === i;
            const yLower = logY(r.lower);
            const yUpper = logY(r.upper);
            const baseline = logY(Y_MIN);
            return (
              <g key={r.dimension}>
                {/* the unproved band */}
                {!r.proven && (
                  <rect
                    x={cx - barWidth / 2 - 3}
                    y={yUpper}
                    width={barWidth + 6}
                    height={Math.max(1, yLower - yUpper)}
                    fill="#f59e0b"
                    fillOpacity={isActive ? 0.34 : 0.18}
                  />
                )}

                {/* the construction */}
                <rect
                  x={cx - barWidth / 2}
                  y={yLower}
                  width={barWidth}
                  height={Math.max(1, baseline - yLower)}
                  fill={r.proven ? '#8b5cf6' : '#64748b'}
                  fillOpacity={isActive ? 1 : r.proven ? 0.85 : 0.6}
                />

                {/* the ceiling */}
                <line
                  x1={cx - barWidth / 2 - 5}
                  x2={cx + barWidth / 2 + 5}
                  y1={yUpper}
                  y2={yUpper}
                  stroke={r.proven ? '#a78bfa' : '#fbbf24'}
                  strokeWidth={2.5}
                  strokeDasharray={r.proven ? undefined : '4 3'}
                />

                {/* proven marker */}
                {r.proven && (
                  <circle cx={cx} cy={yUpper - 9} r={3.2} fill="#a78bfa" />
                )}

                {/* dimension label */}
                <text
                  x={cx}
                  y={H - PAD.b + 14}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={r.proven ? 700 : 400}
                  fill="currentColor"
                  className={
                    r.proven
                      ? 'text-module'
                      : 'text-muted-foreground'
                  }
                >
                  {r.dimension}
                </text>

                {/* hit area */}
                <rect
                  x={cx - bandWidth / 2}
                  y={PAD.t}
                  width={bandWidth}
                  height={PLOT_H}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={() => setActive(i)}
                />
              </g>
            );
          })}

          {/* the widest gap gets called out */}
          {(() => {
            const i = records.indexOf(widestGap);
            if (i < 0) return null;
            return (
              <text
                x={x(i)}
                y={logY(widestGap.upper) - 8}
                textAnchor="middle"
                fontSize="9"
                fill="#f59e0b"
                fontWeight={700}
              >
                ×{(widestGap.upper / widestGap.lower).toFixed(1)}
              </text>
            );
          })()}

          {/* axes */}
          <line
            x1={PAD.l}
            x2={PAD.l}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke="currentColor"
            className="text-gray-300 dark:text-gray-600"
          />
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={H - PAD.b}
            y2={H - PAD.b}
            stroke="currentColor"
            className="text-gray-300 dark:text-gray-600"
          />
          <text
            x={PAD.l + PLOT_W / 2}
            y={H - 6}
            textAnchor="middle"
            fontSize="10"
            fill="currentColor"
            className="text-muted-foreground"
          >
            dimension — spheres touching one sphere (log scale)
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm bg-violet-500" />
            proven exactly
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm bg-slate-500" />
            best construction
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm bg-amber-500/40" />
            nobody knows
          </span>
        </div>

        {detail && (
          <div className="rounded-lg bg-muted/50 border border-border p-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
              <span className="text-lg font-semibold text-foreground">
                Dimension {detail.dimension}
              </span>
              {detail.proven ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-module">
                  SOLVED
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                  OPEN
                </span>
              )}
              {detail.arrangement && (
                <span className="text-sm text-muted-foreground">
                  {detail.arrangement}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Built
                </div>
                <div className="font-mono text-base text-module">
                  {formatCount(detail.lower)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Proved impossible above
                </div>
                <div className="font-mono text-base text-amber-600 dark:text-amber-400">
                  {formatCount(detail.upper)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Unknown range
                </div>
                <div className="font-mono text-base text-foreground">
                  {detail.proven
                    ? 'none'
                    : formatCount(detail.upper - detail.lower)}
                </div>
              </div>
            </div>
            {detail.note && (
              <p className="mt-3 text-sm text-foreground/80">
                {detail.note}.
              </p>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Hover or tap a column. Six dimensions — 1, 2, 3, 4, 8 and 24 — have an
          exact answer; everywhere else the honest statement is a range. Dimension{' '}
          {widestGap.dimension} is the widest of them: somewhere between{' '}
          {formatCount(widestGap.lower)} and {formatCount(widestGap.upper)}{' '}
          spheres can touch one, and the lower end of that range moved as recently
          as 2026.
        </p>
      </div>
    </div>
  );
}
