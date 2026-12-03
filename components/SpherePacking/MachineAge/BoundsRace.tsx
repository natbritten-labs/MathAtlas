'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BOUNDS_TIMELINE,
  KL_EXPONENT,
  LP_CEILING_EXPONENT,
} from '@/lib/sphere-packing/constants';
import {
  log2BallLowerBound,
  log2KabatianskiiLevenshteinUpperBound,
  log2KlartagLowerBound,
  log2LpCeilingUpperBound,
  log2MinkowskiLowerBound,
  log2RogersLowerBound,
} from '@/lib/sphere-packing/highdim';
import { superscript } from '@/components/SpherePacking/HigherDimensions/format';
import {
  AXIS_COLOR,
  AXIS_TEXT,
  GRID_COLOR,
  KIND_BADGE_CLASS,
  KIND_COLOR,
  KIND_LABEL,
  KIND_TEXT_COLOR,
} from './palette';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

// ---------------------------------------------------------------------------
// The Bounds Race, 1611 to 2026
// ---------------------------------------------------------------------------
// Every event comes from BOUNDS_TIMELINE. The vertical axis is the asymptotic
// exponent c in density ≈ 2^(−c·n), drawn with small c at the top so that
// "higher" means "denser". Upper bounds sit near c = 0.6, lower bounds sit at
// c = 1, and the band between them is the region the true density has never
// been squeezed out of.
// ---------------------------------------------------------------------------

