'use client';

import React, { useMemo, useState } from 'react';
import {
  MULTICOLOUR_TRIANGLE,
  classicalMulticolourUpperBound,
} from '@/lib/ramsey/constants';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * R_k(3) on a logarithmic ladder.
 *
 * Three values are known — 3, 6, 17 — and then the record stops. From four
 * colours on, all anyone can offer is a range, and the ranges get wider every
 * step. The classical ceiling floor(e·k!) + 1 is drawn alongside, because it is
 * exactly on top of the answer at k = 3 and then walks away from it.
 */

const WIDTH = 660;
const HEIGHT = 360;
const PAD_LEFT = 58;
const PAD_RIGHT = 22;
const PAD_TOP = 22;
const PAD_BOTTOM = 46;

const MIN_LOG = 0;
const MAX_LOG = Math.log10(3000);

function toY(value: number): number {
  const t = (Math.log10(value) - MIN_LOG) / (MAX_LOG - MIN_LOG);
  return PAD_TOP + (1 - t) * (HEIGHT - PAD_TOP - PAD_BOTTOM);
}

const DECADES = [1, 10, 100, 1000];

export function MulticolourLadder() {
  const [selected, setSelected] = useState(3);

  const rows = useMemo(
    () =>
      MULTICOLOUR_TRIANGLE.map((record) => ({
        ...record,
        ceiling: classicalMulticolourUpperBound(record.colours),
      })),
    [],
  );

  const columnX = (k: number) =>
    PAD_LEFT +
    ((k - 1) / (rows.length - 1)) * (WIDTH - PAD_LEFT - PAD_RIGHT);

  const active = rows.find((r) => r.colours === selected)!;
  const spread = active.known ? 1 : active.upper / active.lower;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="overflow-x-auto -mx-1 px-1">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto min-w-[340px] select-none touch-none"
          role="img"
          aria-label="Known values and bounds for the k-colour triangle Ramsey number, on a logarithmic scale"
        >
          <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="10" className="fill-[#12070c]" />

          {/* Decade gridlines. */}
          {DECADES.map((decade) => (
            <g key={decade}>
              <line
                x1={PAD_LEFT - 12}
                y1={toY(decade)}
                x2={WIDTH - PAD_RIGHT}
                y2={toY(decade)}
                stroke="#ffffff"
                strokeOpacity="0.09"
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT - 18}
                y={toY(decade) + 4}
                textAnchor="end"
                className="text-[11px] font-mono"
                fill="#94a3b8"
              >
                <SvgMathText>{decade.toLocaleString()}</SvgMathText>
              </text>
            </g>
          ))}

          {/* The classical ceiling, as a path across the columns. */}
          <path
            d={rows
              .map((r, i) => `${i === 0 ? 'M' : 'L'}${columnX(r.colours)},${toY(r.ceiling)}`)
              .join(' ')}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.6"
            strokeDasharray="5 4"
            strokeOpacity="0.85"
          />

          {rows.map((r) => {
            const x = columnX(r.colours);
            const isActive = r.colours === selected;
            return (
              <g
                key={r.colours}
                onPointerEnter={() => setSelected(r.colours)}
                onPointerDown={() => setSelected(r.colours)}
                style={{ cursor: 'pointer' }}
              >
                {/* Generous hit target. */}
                <rect
                  x={x - 26}
                  y={PAD_TOP}
                  width={52}
                  height={HEIGHT - PAD_TOP - PAD_BOTTOM}
                  fill={isActive ? '#ffffff' : 'transparent'}
                  fillOpacity={isActive ? 0.05 : 0}
                />

                {r.known ? (
                  <>
                    <circle cx={x} cy={toY(r.lower)} r={isActive ? 7 : 5.5} fill="#38bdf8" />
                    <circle
                      cx={x}
                      cy={toY(r.lower)}
                      r={isActive ? 13 : 10}
                      fill="none"
                      stroke="#38bdf8"
                      strokeOpacity="0.35"
                    />
                    <text
                      x={x}
                      y={toY(r.lower) - 19}
                      textAnchor="middle"
                      className="text-[12px] font-mono font-semibold"
                      fill="#7dd3fc"
                    >
                      {r.lower}
                    </text>
                  </>
                ) : (
                  <>
                    <rect
                      x={x - 13}
                      y={toY(r.upper)}
                      width={26}
                      height={Math.max(2, toY(r.lower) - toY(r.upper))}
                      rx="4"
                      fill="#f43f5e"
                      fillOpacity={isActive ? 0.42 : 0.24}
                      stroke="#f43f5e"
                      strokeOpacity={isActive ? 0.95 : 0.55}
                    />
                    <text
                      x={x}
                      y={toY(r.upper) - 8}
                      textAnchor="middle"
                      className="text-[11px] font-mono"
                      fill="#fda4af"
                    >
                      <SvgMathText>{r.upper.toLocaleString()}</SvgMathText>
                    </text>
                    <text
                      x={x}
                      y={toY(r.lower) + 15}
                      textAnchor="middle"
                      className="text-[11px] font-mono"
                      fill="#fda4af"
                    >
                      <SvgMathText>{r.lower.toLocaleString()}</SvgMathText>
                    </text>
                  </>
                )}

                {/* Ceiling marker. */}
                <line
                  x1={x - 9}
                  y1={toY(r.ceiling)}
                  x2={x + 9}
                  y2={toY(r.ceiling)}
                  stroke="#fbbf24"
                  strokeWidth="2.4"
                />

                <text
                  x={x}
                  y={HEIGHT - PAD_BOTTOM + 20}
                  textAnchor="middle"
                  className="text-[12px] font-mono"
                  fill={isActive ? '#ffffff' : '#94a3b8'}
                >
                  k = {r.colours}
                </text>
                <text
                  x={x}
                  y={HEIGHT - PAD_BOTTOM + 36}
                  textAnchor="middle"
                  className="text-[10px]"
                  fill={r.known ? '#7dd3fc' : '#fb7185'}
                >
                  {r.known ? 'exact' : 'range'}
                </text>
              </g>
            );
          })}

          {/* Legend. */}
          <g transform={`translate(${PAD_LEFT + 4}, ${PAD_TOP + 6})`}>
            <circle cx="6" cy="0" r="4.5" fill="#38bdf8" />
            <text x="17" y="4" className="text-[10px]" fill="#cbd5e1">
              settled value
            </text>
            <rect x="104" y="-5" width="11" height="10" rx="2" fill="#f43f5e" fillOpacity="0.4" stroke="#f43f5e" />
            <text x="121" y="4" className="text-[10px]" fill="#cbd5e1">
              open range
            </text>
            <line x1="200" y1="0" x2="220" y2="0" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5 4" />
            <text x="226" y="4" className="text-[10px]" fill="#cbd5e1">
              ⌊e·k!⌋ + 1
            </text>
          </g>
        </svg>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-lg bg-muted/50 p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {active.colours} colour{active.colours === 1 ? '' : 's'}
          </div>
          <div className="font-mono text-sm text-foreground">
            R<sub>{active.colours}</sub>(3){' '}
            {active.known ? (
              <>= {active.lower}</>
            ) : (
              <>
                ∈ [<MathText>{active.lower.toLocaleString()}</MathText>, <MathText>{active.upper.toLocaleString()}</MathText>]
              </>
            )}
          </div>
          <div className="font-mono text-xs text-amber-600 dark:text-amber-400">
            ⌊e·{active.colours}!⌋ + 1 = <MathText>{active.ceiling.toLocaleString()}</MathText>
          </div>
          {active.note && (
            <p className="text-[11px] text-muted-foreground pt-1"><MathText>{active.note}</MathText></p>
          )}
        </div>

        <div className="rounded-lg bg-primary/10 p-3 space-y-1.5">
          <div className="text-[10px] uppercase tracking-wide text-module">
            How much is still unknown
          </div>
          <p className="text-[11px] text-foreground/80">
            {active.known ? (
              <>
                Nothing. This value is pinned exactly, and at k = 3 the classical
                ceiling lands on it — ⌊e·3!⌋ + 1 is 17, and R<sub>3</sub>(3) is
                17. That coincidence is the last time the bound is tight.
              </>
            ) : (
              <>
                The upper bound is <MathText>{spread.toFixed(2)}</MathText>× the lower bound, and the
                true value is somewhere in between. Nobody has narrowed this
                range to a point, and nobody expects to soon.
              </>
            )}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Hover or tap a column to move between them.
          </p>
        </div>
      </div>
    </div>
  );
}
