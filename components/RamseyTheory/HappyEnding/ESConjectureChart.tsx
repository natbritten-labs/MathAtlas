'use client';

import React, { useMemo, useState } from 'react';

// ---------------------------------------------------------------------------
// What is known about ES(n), and what is only conjectured
// ---------------------------------------------------------------------------
// Four values. That is the entire list. Everything else on this chart is a
// bound, and the vertical axis is logarithmic because the gap between the two
// sides is multiplicative, not additive.
// ---------------------------------------------------------------------------

const W = 680;
const H = 360;
const PAD = { l: 52, r: 108, t: 26, b: 46 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const N_MIN = 3;
const N_MAX = 20;

const LOG_MIN = 0;
const LOG_MAX = 11;

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function superscript(value: number): string {
  const sign = value < 0 ? '⁻' : '';
  return (
    sign +
    String(Math.abs(value))
      .split('')
      .map((c) => SUPERSCRIPTS[Number(c)])
      .join('')
  );
}

/** Exact binomial coefficient; every value used here stays below 2⁵³. */
function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const j = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= j; i++) result = (result * (n - j + i)) / i;
  return Math.round(result);
}

/** The conjectured value, and the proven lower bound: 2ⁿ⁻² + 1. */
const conjectured = (n: number) => 2 ** (n - 2) + 1;

/** Erdős and Szekeres, 1935. */
const upper1935 = (n: number) => binomial(2 * n - 4, n - 2) + 1;

/** Tóth and Valtr, 2005 — the best explicit bound for small n. */
const upper2005 = (n: number) => binomial(2 * n - 5, n - 2) + 1;

const KNOWN: Record<number, number> = { 3: 3, 4: 5, 5: 9, 6: 17 };

const KNOWN_NOTES: Record<number, string> = {
  3: 'Three points in general position are a triangle. Nothing to prove.',
  4: 'Erdős and Szekeres, 1935 — the case Esther Klein posed, settled by a split into three cases.',
  5: 'Endre Makai, in the 1930s. Eight points can dodge a convex pentagon; nine cannot.',
  6:
    'Settled in 2006 by George Szekeres and Lindsay Peters, with an exhaustive computer search that took hundreds of hours of CPU time. It remains the last value anyone has determined.',
};

const NS = Array.from({ length: N_MAX - N_MIN + 1 }, (_, i) => N_MIN + i);

const xOf = (n: number) => PAD.l + ((n - N_MIN) / (N_MAX - N_MIN)) * PLOT_W;
const yOf = (value: number) => {
  const l = Math.log10(Math.max(value, 1));
  const clamped = Math.min(LOG_MAX, Math.max(LOG_MIN, l));
  return PAD.t + PLOT_H - ((clamped - LOG_MIN) / (LOG_MAX - LOG_MIN)) * PLOT_H;
};

function pathOf(f: (n: number) => number): string {
  return NS.map((n, i) => `${i === 0 ? 'M' : 'L'}${xOf(n)},${yOf(f(n))}`).join(' ');
}

function formatBig(value: number): string {
  if (value < 1e7) return value.toLocaleString();
  const exponent = Math.floor(Math.log10(value));
  const mantissa = value / 10 ** exponent;
  return `${mantissa.toFixed(2)} × 10${superscript(exponent)}`;
}