const W = 660;
const H = 348;
const PAD = { l: 54, r: 18, t: 56, b: 48 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

/** Top and bottom of the exponent axis. Small c is denser, so it goes on top. */
const C_TOP = 0.55;
const C_BOTTOM = 1.06;

const FIRST_YEAR = 1600;
const LAST_YEAR = 2032;

/** Seconds for a full play-through of the timeline. */
const PLAY_SECONDS = 26;

/** The lane above the plot where the exact results live. */
const EXACT_LANE_Y = 30;

const YEARS = BOUNDS_TIMELINE.map((e) => e.year);

/**
 * Position along the axis, blending real elapsed time with an even spacing of
 * the nine events. Pure linear time crushes 1978 through 2026 into a sliver;
 * pure event spacing pretends 1611–1831 took as long as 2025–2026. Sixty per
 * cent of the former and forty of the latter keeps both facts visible.
 */
function eventFraction(year: number): number {
  if (year <= YEARS[0]) return 0;
  if (year >= YEARS[YEARS.length - 1]) return 1;
  for (let i = 0; i < YEARS.length - 1; i++) {
    if (year <= YEARS[i + 1]) {
      const t = (year - YEARS[i]) / (YEARS[i + 1] - YEARS[i]);
      return (i + t) / (YEARS.length - 1);
    }
  }
  return 1;
}

function timeFraction(year: number): number {
  const linear = Math.min(
    1,
    Math.max(0, (year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)),
  );
  return 0.6 * linear + 0.4 * eventFraction(year);
}

/** Inverse of timeFraction, by bisection. The map is monotone, so this is safe. */
function yearAtFraction(fraction: number): number {
  let lo = FIRST_YEAR;
  let hi = LAST_YEAR;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (timeFraction(mid) < fraction) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const xOfYear = (year: number) => PAD.l + timeFraction(year) * PLOT_W;
const yOfExponent = (c: number) =>
  PAD.t + ((c - C_TOP) / (C_BOTTOM - C_TOP)) * PLOT_H;

/** Best upper-bound exponent proven as of a given year, if any. */
function upperExponentAt(year: number): number | null {
  if (year >= 2026) return LP_CEILING_EXPONENT;
  if (year >= 1978) return KL_EXPONENT;
  return null;
}

/** Best lower-bound exponent as of a given year. It has been 1 since 1905. */
function lowerExponentAt(year: number): number | null {
  return year >= 1905 ? 1 : null;
}

function log2UpperAt(year: number, n: number): number | null {
  if (year >= 2026) return log2LpCeilingUpperBound(n);
  if (year >= 1978) return log2KabatianskiiLevenshteinUpperBound(n);
  return null;
}

function log2LowerAt(year: number, n: number): number | null {
  if (year >= 2025) return log2KlartagLowerBound(n);
  if (year >= 1992) return log2BallLowerBound(n);
  if (year >= 1947) return log2RogersLowerBound(n);
  if (year >= 1905) return log2MinkowskiLowerBound(n);
  return null;
}

/** Years at which either staircase takes a step. */
const BREAKPOINTS = [FIRST_YEAR, 1905, 1978, 2026];

const GAP_DIMENSIONS = [100, 1000, 10000];

export function BoundsRace() {
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [gapDimension, setGapDimension] = useState(1000);
  const progressRef = useRef(1);
  const frameRef = useRef<number | null>(null);

  const year = useMemo(() => yearAtFraction(progress), [progress]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      progressRef.current = Math.min(1, progressRef.current + dt / PLAY_SECONDS);
      setProgress(progressRef.current);
      if (progressRef.current >= 1) {
        setPlaying(false);
        return;
      }
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [playing]);

  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  const seek = useCallback((value: number) => {
    progressRef.current = Math.min(1, Math.max(0, value));
    setProgress(progressRef.current);
  }, []);

  const togglePlay = useCallback(() => {
    setPlaying((was) => {
      if (was) return false;
      if (progressRef.current >= 0.999) {
        progressRef.current = 0;
        setProgress(0);
      }
      return true;
    });
  }, []);

  const visible = useMemo(
    () => BOUNDS_TIMELINE.filter((e) => e.year <= year),
    [year],
  );
  const active = visible.length > 0 ? visible[visible.length - 1] : null;

  const upperC = upperExponentAt(year);
  const lowerC = lowerExponentAt(year);

  /** The unknown band, one rectangle per era between staircase steps. */
  const bands = useMemo(() => {
    const edges = BREAKPOINTS.filter((b) => b < year).concat(year);
    const out: { x: number; w: number; y: number; h: number; key: string }[] = [];
    for (let i = 0; i < edges.length - 1; i++) {
      const from = edges[i];
      const to = edges[i + 1];
      const u = upperExponentAt(from);
      const l = lowerExponentAt(from);
      const yTop = u === null ? PAD.t : yOfExponent(u);
      const yBottom = l === null ? PAD.t + PLOT_H : yOfExponent(l);
      const x = xOfYear(from);
      out.push({
        key: `${from}-${to}`,
        x,
        w: Math.max(0, xOfYear(to) - x),
        y: yTop,
        h: Math.max(0, yBottom - yTop),
      });
    }
    return out;
  }, [year]);

  const upperPath = useMemo(() => {
    if (year < 1978) return '';
    const parts = [`M${xOfYear(1978)},${yOfExponent(KL_EXPONENT)}`];
    const klEnd = Math.min(year, 2026);
    parts.push(`L${xOfYear(klEnd)},${yOfExponent(KL_EXPONENT)}`);
    if (year >= 2026) {
      parts.push(`L${xOfYear(2026)},${yOfExponent(LP_CEILING_EXPONENT)}`);
      parts.push(`L${xOfYear(year)},${yOfExponent(LP_CEILING_EXPONENT)}`);
    }
    return parts.join(' ');
  }, [year]);

  const lowerPath = useMemo(() => {
    if (year < 1905) return '';
    return `M${xOfYear(1905)},${yOfExponent(1)} L${xOfYear(year)},${yOfExponent(1)}`;
  }, [year]);

  const gap = useMemo(() => {
    const u = log2UpperAt(year, gapDimension);
    const l = log2LowerAt(year, gapDimension);
    if (u === null || l === null) return null;
    return u - l;
  }, [year, gapDimension]);

  const lowerEvents = BOUNDS_TIMELINE.filter((e) => e.kind === 'lower');

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          The bounds race, 1611–2026
        </span>
        <span className="font-mono text-sm text-module">
          {Math.round(year)}
        </span>
      </div>

      <div className="w-full bg-[#0a0a1a] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 340 }}
          role="img"
          aria-label="Timeline of upper and lower bounds on sphere packing density from 1611 to 2026"
        >
          {/* horizontal gridlines and exponent labels */}
          {[0.6, 0.7, 0.8, 0.9, 1.0].map((c) => (
            <g key={c}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={yOfExponent(c)}
                y2={yOfExponent(c)}
                stroke={GRID_COLOR}
                strokeWidth={1}
              />
              <text
                x={PAD.l - 8}
                y={yOfExponent(c) + 3}
                textAnchor="end"
                fontSize="9"
                fill={AXIS_TEXT}
              >
                {c.toFixed(1)}
              </text>
            </g>
          ))}

          {/* the band the true density has never left */}
          {bands.map((b) => (
            <rect
              key={b.key}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              fill="#a78bfa"
              opacity={0.1}
            />
          ))}

          {/* axes */}
          <line
            x1={PAD.l}
            x2={PAD.l}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke={AXIS_COLOR}
            strokeWidth={1}
          />
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={PAD.t + PLOT_H}
            y2={PAD.t + PLOT_H}
            stroke={AXIS_COLOR}
            strokeWidth={1}
          />
          <text
            x={12}
            y={PAD.t + PLOT_H / 2}
            fontSize="9"
            fill={AXIS_TEXT}
            textAnchor="middle"
            transform={`rotate(-90 12 ${PAD.t + PLOT_H / 2})`}
          >
            <SvgMathText>{"exponent c in density ≈ 2^(−c·n) — denser upward"}</SvgMathText>
          </text>

          {/* exact-result lane */}
          <text x={PAD.l} y={EXACT_LANE_Y - 12} fontSize="9" fill={KIND_TEXT_COLOR.exact}>
            exact results, in one dimension at a time
          </text>
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={EXACT_LANE_Y}
            y2={EXACT_LANE_Y}
            stroke={KIND_COLOR.exact}
            strokeWidth={1}
            strokeOpacity={0.25}
            strokeDasharray="3 4"
          />

          {/* before 1978 the ceilings (Blichfeldt 1929 onward) had weaker exponents */}
          {year < 1978 && (
            <text x={PAD.l + 8} y={PAD.t + 14} fontSize="9" fill={KIND_TEXT_COLOR.upper}>
              earlier ceilings sit above this chart — Blichfeldt 1929 onward
            </text>
          )}

          {/* the staircases */}
          {lowerPath && (
            <path d={lowerPath} fill="none" stroke={KIND_COLOR.lower} strokeWidth={2.5} />
          )}
          {upperPath && (
            <path d={upperPath} fill="none" stroke={KIND_COLOR.upper} strokeWidth={2.5} />
          )}

          {/* the gap arrow, once both sides exist */}
          {upperC !== null && lowerC !== null && (
            <g>
              <line
                x1={W - PAD.r - 26}
                x2={W - PAD.r - 26}
                y1={yOfExponent(upperC) + 4}
                y2={yOfExponent(lowerC) - 4}
                stroke="#e2e8f0"
                strokeOpacity={0.4}
                strokeWidth={1}
              />
              <text
                x={PAD.l + PLOT_W / 2}
                y={(yOfExponent(upperC) + yOfExponent(lowerC)) / 2}
                textAnchor="middle"
                fontSize="10"
                fill="#cbd5e1"
                opacity={0.75}
              >
                the true density is somewhere in here
              </text>
            </g>
          )}

          {/* prefactor labels on the lower staircase */}
          {lowerEvents.map((e, i) =>
            e.year <= year ? (
              <text
                key={`pf-${e.year}`}
                x={xOfYear(e.year)}
                y={yOfExponent(1) + (i % 2 === 0 ? -10 : 17)}
                textAnchor="middle"
                fontSize="9"
                fill={KIND_TEXT_COLOR.lower}
              >
                {e.prefactor}
              </text>
            ) : null,
          )}

          {/* event markers */}
          {visible.map((e) => {
            const cx = xOfYear(e.year);
            const cy =
              e.exponent !== undefined ? yOfExponent(e.exponent) : EXACT_LANE_Y;
            const isActive = active !== null && active.year === e.year;
            return (
              <g key={e.year}>
                {e.kind === 'exact' && (
                  <line
                    x1={cx}
                    x2={cx}
                    y1={EXACT_LANE_Y + 6}
                    y2={PAD.t + PLOT_H}
                    stroke={KIND_COLOR.exact}
                    strokeOpacity={0.2}
                    strokeWidth={1}
                    strokeDasharray="2 5"
                  />
                )}
                {e.kind === 'exact' ? (
                  <rect
                    x={cx - 4}
                    y={cy - 4}
                    width={8}
                    height={8}
                    transform={`rotate(45 ${cx} ${cy})`}
                    fill={KIND_COLOR.exact}
                  />
                ) : (
                  <circle cx={cx} cy={cy} r={4} fill={KIND_COLOR[e.kind]} />
                )}
                {isActive && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={9}
                    fill="none"
                    stroke={KIND_COLOR[e.kind]}
                    strokeWidth={1.5}
                    strokeOpacity={0.7}
                  />
                )}
              </g>
            );
          })}

          {/* the moving present */}
          <line
            x1={xOfYear(year)}
            x2={xOfYear(year)}
            y1={EXACT_LANE_Y - 8}
            y2={PAD.t + PLOT_H}
            stroke="#f8fafc"
            strokeOpacity={0.3}
            strokeWidth={1}
          />

          {/* year labels, staggered so 2025 and 2026 do not collide */}
          {BOUNDS_TIMELINE.map((e, i) => (
            <text
              key={`yr-${e.year}`}
              x={xOfYear(e.year)}
              y={PAD.t + PLOT_H + (i % 2 === 0 ? 14 : 26)}
              textAnchor="middle"
              fontSize="9"
              fill={e.year <= year ? KIND_TEXT_COLOR[e.kind] : '#3f4a5f'}
            >
              {e.year}
            </text>
          ))}

          {/* legend */}
          <g transform={`translate(${PAD.l + 6}, ${EXACT_LANE_Y - 24})`}>
            <circle cx={4} cy={-4} r={4} fill={KIND_COLOR.upper} />
            <text x={14} y={-1} fontSize="10" fill={KIND_TEXT_COLOR.upper}>
              upper bounds
            </text>
            <circle cx={102} cy={-4} r={4} fill={KIND_COLOR.lower} />
            <text x={112} y={-1} fontSize="10" fill={KIND_TEXT_COLOR.lower}>
              lower bounds
            </text>
            <rect
              x={198}
              y={-8}
              width={8}
              height={8}
              transform="rotate(45 202 -4)"
              fill={KIND_COLOR.exact}
            />
            <text x={212} y={-1} fontSize="10" fill={KIND_TEXT_COLOR.exact}>
              exact results
            </text>
          </g>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={togglePlay}>
            {playing ? 'Pause' : progress >= 0.999 ? 'Replay' : 'Play'}
          </ActionButton>
          <RangeInput
            min={0}
            max={1000}
            step={1}
            value={Math.round(progress * 1000)}
            onChange={(e) => {
              setPlaying(false);
              seek(Number(e.target.value) / 1000);
            }}
            className="flex-1 min-w-[160px]"
            aria-label="Scrub through the timeline"
          />
          <span className="font-mono text-xs text-muted-foreground w-12 text-right">
            {Math.round(year)}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {BOUNDS_TIMELINE.map((e) => (
            <ToggleButton
              pressed={active !== null && active.year === e.year}
              onPressedChange={() => {
                setPlaying(false);
                seek(timeFraction(e.year + 0.05));
              }}
              key={e.year}
              className="font-mono"
            >
              {e.year}
            </ToggleButton>
          ))}
        </div>

        <div className="min-h-[128px] rounded-lg border border-border bg-card p-3">
          {active ? (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold text-foreground">
                  {active.year}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide ${KIND_BADGE_CLASS[active.kind]}`}
                >
                  {KIND_LABEL[active.kind]}
                </span>
                {active.exponent !== undefined && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    exponent c = {active.exponent}
                    {active.prefactor ? `, prefactor ${active.prefactor}` : ''}
                  </span>
                )}
              </div>
              <div className="text-sm font-semibold text-foreground">
                {active.title}
              </div>
              <div className="text-xs text-muted-foreground">{active.who}</div>
              <p className="text-sm text-foreground/80">{active.summary}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Before 1611 the question had not been asked in print. Press Play, or
              drag the scrubber, to walk forward through four centuries of it.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">
              Best upper exponent
            </div>
            <div className="font-mono text-lg font-semibold text-orange-600 dark:text-orange-400">
              {upperC === null ? 'none' : upperC.toFixed(7)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Best lower exponent
            </div>
            <div className="font-mono text-lg font-semibold text-cyan-600 dark:text-cyan-400">
              {lowerC === null ? 'none' : lowerC.toFixed(7)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Gap in dimension {gapDimension.toLocaleString()}
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              {gap === null ? '—' : `2${superscript(Math.round(gap))}×`}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Measure the gap in dimension
          </span>
          {GAP_DIMENSIONS.map((d) => (
            <ToggleButton
              pressed={gapDimension === d}
              onPressedChange={() => setGapDimension(d)}
              key={d}
              className="font-mono"
            >
              n = {d.toLocaleString()}
            </ToggleButton>
          ))}
        </div>

        <p className="text-xs text-gray-500">
          The exponent axis is the only scale on which four centuries of results
          are comparable: every lower bound ever proven has the form
          poly(n)·2<sup>−n</sup>, so all four sit on the same cyan line at c = 1,
          and the improvements from 1905 to 2025 show up only in the prefactor
          printed beside each dot. The upper bound arrived in 1978 and moved once,
          in 2026, by 0.0053. The time axis is deliberately warped — sixty per cent
          real elapsed time, forty per cent even spacing — so that the modern
          cluster stays legible without hiding the 220-year silence after Kepler.
        </p>
      </div>
    </div>
  );
}
