'use client';

import React, { useMemo, useState } from 'react';
import { classicalMulticolourUpperBound } from '@/lib/ramsey/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * Where R_k(3) ≤ ⌊e·k!⌋ + 1 comes from, and how badly k! beats c^k.
 *
 * The argument is one greedy step: pick a vertex, split its edges by colour,
 * and the biggest colour class is a smaller instance of the same problem. That
 * gives R_k(3) ≤ k·(R_{k−1}(3) − 1) + 2, and unrolling it from R_1(3) = 3 lands
 * exactly on ⌊e·k!⌋ + 1 — checked here against the recurrence up to k = 14.
 *
 * Everything past k ≈ 20 is done in log space, because 40! has forty-eight
 * digits and a double will not hold the comparison honestly otherwise.
 */

const K_MAX = 40;
const WIDTH = 660;
const HEIGHT = 300;
const PAD_LEFT = 52;
const PAD_RIGHT = 18;
const PAD_TOP = 16;
const PAD_BOTTOM = 38;

/**
 * log10 of the bound ⌊e·k!⌋ + 1. Exact while the factorial still fits in a
 * double without rounding; a plain sum of logarithms beyond that, where the
 * floor and the +1 are far below the resolution of the plot anyway.
 */
function logCeiling(k: number): number {
  if (k <= 14) return Math.log10(classicalMulticolourUpperBound(k));
  let total = Math.log10(Math.E);
  for (let i = 2; i <= k; i++) total += Math.log10(i);
  return total;
}

/** The recurrence, evaluated exactly while it still fits in a double. */
function recurrence(k: number): number {
  let value = 3;
  for (let i = 2; i <= k; i++) value = i * (value - 1) + 2;
  return value;
}

function PowerOfTen({ log10 }: { log10: number }) {
  if (log10 < 12) return <><MathText>{Math.round(10 ** log10).toLocaleString()}</MathText></>;
  const exponent = Math.floor(log10);
  return (
    <>
      <MathText>{(10 ** (log10 - exponent)).toFixed(2)}</MathText> × 10<sup>{exponent}</sup>
    </>
  );
}

/** A count that may be far past the safe integer range. */
function Count({ value }: { value: number }) {
  if (value < 1e12) return <><MathText>{Math.round(value).toLocaleString()}</MathText></>;
  return <PowerOfTen log10={Math.log10(value)} />;
}

