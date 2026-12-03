'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PACKING_RECORDS } from '@/lib/sphere-packing/constants';
import { unitBallVolume } from '@/lib/sphere-packing/highdim';

// ---------------------------------------------------------------------------
// Squeeze Play
// ---------------------------------------------------------------------------
// One number line per dimension. A construction pushes the answer up from the
// left; a proof pushes it down from the right; the true density sits somewhere
// in the band between them and nobody knows where. In five dimensions — 1, 2,
// 3, 8 and 24 — the two sides meet and the band vanishes. Everywhere else it is
// still wide open, and the whole rest of this lesson is about the machinery
// that closes it from above.
// ---------------------------------------------------------------------------

/**
 * Bounds are stored as *center densities* — density divided by the volume of
 * the unit ball — because that is how the literature tabulates them and it
 * keeps the numbers legible across 24 dimensions. Multiplying by V_n recovers
 * the density.
 *
 * Lower bounds: the densest packing known. Upper bounds: the best ceiling
 * anybody has proved. In dimensions 1, 2, 3, 8 and 24 the two coincide, and the
 * `provenBy` field says who closed it. Everywhere else the ceiling is the
 * Cohn–Elkies linear programming bound as published in 2003; later work has
 * shaved a percent or two off several of these without changing the picture.
 */
interface BoundRow {
  dimension: number;
  /** Center density of the densest packing known. */
  lowerCenter: number;
  /** Center density of the lowest ceiling proved. */
  upperCenter: number;
  proven: boolean;
  /** Where the ceiling comes from, when it is not the LP bound. */
  ceilingSource?: string;
  /** For dimension 3: where the LP bound alone stalls. */
  lpCenter?: number;
}

const BOUND_ROWS: BoundRow[] = [
  { dimension: 1, lowerCenter: 0.5, upperCenter: 0.5, proven: true, ceilingSource: 'Trivial' },
  {
    dimension: 2,
    lowerCenter: 0.28868,
    upperCenter: 0.28868,
    proven: true,
    ceilingSource: 'Thue 1890, Fejes Tóth 1940',
  },
  {
    dimension: 3,
    lowerCenter: 0.17678,
    upperCenter: 0.17678,
    proven: true,
    ceilingSource: 'Hales 1998, formalised 2014',
    lpCenter: 0.18616,
  },
  { dimension: 4, lowerCenter: 0.125, upperCenter: 0.13126, proven: false },
  { dimension: 5, lowerCenter: 0.08839, upperCenter: 0.09975, proven: false },
  { dimension: 6, lowerCenter: 0.07217, upperCenter: 0.08084, proven: false },
  { dimension: 7, lowerCenter: 0.0625, upperCenter: 0.06933, proven: false },
  {
    dimension: 8,
    lowerCenter: 0.0625,
    upperCenter: 0.0625,
    proven: true,
    ceilingSource: 'Viazovska 2016',
  },
  { dimension: 9, lowerCenter: 0.04419, upperCenter: 0.059, proven: false },
  { dimension: 10, lowerCenter: 0.03906, upperCenter: 0.05804, proven: false },
  { dimension: 11, lowerCenter: 0.03516, upperCenter: 0.05932, proven: false },
  { dimension: 12, lowerCenter: 0.03704, upperCenter: 0.06279, proven: false },
  { dimension: 13, lowerCenter: 0.03516, upperCenter: 0.0687, proven: false },
  { dimension: 14, lowerCenter: 0.03608, upperCenter: 0.0775, proven: false },
  { dimension: 15, lowerCenter: 0.04419, upperCenter: 0.08999, proven: false },
  { dimension: 16, lowerCenter: 0.0625, upperCenter: 0.10738, proven: false },
  { dimension: 17, lowerCenter: 0.0625, upperCenter: 0.1315, proven: false },
  { dimension: 18, lowerCenter: 0.07508, upperCenter: 0.16503, proven: false },
  { dimension: 19, lowerCenter: 0.08839, upperCenter: 0.21202, proven: false },
  { dimension: 20, lowerCenter: 0.13154, upperCenter: 0.27855, proven: false },
  { dimension: 21, lowerCenter: 0.17678, upperCenter: 0.37389, proven: false },
  { dimension: 22, lowerCenter: 0.33254, upperCenter: 0.51231, proven: false },
  { dimension: 23, lowerCenter: 0.5, upperCenter: 0.71601, proven: false },
  {
    dimension: 24,
    lowerCenter: 1,
    upperCenter: 1,
    proven: true,
    ceilingSource: 'Cohn, Kumar, Miller, Radchenko, Viazovska 2016',
  },
];

interface Row {
  dimension: number;
  lower: number;
  upper: number;
  lp: number | null;
  gap: number;
  proven: boolean;
  packing: string;
  ceilingSource?: string;
  formula?: string;
}

