'use client';

import React, { useMemo, useState } from 'react';
import {
  RAMSEY_VALUES,
  ERDOS_LOWER_BASE,
  ERDOS_SZEKERES_BASE,
  CGMS_BASE,
} from '@/lib/ramsey/constants';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * The diagonal, on a log scale.
 *
 * Two points are dots, because R(3,3) and R(4,4) are numbers. Everything else
 * is a bar, because everything else is an interval — and the interval grows
 * faster than the values inside it.
 */

const W = 580;
const H = 340;
const M = { top: 16, right: 16, bottom: 36, left: 48 };
const PLOT_W = W - M.left - M.right;
const PLOT_H = H - M.top - M.bottom;

const Y_MAX = 6.3;
const Y_TICKS = [0, 1, 2, 3, 4, 5, 6];

const LOG_LOWER = Math.log10(ERDOS_LOWER_BASE);
const LOG_UPPER = Math.log10(ERDOS_SZEKERES_BASE);
const LOG_CGMS = Math.log10(CGMS_BASE);

export function KnownValuesChart() {
  const [showEnvelopes, setShowEnvelopes] = useState(true);
  const [active, setActive] = useState<number | null>(null);

  const diagonal = useMemo(
    () => RAMSEY_VALUES.filter((r) => r.s === r.t).sort((a, b) => a.s - b.s),
    [],
  );

  const kMin = diagonal[0].s;
  const kMax = diagonal[diagonal.length - 1].s;

  const x = (k: number) => M.left + ((k - kMin) / (kMax - kMin)) * PLOT_W;
  const y = (log10: number) => M.top + PLOT_H - (Math.max(0, log10) / Y_MAX) * PLOT_H;

  const envelope = (base: number) =>
    diagonal.map((r) => `${x(r.s)},${y(r.s * base)}`).join(' ');

  const bandPath = `M ${[
    ...diagonal.map((r) => `${x(r.s)},${y(r.s * LOG_UPPER)}`),
    ...[...diagonal].reverse().map((r) => `${x(r.s)},${y(r.s * LOG_LOWER)}`),
  ].join(' L ')} Z`;

  const selected = active !== null ? diagonal.find((r) => r.s === active) ?? null : null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto touch-none select-none"
        role="img"
        aria-label="Known bounds for the diagonal Ramsey numbers on a logarithmic scale"
        onPointerLeave={() => setActive(null)}
      >
        {Y_TICKS.map((tick) => (
          <g key={tick}>
            <line
              x1={M.left}
              y1={y(tick)}
              x2={W - M.right}
              y2={y(tick)}
              className="stroke-gray-200 dark:stroke-gray-700"
              strokeWidth="1"
            />
            <text
              x={M.left - 8}
              y={y(tick) + 3.5}
              textAnchor="end"
              className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
            >
              10<SvgMathText>{superscript(tick)}</SvgMathText>
            </text>
          </g>
        ))}

        {showEnvelopes && (
          <>
            <path
              d={bandPath}
              className="fill-gray-200/50 dark:fill-gray-700/40"
            />
            <polyline
              points={envelope(LOG_UPPER)}
              fill="none"
              className="stroke-gray-500 dark:stroke-gray-400"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <polyline
              points={envelope(LOG_CGMS)}
              fill="none"
              className="stroke-gray-400 dark:stroke-gray-500"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <polyline
              points={envelope(LOG_LOWER)}
              fill="none"
              className="stroke-gray-500 dark:stroke-gray-400"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text
              x={x(kMax) - 4}
              y={y(kMax * LOG_UPPER) - 6}
              textAnchor="end"
              className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono"
            >
              4ᵏ
            </text>
            <text
              x={x(kMax) - 4}
              y={y(kMax * LOG_LOWER) + 14}
              textAnchor="end"
              className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono"
            >
              <SvgMathText>{"2^(k/2)"}</SvgMathText>
            </text>
          </>
        )}

        {diagonal.map((record) => {
          const isActive = active === record.s;
          const top = y(Math.log10(record.upper));
          const bottom = y(Math.log10(record.lower));
          return (
            <g key={record.s}>
              <rect
                x={x(record.s) - PLOT_W / (2 * (kMax - kMin))}
                y={M.top}
                width={PLOT_W / (kMax - kMin)}
                height={PLOT_H}
                fill="transparent"
                onPointerEnter={() => setActive(record.s)}
                onPointerDown={() => setActive(record.s)}
                style={{ cursor: 'pointer' }}
              />
              {record.known ? (
                <circle
                  cx={x(record.s)}
                  cy={bottom}
                  r={isActive ? 7 : 5}
                  className="fill-rose-600 dark:fill-rose-400 stroke-white dark:stroke-gray-800 pointer-events-none"
                  strokeWidth="1.5"
                />
              ) : (
                <g className="pointer-events-none">
                  <line
                    x1={x(record.s)}
                    y1={bottom}
                    x2={x(record.s)}
                    y2={top}
                    className="stroke-rose-500 dark:stroke-rose-400"
                    strokeWidth={isActive ? 6 : 4}
                    strokeLinecap="round"
                  />
                  <line
                    x1={x(record.s) - 6}
                    y1={top}
                    x2={x(record.s) + 6}
                    y2={top}
                    className="stroke-rose-600 dark:stroke-rose-300"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={x(record.s) - 6}
                    y1={bottom}
                    x2={x(record.s) + 6}
                    y2={bottom}
                    className="stroke-rose-600 dark:stroke-rose-300"
                    strokeWidth="1.5"
                  />
                </g>
              )}
              <text
                x={x(record.s)}
                y={H - 14}
                textAnchor="middle"
                className={`text-[11px] font-mono pointer-events-none ${
                  isActive
                    ? 'fill-rose-600 dark:fill-rose-400 font-semibold'
                    : 'fill-gray-500 dark:fill-gray-400'
                }`}
              >
                {record.s}
              </text>
            </g>
          );
        })}

        <text
          x={M.left + PLOT_W / 2}
          y={H - 1}
          textAnchor="middle"
          className="fill-gray-400 dark:fill-gray-500 text-[10px]"
        >
          k
        </text>
      </svg>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ToggleButton pressed={showEnvelopes} onPressedChange={() => setShowEnvelopes((s) => !s)}>
          Provable envelopes
        </ToggleButton>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="w-3 h-3 rounded-full bg-rose-600 dark:bg-rose-400" /> known exactly
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="w-1.5 h-3.5 rounded-sm bg-rose-500 dark:bg-rose-400" /> known only to
          lie in a range
        </span>
      </div>

      <div className="rounded-lg bg-primary/10 p-3">
        {selected ? (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-foreground">
                R({selected.s}, {selected.s})
              </span>
              <span className="font-mono text-sm text-module">
                <MathText>{selected.known
                  ? `= ${selected.lower}`
                  : `${selected.lower} – ${selected.upper}`}</MathText>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2 text-[11px] font-mono">
              <Stat label="2^(k/2)" value={Math.round(ERDOS_LOWER_BASE ** selected.s)} />
              <Stat
                label="range width"
                value={selected.upper - selected.lower + 1}
                suffix=" values"
              />
              <Stat label="4ᵏ" value={Math.round(ERDOS_SZEKERES_BASE ** selected.s)} />
            </div>
            {selected.note && (
              <p className="text-[11px] text-foreground/80 mt-2"><MathText>{selected.note}</MathText></p>
            )}
          </>
        ) : (
          <p className="text-xs text-foreground/80">
            Two dots and six bars. The dots are R(3,3) = 6 and R(4,4) = 18, the last of which was
            settled in 1955 and never extended; the bars are everything else. The grey band is
            what the proved bounds still permit, and by k = 10 it runs from 32 to over a million.
            The known bracket sits inside it, pinned down by explicit constructions and by
            counting arguments rather than by either envelope. Hover a column for its numbers.
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  suffix = '',
}: {
  label: string;
  value: number;
  suffix?: string;
}) {
  return (
    <div className="rounded bg-white/70 dark:bg-gray-900/40 px-2 py-1.5">
      <div className="text-[9px] uppercase tracking-wide text-muted-foreground">
        <MathText>{label}</MathText>
      </div>
      <div className="text-foreground">
        <MathText>{value.toLocaleString()}</MathText>
        <MathText>{suffix}</MathText>
      </div>
    </div>
  );
}

function superscript(value: number): string {
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return String(value)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}