export function ESConjectureChart() {
  const [n, setN] = useState(6);

  const band = useMemo(() => {
    const top = NS.map((k) => `${xOf(k)},${yOf(upper1935(k))}`).join(' L');
    const bottom = [...NS]
      .reverse()
      .map((k) => `${xOf(k)},${yOf(conjectured(k))}`)
      .join(' L');
    return `M${top} L${bottom} Z`;
  }, []);

  const known = KNOWN[n];
  const low = conjectured(n);
  const high = upper2005(n);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          ES(n): four values, and a very wide guess
        </span>
        <span className="font-mono text-sm text-module">
          n = {n}
        </span>
      </div>

      <div className="w-full bg-[#12070c] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 360 }}
          role="img"
          aria-label="Logarithmic chart of known values of ES(n) against the conjectured value and the proven upper bounds"
        >
          {/* decade gridlines */}
          {Array.from({ length: LOG_MAX + 1 }, (_, i) => i).map((decade) => (
            <g key={decade}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={yOf(10 ** decade)}
                y2={yOf(10 ** decade)}
                stroke="rgba(255,255,255,0.06)"
                strokeWidth={1}
              />
              {decade % 2 === 0 && (
                <text
                  x={PAD.l - 8}
                  y={yOf(10 ** decade) + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="#8b7580"
                >
                  {decade === 0 ? '1' : `10${superscript(decade)}`}
                </text>
              )}
            </g>
          ))}

          {/* the region ES(n) has never been pinned down inside */}
          <path d={band} fill="rgba(244,63,94,0.1)" />

          {/* axes */}
          <line
            x1={PAD.l}
            x2={PAD.l}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="rgba(255,255,255,0.25)"
          />
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={PAD.t + PLOT_H}
            y2={PAD.t + PLOT_H}
            stroke="rgba(255,255,255,0.25)"
          />

          {/* the three curves */}
          <path d={pathOf(upper1935)} fill="none" stroke="#fb923c" strokeWidth={2} />
          <path
            d={pathOf(upper2005)}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <path d={pathOf(conjectured)} fill="none" stroke="#fb7185" strokeWidth={2.5} />

          {/* curve labels */}
          <text x={W - PAD.r + 6} y={yOf(upper1935(N_MAX)) + 3} fontSize="9" fill="#fb923c">
            1935 bound
          </text>
          <text x={W - PAD.r + 6} y={yOf(upper2005(N_MAX)) + 14} fontSize="9" fill="#fbbf24">
            2005 bound
          </text>
          <text
            x={W - PAD.r + 6}
            y={yOf(conjectured(N_MAX)) + 3}
            fontSize="9"
            fill="#fb7185"
          >
            2ⁿ⁻² + 1
          </text>

          {/* markers: solid where the value is known, hollow where it is not */}
          {NS.map((k) => {
            const settled = KNOWN[k] !== undefined;
            return (
              <g
                key={k}
                onClick={() => setN(k)}
                style={{ cursor: 'pointer' }}
                role="button"
                aria-label={`Select n = ${k}`}
              >
                <rect
                  x={xOf(k) - 8}
                  y={PAD.t}
                  width={16}
                  height={PLOT_H}
                  fill="transparent"
                />
                {k === n && (
                  <line
                    x1={xOf(k)}
                    x2={xOf(k)}
                    y1={PAD.t}
                    y2={PAD.t + PLOT_H}
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth={1}
                  />
                )}
                <circle
                  cx={xOf(k)}
                  cy={yOf(conjectured(k))}
                  r={settled ? 5 : 3.5}
                  fill={settled ? '#fb7185' : '#12070c'}
                  stroke="#fb7185"
                  strokeWidth={settled ? 0 : 1.5}
                />
              </g>
            );
          })}

          {/* the boundary between known and unknown */}
          <line
            x1={xOf(6.5)}
            x2={xOf(6.5)}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="#f472b6"
            strokeOpacity={0.4}
            strokeWidth={1}
            strokeDasharray="3 4"
          />
          <text x={xOf(3.1)} y={PAD.t + 14} fontSize="9" fill="#fda4af">
            known exactly
          </text>
          <text x={xOf(6.8)} y={PAD.t + 14} fontSize="9" fill="#8b7580">
            never determined for any n beyond 6
          </text>

          {/* x-axis labels */}
          {NS.filter((k) => k % 2 === 0 || k <= 6).map((k) => (
            <text
              key={`x-${k}`}
              x={xOf(k)}
              y={PAD.t + PLOT_H + 15}
              textAnchor="middle"
              fontSize="9"
              fill={k === n ? '#fda4af' : '#8b7580'}
            >
              {k}
            </text>
          ))}
          <text
            x={PAD.l + PLOT_W / 2}
            y={H - 10}
            textAnchor="middle"
            fontSize="9"
            fill="#8b7580"
          >
            n — the number of vertices of the convex polygon you want
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {NS.map((k) => (
            <button
              key={k}
              onClick={() => setN(k)}
              className={`w-8 py-1 rounded-md text-xs font-mono transition-colors ${
                k === n
                  ? 'bg-primary text-primary-foreground'
                  : KNOWN[k] !== undefined
                    ? 'bg-primary/10 text-module hover:bg-rose-200 dark:hover:bg-rose-900/60'
                    : 'bg-muted text-foreground hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">
              ES({n}) — actual
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              {known !== undefined ? known : 'unknown'}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              At least (proven)
            </div>
            <div className="font-mono text-lg font-semibold text-foreground">
              {formatBig(low)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              At most (2005)
            </div>
            <div className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
              {formatBig(high)}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-3 min-h-[76px]">
          {known !== undefined ? (
            <p className="text-sm text-foreground/80">
              <strong className="text-foreground">
                ES({n}) = {known}
              </strong>{' '}
              — {KNOWN_NOTES[n]}
            </p>
          ) : (
            <p className="text-sm text-foreground/80">
              <strong className="text-foreground">
                ES({n}) is unknown.
              </strong>{' '}
              The conjecture says {formatBig(low)}. Nobody has ruled out anything
              up to {formatBig(high)} — a factor of{' '}
              <span className="font-mono">{formatBig(high / low)}</span> of room.
            </p>
          )}
        </div>

        <p className="text-xs text-gray-500">
          The conjecture ES(n) = 2ⁿ⁻² + 1 matches all four known values, and the
          lower half of it is a theorem: Erdős and Szekeres built, in 1961, a set
          of 2ⁿ⁻² points with no convex n-gon. Only the upper half is open. In
          2016 Andrew Suk proved ES(n) ≤ 2ⁿ⁺ᵒ⁽ⁿ⁾, which settles the exponential
          rate — the base is 2 and not something larger — but the o(n) in the
          exponent is large enough that the bound does not beat the 2005 binomial
          until n is far past anything drawn here, so it is not plotted.
        </p>
      </div>
    </div>
  );
}