/**
 * Densities, built from the center densities above. Where PACKING_RECORDS
 * carries the dimension, its density and packing name win — the table here only
 * fills in the dimensions it does not cover.
 */
const ROWS: Row[] = BOUND_ROWS.map((r) => {
  const ballVolume = unitBallVolume(r.dimension);
  const record = PACKING_RECORDS.find((p) => p.dimension === r.dimension);
  const lower = record ? record.density : r.lowerCenter * ballVolume;
  const upper = r.proven ? lower : r.upperCenter * ballVolume;
  return {
    dimension: r.dimension,
    lower,
    upper,
    lp: r.lpCenter ? r.lpCenter * ballVolume : null,
    gap: upper / lower,
    proven: r.proven,
    packing: record ? record.packing : 'Best packing known',
    ceilingSource: r.ceilingSource,
    formula: record?.formula,
  };
});

const SOLVED = ROWS.filter((r) => r.proven).map((r) => r.dimension);
const WIDEST = ROWS.reduce((best, r) => (r.gap > best.gap ? r : best), ROWS[0]);

// Number-line geometry.
const W = 760;
const H = 168;
const PAD = { l: 26, r: 26, t: 46, b: 44 };
const LINE_W = W - PAD.l - PAD.r;
const LINE_Y = PAD.t + 34;

// Overview strip geometry.
const SW = 760;
const SH = 118;
const SPAD = { l: 34, r: 12, t: 14, b: 26 };

function percent(value: number): string {
  if (value >= 0.1) return `${(value * 100).toFixed(2)}%`;
  if (value >= 0.01) return `${(value * 100).toFixed(3)}%`;
  return `${(value * 100).toPrecision(3)}%`;
}