export function FactorialCeiling() {
  const [k, setK] = useState(6);
  const [base, setBase] = useState(3.2);

  const maxLog = logCeiling(K_MAX);

  const toX = (value: number) => PAD_LEFT + ((value - 1) / (K_MAX - 1)) * (WIDTH - PAD_LEFT - PAD_RIGHT);
  const toY = (log10: number) =>
    PAD_TOP + (1 - log10 / maxLog) * (HEIGHT - PAD_TOP - PAD_BOTTOM);

  const path = (logAt: (i: number) => number) => {
    const points: string[] = [];
    for (let i = 1; i <= K_MAX; i++) {
      points.push(`${i === 1 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(logAt(i)).toFixed(1)}`);
    }
    return points.join(' ');
  };

  const factorialPath = path(logCeiling);
  const exponentialPath = path((i) => i * Math.log10(base));

  const crossover = useMemo(() => {
    const slope = Math.log10(base);
    for (let i = 1; i <= 500; i++) {
      if (logCeiling(i) > i * slope) return i;
    }
    return null;
  }, [base]);

  const exact = k <= 14 ? recurrence(k) : null;
  const closed = k <= 14 ? classicalMulticolourUpperBound(k) : null;

  const chain = useMemo(() => {
    const out: Array<{ k: number; value: number }> = [{ k: 1, value: 3 }];
    for (let i = 2; i <= Math.min(k, 9); i++) {
      out.push({ k: i, value: i * (out[out.length - 1].value - 1) + 2 });
    }
    return out;
  }, [k]);

  const neighbourhood = k >= 2 ? recurrence(k - 1) : 3;
  const degree = k * (neighbourhood - 1) + 1;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      {/* The greedy step, drawn as a pigeonhole bar. */}
      <div className="rounded-lg bg-muted/50 p-3 space-y-2">
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
          The greedy step, at k = {k}
        </div>
        <p className="text-xs text-foreground/80">
          Take any vertex. Its <Count value={degree} /> edges fall into {k} colour
          classes, and that is one more than {k} × <Count value={neighbourhood - 1} />
          , so some colour claims at least <Count value={neighbourhood} /> of
          them. Inside that neighbourhood either one edge repeats the colour — a
          triangle at once — or the whole neighbourhood avoids it and is left as
          a {k - 1}-colouring of <Count value={neighbourhood} /> vertices, which
          is the bound already established for R<sub>{k - 1}</sub>(3) and so
          forces a triangle by itself.
        </p>
        <div className="flex gap-[3px] h-5">
          {Array.from({ length: Math.min(k, 24) }, (_, i) => (
            <div
              key={i}
              className="flex-1 rounded-sm bg-sky-400/70 dark:bg-sky-500/60"
              aria-hidden="true"
            />
          ))}
          <div className="w-3 rounded-sm bg-rose-500" aria-hidden="true" />
        </div>
        <p className="text-[11px] text-muted-foreground">
          The narrow rose block is the single extra edge that makes the
          pigeonhole bite. In symbols: R<sub>k</sub>(3) ≤ k·(R<sub>k−1</sub>(3) −
          1) + 2.
        </p>
      </div>

      {/* Log-space plot. */}
      <div className="overflow-x-auto -mx-1 px-1">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto min-w-[340px] select-none"
          role="img"
          aria-label="The factorial upper bound compared with an exponential, plotted in log space"
        >
          <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="10" className="fill-[#12070c]" />

          {[0, 10, 20, 30, 40].map((decade) => (
            <g key={decade}>
              <line
                x1={PAD_LEFT}
                y1={toY(decade)}
                x2={WIDTH - PAD_RIGHT}
                y2={toY(decade)}
                stroke="#ffffff"
                strokeOpacity="0.08"
              />
              <text
                x={PAD_LEFT - 8}
                y={toY(decade) + 4}
                textAnchor="end"
                className="text-[10px] font-mono"
                fill="#94a3b8"
              >
                10<tspan dy="-4" fontSize="8">{decade}</tspan>
              </text>
            </g>
          ))}

          {[1, 10, 20, 30, 40].map((value) => (
            <text
              key={value}
              x={toX(value)}
              y={HEIGHT - PAD_BOTTOM + 18}
              textAnchor="middle"
              className="text-[10px] font-mono"
              fill="#94a3b8"
            >
              k = {value}
            </text>
          ))}

          <path d={exponentialPath} fill="none" stroke="#38bdf8" strokeWidth="2" />
          <path d={factorialPath} fill="none" stroke="#fbbf24" strokeWidth="2.4" />

          {/* The selected k. */}
          <line
            x1={toX(k)}
            y1={PAD_TOP}
            x2={toX(k)}
            y2={HEIGHT - PAD_BOTTOM}
            stroke="#f43f5e"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          <circle cx={toX(k)} cy={toY(logCeiling(k))} r="4.5" fill="#fbbf24" />
          <circle cx={toX(k)} cy={toY(k * Math.log10(base))} r="4.5" fill="#38bdf8" />

          <g transform={`translate(${PAD_LEFT + 10}, ${PAD_TOP + 14})`}>
            <line x1="0" y1="0" x2="20" y2="0" stroke="#fbbf24" strokeWidth="2.4" />
            <text x="26" y="4" className="text-[10px]" fill="#cbd5e1">
              ⌊e·k!⌋ + 1
            </text>
            <line x1="112" y1="0" x2="132" y2="0" stroke="#38bdf8" strokeWidth="2" />
            <text x="138" y="4" className="text-[10px]" fill="#cbd5e1">
              <SvgMathText>{base.toFixed(2)}</SvgMathText>
              <tspan dy="-4" fontSize="8">k</tspan>
            </text>
          </g>
        </svg>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground shrink-0 w-16">
              colours k
            </label>
            <RangeInput
              min={2}
              max={K_MAX}
              value={k}
              onChange={(e) => setK(parseInt(e.target.value, 10))}
              className="flex-1"
              aria-label="Number of colours"
            />
            <span className="text-xs font-mono text-muted-foreground w-8 text-right">
              {k}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground shrink-0 w-16">
              base c
            </label>
            <RangeInput
              min={150}
              max={1000}
              value={Math.round(base * 100)}
              onChange={(e) => setBase(parseInt(e.target.value, 10) / 100)}
              className="flex-1"
              aria-label="Base of the exponential comparison"
            />
            <span className="text-xs font-mono text-muted-foreground w-8 text-right">
              <MathText>{base.toFixed(2)}</MathText>
            </span>
          </div>

          <div className="rounded-lg bg-muted/50 p-3 space-y-1 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-amber-600 dark:text-amber-400">⌊e·{k}!⌋ + 1</span>
              <span className="text-foreground">
                <PowerOfTen log10={logCeiling(k)} />
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sky-600 dark:text-sky-400">
                <MathText>{base.toFixed(2)}</MathText>
                <sup>{k}</sup>
              </span>
              <span className="text-foreground">
                <PowerOfTen log10={k * Math.log10(base)} />
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-1">
              <span className="text-muted-foreground">ratio</span>
              <span className="text-module">
                <PowerOfTen log10={logCeiling(k) - k * Math.log10(base)} />×
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-primary/10 p-3 space-y-2">
          <div className="text-[10px] uppercase tracking-wide text-module">
            Unrolling the recurrence
          </div>
          <div className="font-mono text-[11px] space-y-0.5">
            {chain.map((entry) => (
              <div key={entry.k} className="flex justify-between text-foreground">
                <span className="text-muted-foreground">
                  R<sub>{entry.k}</sub>(3) ≤
                </span>
                <span><MathText>{entry.value.toLocaleString()}</MathText></span>
              </div>
            ))}
            {k > 9 && <div className="text-muted-foreground">⋮</div>}
          </div>
          {exact !== null && closed !== null && (
            <p className="text-[11px] text-foreground/80">
              The recurrence gives <MathText>{exact.toLocaleString()}</MathText> at k = {k}, and
              ⌊e·k!⌋ + 1 gives <MathText>{closed.toLocaleString()}</MathText>. They agree exactly —
              the closed form is the recurrence, not an approximation to it.
            </p>
          )}
          <p className="text-[11px] text-foreground/80">
            {crossover === null ? (
              <>
                Even at k = 500 the exponential is still ahead, but it loses
                eventually: k! grows like (k/e)<sup>k</sup>, and no fixed base
                survives a base that keeps climbing.
              </>
            ) : crossover <= 2 ? (
              <>
                The factorial is ahead from the very first colour, and the gap
                only widens — by k = {K_MAX} it is a factor of{' '}
                <PowerOfTen log10={logCeiling(K_MAX) - K_MAX * Math.log10(base)} />.
              </>
            ) : (
              <>
                At base <MathText>{base.toFixed(2)}</MathText> the exponential leads until k ={' '}
                {crossover}, and never again. The factorial is really{' '}
                (k/e)<sup>k</sup> — a base that grows with k — so it outruns any
                constant base you name.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