export function SqueezePlay() {
  const [index, setIndex] = useState(7); // dimension 8
  const [sweeping, setSweeping] = useState(false);

  const row = ROWS[index];

  // Auto-sweep through the dimensions, so the band opening and slamming shut is
  // something you watch rather than something you click for.
  useEffect(() => {
    if (!sweeping) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % ROWS.length);
    }, 950);
    return () => window.clearInterval(id);
  }, [sweeping]);

  const step = useCallback((delta: number) => {
    setSweeping(false);
    setIndex((i) => (i + delta + ROWS.length) % ROWS.length);
  }, []);

  // The axis rescales per dimension: densities span 100% down to 0.19%, and a
  // shared scale would make everything past dimension 10 invisible.
  const axisMax = row.upper * 1.28;
  const toX = useCallback(
    (value: number) => PAD.l + (value / axisMax) * LINE_W,
    [axisMax]
  );

  const xLower = toX(row.lower);
  const xUpper = toX(row.upper);
  const xLp = row.lp ? toX(row.lp) : null;

  const maxGap = useMemo(() => Math.max(...ROWS.map((r) => r.gap)), []);
  const stripBand = (SW - SPAD.l - SPAD.r) / ROWS.length;
  const stripH = SH - SPAD.t - SPAD.b;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-xs sm:text-sm font-mono text-muted-foreground">
          What we can build ▸ ◂ what we can rule out
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-violet-600 text-violet-50">
          {SOLVED.length} of 24 solved
        </span>
      </div>

      {/* Dimension controls */}
      <div className="px-4 pt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={() => step(-1)}
          aria-label="Previous dimension"
          className="w-7 h-7 rounded-md text-sm bg-secondary text-foreground/80 hover:bg-secondary/80 transition-colors"
        >
          ◀
        </button>
        <div className="flex flex-wrap gap-1">
          {ROWS.map((r, i) => (
            <button
              key={r.dimension}
              onClick={() => {
                setSweeping(false);
                setIndex(i);
              }}
              aria-label={`Dimension ${r.dimension}`}
              aria-pressed={i === index}
              className={`w-7 h-7 rounded-md text-[11px] font-medium transition-colors ${
                i === index
                  ? 'bg-primary text-primary-foreground'
                  : r.proven
                    ? 'bg-primary/10 text-module hover:bg-violet-200 dark:hover:bg-violet-900/70'
                    : 'bg-secondary text-foreground/80 hover:bg-secondary/80'
              }`}
            >
              {r.dimension}
            </button>
          ))}
        </div>
        <button
          onClick={() => step(1)}
          aria-label="Next dimension"
          className="w-7 h-7 rounded-md text-sm bg-secondary text-foreground/80 hover:bg-secondary/80 transition-colors"
        >
          ▶
        </button>
        <button
          onClick={() => setSweeping((s) => !s)}
          className={`ml-auto px-3 h-7 rounded-md text-xs font-medium transition-colors ${
            sweeping
              ? 'bg-amber-500 text-white'
              : 'bg-secondary text-foreground/80 hover:bg-secondary/80'
          }`}
        >
          {sweeping ? 'Stop sweep' : 'Sweep 1 → 24'}
        </button>
      </div>

      {/* The number line */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ minWidth: 560 }}
          role="img"
          aria-label={`Density number line for dimension ${row.dimension}: best packing known ${percent(
            row.lower
          )}, best upper bound proved ${percent(row.upper)}`}
        >
          {/* achieved */}
          <rect
            x={PAD.l}
            y={LINE_Y - 13}
            width={Math.max(0, xLower - PAD.l)}
            height={26}
            fill="#8b5cf6"
            fillOpacity={0.85}
          />
          {/* the band nobody can close */}
          <rect
            x={xLower}
            y={LINE_Y - 13}
            width={Math.max(0, xUpper - xLower)}
            height={26}
            fill="#f59e0b"
            fillOpacity={0.32}
          />
          {/* ruled out */}
          <rect
            x={xUpper}
            y={LINE_Y - 13}
            width={Math.max(0, W - PAD.r - xUpper)}
            height={26}
            fill="currentColor"
            className="text-gray-300 dark:text-gray-700"
            fillOpacity={0.5}
          />
          <rect
            x={PAD.l}
            y={LINE_Y - 13}
            width={LINE_W}
            height={26}
            fill="none"
            stroke="currentColor"
            className="text-gray-300 dark:text-gray-600"
            strokeWidth={1}
          />

          {/* the LP bound in dimension 3, where a different proof did better */}
          {xLp !== null && row.lp !== null && (
            <g>
              <line
                x1={xLp}
                x2={xLp}
                y1={LINE_Y - 13}
                y2={LINE_Y + 13}
                stroke="#22d3ee"
                strokeWidth={1.6}
                strokeDasharray="3 3"
              />
              <text
                x={xLp}
                y={LINE_Y + 26}
                textAnchor="middle"
                fontSize="9"
                fill="#22d3ee"
              >
                LP bound stalls at {percent(row.lp)}
              </text>
            </g>
          )}

          {/* the construction, pushing from the left */}
          <g>
            <path
              d={`M ${xLower} ${LINE_Y - 15} l -6 -9 l 12 0 z`}
              fill="#8b5cf6"
            />
            <text
              x={Math.min(xLower, W - PAD.r - 60)}
              y={LINE_Y - 29}
              textAnchor="middle"
              fontSize="10"
              fontWeight={700}
              fill="#8b5cf6"
            >
              {percent(row.lower)}
            </text>
            <text
              x={Math.min(xLower, W - PAD.r - 60)}
              y={LINE_Y - 40}
              textAnchor="middle"
              fontSize="9"
              fill="currentColor"
              className="text-muted-foreground"
            >
              a packing you can build
            </text>
          </g>

          {/* the proof, pressing from the right */}
          <g>
            <path
              d={`M ${xUpper} ${LINE_Y + 15} l -6 9 l 12 0 z`}
              fill="#f59e0b"
            />
            <text
              x={Math.max(xUpper, PAD.l + 60)}
              y={LINE_Y + 40}
              textAnchor="middle"
              fontSize="10"
              fontWeight={700}
              fill="#f59e0b"
            >
              {percent(row.upper)}
            </text>
            <text
              x={Math.max(xUpper, PAD.l + 60)}
              y={LINE_Y + 51}
              textAnchor="middle"
              fontSize="9"
              fill="currentColor"
              className="text-muted-foreground"
            >
              a proof rules out everything above
            </text>
          </g>

          {/* what lives in the band */}
          {!row.proven && xUpper - xLower > 34 && (
            <text
              x={(xLower + xUpper) / 2}
              y={LINE_Y + 4}
              textAnchor="middle"
              fontSize="13"
              fontWeight={700}
              fill="currentColor"
              className="text-amber-700 dark:text-amber-300"
            >
              ?
            </text>
          )}
          {row.proven && (
            <text
              x={xLower}
              y={LINE_Y + 4}
              textAnchor="middle"
              fontSize="11"
              fontWeight={700}
              fill="#ffffff"
            >
              ●
            </text>
          )}

          <text
            x={PAD.l}
            y={H - 8}
            textAnchor="start"
            fontSize="9"
            fill="currentColor"
            className="text-muted-foreground"
          >
            0% of space filled
          </text>
          <text
            x={W - PAD.r}
            y={H - 8}
            textAnchor="end"
            fontSize="9"
            fill="currentColor"
            className="text-muted-foreground"
          >
            {percent(axisMax)} (axis rescales per dimension)
          </text>
        </svg>
      </div>

      {/* Readout */}
      <div className="px-4 pb-3">
        <div className="rounded-lg bg-muted/50 border border-border p-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
            <span className="text-lg font-semibold text-foreground">
              Dimension {row.dimension}
            </span>
            {row.proven ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-module">
                SOLVED
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                OPEN
              </span>
            )}
            <span className="text-sm text-muted-foreground">
              {row.packing}
              {row.formula ? ` — ${row.formula}` : ''}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Built
              </div>
              <div className="font-mono text-base text-module">
                {percent(row.lower)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Proved impossible above
              </div>
              <div className="font-mono text-base text-amber-600 dark:text-amber-400">
                {percent(row.upper)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Width of the band
              </div>
              <div className="font-mono text-base text-foreground">
                {row.proven ? 'none' : `${row.gap.toFixed(2)}×`}
              </div>
            </div>
          </div>
          <p className="mt-3 text-sm text-foreground/80">
            {row.proven ? (
              <>
                The band is closed. {row.ceilingSource} produced a proof that
                nothing beats {percent(row.lower)}, and{' '}
                {row.dimension === 3
                  ? 'no linear programming argument has ever come close — numerically the method stalls at ' +
                    percent(row.lp ?? row.upper) +
                    ', a full 5.3% above the truth.'
                  : 'the packing that achieves it was already on the table.'}
              </>
            ) : (
              <>
                Somebody built a packing filling {percent(row.lower)} of space
                and somebody else proved nothing fills more than{' '}
                {percent(row.upper)}. The true density is one specific number
                inside that band, {row.gap.toFixed(2)} times wide, and no one
                alive knows which.
              </>
            )}
          </p>
        </div>
      </div>

      {/* Every dimension at once */}
      <div className="px-4 pb-2 border-t border-border pt-3">
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${SW} ${SH}`}
            className="w-full"
            style={{ minWidth: 560 }}
            role="img"
            aria-label="How many times wider the upper bound is than the best packing known, in each dimension from 1 to 24"
          >
            {[1, 1.5, 2, 2.5].map((g) => {
              const y = SPAD.t + stripH * (1 - (g - 1) / (maxGap - 1));
              return (
                <g key={g}>
                  <line
                    x1={SPAD.l}
                    x2={SW - SPAD.r}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-gray-200 dark:text-gray-700"
                    strokeWidth={1}
                  />
                  <text
                    x={SPAD.l - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="8"
                    fill="currentColor"
                    className="text-muted-foreground"
                  >
                    {g.toFixed(1)}×
                  </text>
                </g>
              );
            })}
            {ROWS.map((r, i) => {
              const cx = SPAD.l + stripBand * (i + 0.5);
              const base = SPAD.t + stripH;
              const y = SPAD.t + stripH * (1 - (r.gap - 1) / (maxGap - 1));
              const active = i === index;
              return (
                <g key={r.dimension}>
                  <rect
                    x={cx - stripBand * 0.3}
                    y={y}
                    width={stripBand * 0.6}
                    height={Math.max(1.5, base - y)}
                    fill={r.proven ? '#8b5cf6' : '#f59e0b'}
                    fillOpacity={active ? 1 : r.proven ? 0.9 : 0.55}
                  />
                  <text
                    x={cx}
                    y={SH - SPAD.b + 13}
                    textAnchor="middle"
                    fontSize="8"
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
                  <rect
                    x={cx - stripBand / 2}
                    y={SPAD.t}
                    width={stripBand}
                    height={stripH}
                    fill="transparent"
                    style={{ cursor: 'pointer' }}
                    onPointerEnter={() => {
                      setSweeping(false);
                      setIndex(i);
                    }}
                    onPointerDown={() => {
                      setSweeping(false);
                      setIndex(i);
                    }}
                  />
                </g>
              );
            })}
            <line
              x1={SPAD.l}
              x2={SW - SPAD.r}
              y1={SPAD.t + stripH}
              y2={SPAD.t + stripH}
              stroke="currentColor"
              className="text-gray-300 dark:text-gray-600"
            />
            <text
              x={SPAD.l}
              y={SPAD.t - 3}
              fontSize="9"
              fill="currentColor"
              className="text-muted-foreground"
            >
              how many times the ceiling exceeds the floor — flat means solved
            </text>
          </svg>
        </div>
      </div>

      <div className="px-4 pb-4">
        <p className="text-xs text-muted-foreground">
          Hover the strip or press <strong>Sweep</strong>. Five columns sit flat
          on the baseline — dimensions {SOLVED.join(', ')} — and every other one
          stands up. Dimension {WIDEST.dimension} is the worst offender at{' '}
          {WIDEST.gap.toFixed(2)}×. Upper bounds for the unsolved dimensions are
          the Cohn–Elkies linear programming values published in 2003, still
          essentially the state of the art; later refinements move them by a
          percent or so.
        </p>
      </div>
    </div>
  );
}
