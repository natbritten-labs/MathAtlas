'use client';

import React, { useMemo, useState } from 'react';
import { CGMS_BASE, ERDOS_SZEKERES_BASE, GNNW_BASE } from '@/lib/ramsey/constants';
import { MathText, SvgMathText } from '@/components/shared/MathText';

// ---------------------------------------------------------------------------
// Eighty-eight years of not moving the base
// ---------------------------------------------------------------------------
// The only quantity on which all of these results are comparable is the k-th
// root of the bound. For everything proven between 1935 and 2020 that root
// still tends to 4; the constants hidden inside those savings are unspecified,
// so the curves themselves are not plottable and are not plotted. The one
// exact curve — the 1935 binomial — is drawn, and it does all the arguing.
// ---------------------------------------------------------------------------

const W = 700;
const H = 340;
const PAD = { l: 52, r: 118, t: 24, b: 46 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const LOG_K_MIN = 1.4;
const LOG_K_MAX = 7;
const BASE_MIN = 3.3;
const BASE_MAX = 4.04;

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

function logGamma(z: number): number {
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  const x = z - 1;
  let a = LANCZOS[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/**
 * The k-th root of the 1935 bound, C(2k−2, k−1)^(1/k). Computed from log-gamma
 * because the binomial coefficient itself passes 10^300 around k = 500.
 */
function base1935(k: number): number {
  return Math.exp((logGamma(2 * k - 1) - 2 * logGamma(k)) / k);
}

/** Smallest k at which the 1935 bound stops beating a flat base. */
function crossingK(target: number): number {
  let lo = 10;
  let hi = 1e8;
  for (let i = 0; i < 80; i++) {
    const mid = Math.sqrt(lo * hi);
    if (base1935(mid) < target) lo = mid;
    else hi = mid;
  }
  return Math.round(Math.sqrt(lo * hi));
}

interface Result {
  year: number;
  who: string;
  bound: string;
  saving: string;
  limit: string;
  movedBase: boolean;
  note: string;
}

const RESULTS: Result[] = [
  {
    year: 1935,
    who: 'Erdős and Szekeres',
    bound: 'R(k,k) ≤ C(2k−2, k−1)',
    saving: 'about √k',
    limit: '4',
    movedBase: false,
    note:
      'Count neighbourhoods. Every vertex splits the rest into its red and its blue side, and one of the two must be large; recursing gives the central binomial coefficient, which is 4ᵏ divided by roughly √k. Fourteen lines of argument, and the shape of it survived every attack for the next eighty-eight years.',
  },
  {
    year: 1988,
    who: 'Andrew Thomason',
    bound: 'R(k,k) ≤ k^(−1/2+o(1)) · 4ᵏ',
    saving: 'polynomial in k',
    limit: '4',
    movedBase: false,
    note:
      'The first improvement of any kind, half a century after the original. It shaves a further power of k off the front. On the k-th root — the only scale on which exponential bounds compare — a polynomial factor is worth nothing at all, because k^c raised to the power 1/k tends to 1.',
  },
  {
    year: 2009,
    who: 'David Conlon',
    bound: 'R(k,k) ≤ k^(−c·log k / log log k) · 4ᵏ',
    saving: 'superpolynomial, still subexponential',
    limit: '4',
    movedBase: false,
    note:
      'A genuinely new argument, and the saving is more than any fixed power of k. It is still not exponential, so the k-th root is still 4. This is the closest anyone came before 2023, and it is the clearest illustration of the obstruction: the technique could remove more and more of the polynomial, and never a fraction of the exponent.',
  },
  {
    year: 2020,
    who: 'Ashwin Sah',
    bound: 'R(k,k) ≤ e^(−c·(log k)²) · 4ᵏ',
    saving: 'quasi-polynomial',
    limit: '4',
    movedBase: false,
    note:
      'Sah optimised Conlon’s method to what its authors believed was its limit. The saving grew again. The base did not. At this point the natural reading was that 4 might be the truth, and that the lower bound was the side that had to move.',
  },
  {
    year: 2023,
    who: 'Campos, Griffiths, Morris and Sahasrabudhe',
    bound: 'R(k,k) ≤ (4 − ε)ᵏ, ε = 2⁻⁷',
    saving: 'a fraction of the exponent',
    limit: '≤ 3.993',
    movedBase: true,
    note:
      'The book algorithm. Instead of extending a clique one vertex at a time, it grows a book — a clique together with a whole set of vertices joined to all of it — and the accounting of how the red density drifts as the book grows is what buys a constant off the base. It is the first change to the exponential rate since 1935.',
  },
  {
    year: 2024,
    who: 'Gupta, Ndiaye, Norin and Wei',
    bound: 'R(k,k) ≤ 3.8^(k+o(k))',
    saving: 'more of the exponent',
    limit: '≤ 3.8',
    movedBase: true,
    note:
      'Once the barrier was gone, the parameters of the book algorithm could be tuned. The base fell again within a year — which is the usual pattern after a barrier falls, and a reason to expect 3.8 is not the end of it either.',
  },
];

const xOf = (logK: number) =>
  PAD.l + ((logK - LOG_K_MIN) / (LOG_K_MAX - LOG_K_MIN)) * PLOT_W;
const yOf = (base: number) =>
  PAD.t + PLOT_H - ((base - BASE_MIN) / (BASE_MAX - BASE_MIN)) * PLOT_H;

export function WhyItWasHard() {
  const [active, setActive] = useState(4);
  const current = RESULTS[active];

  const curve = useMemo(() => {
    const points: string[] = [];
    for (let i = 0; i <= 140; i++) {
      const logK = LOG_K_MIN + ((LOG_K_MAX - LOG_K_MIN) * i) / 140;
      const value = base1935(10 ** logK);
      points.push(
        `${i === 0 ? 'M' : 'L'}${xOf(logK)},${yOf(Math.min(BASE_MAX, Math.max(BASE_MIN, value)))}`,
      );
    }
    return points.join(' ');
  }, []);

  const sliver = useMemo(() => {
    const top: string[] = [];
    for (let i = 0; i <= 140; i++) {
      const logK = LOG_K_MIN + ((LOG_K_MAX - LOG_K_MIN) * i) / 140;
      top.push(`${xOf(logK)},${yOf(ERDOS_SZEKERES_BASE)}`);
    }
    const bottom: string[] = [];
    for (let i = 140; i >= 0; i--) {
      const logK = LOG_K_MIN + ((LOG_K_MAX - LOG_K_MIN) * i) / 140;
      bottom.push(
        `${xOf(logK)},${yOf(Math.min(BASE_MAX, Math.max(BASE_MIN, base1935(10 ** logK))))}`,
      );
    }
    return `M${top.join(' L')} L${bottom.join(' L')} Z`;
  }, []);

  const cross3993 = useMemo(() => crossingK(CGMS_BASE), []);
  const cross38 = useMemo(() => crossingK(GNNW_BASE), []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          The k-th root of the bound
        </span>
        <span className="font-mono text-sm text-module">
          {current.year} → <MathText>{current.limit}</MathText>
        </span>
      </div>

      <div className="w-full bg-[#12070c] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 360 }}
          role="img"
          aria-label="Chart of the k-th root of the 1935 Ramsey upper bound against k, converging to 4, with the 2023 and 2024 bases drawn as flat lines below it"
        >
          {/* horizontal gridlines */}
          {[3.4, 3.6, 3.8, 4.0].map((b) => (
            <g key={b}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={yOf(b)}
                y2={yOf(b)}
                stroke="rgba(255,255,255,0.06)"
              />
              <text
                x={PAD.l - 8}
                y={yOf(b) + 3}
                textAnchor="end"
                fontSize="9"
                fill="#8b7580"
              >
                <SvgMathText>{b.toFixed(1)}</SvgMathText>
              </text>
            </g>
          ))}

          {/* the sliver every 1986–2020 improvement lives inside */}
          <path d={sliver} fill="rgba(251,146,60,0.13)" />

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

          {/* the ceiling nobody could get under */}
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={yOf(ERDOS_SZEKERES_BASE)}
            y2={yOf(ERDOS_SZEKERES_BASE)}
            stroke="#fb923c"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <text x={W - PAD.r + 6} y={yOf(ERDOS_SZEKERES_BASE) + 3} fontSize="10" fill="#fb923c">
            4 — the limit of
          </text>
          <text x={W - PAD.r + 6} y={yOf(ERDOS_SZEKERES_BASE) + 15} fontSize="10" fill="#fb923c">
            every bound to 2020
          </text>

          {/* the 1935 binomial, exactly */}
          <path d={curve} fill="none" stroke="#fdba74" strokeWidth={2.5} />

          {/* the post-2023 bases */}
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={yOf(CGMS_BASE)}
            y2={yOf(CGMS_BASE)}
            stroke="#fbbf24"
            strokeWidth={2}
          />
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={yOf(GNNW_BASE)}
            y2={yOf(GNNW_BASE)}
            stroke="#fde047"
            strokeWidth={2}
          />
          <text x={W - PAD.r + 6} y={yOf(CGMS_BASE) - 4} fontSize="10" fill="#fbbf24">
            3.993 (2023)
          </text>
          <text x={W - PAD.r + 6} y={yOf(GNNW_BASE) + 3} fontSize="10" fill="#fde047">
            3.8 (2024)
          </text>

          {/* where the old bound is finally overtaken */}
          {[
            { k: cross38, base: GNNW_BASE, colour: '#fde047' },
            { k: cross3993, base: CGMS_BASE, colour: '#fbbf24' },
          ].map((mark) => (
            <circle
              key={mark.k}
              cx={xOf(Math.log10(mark.k))}
              cy={yOf(mark.base)}
              r={4}
              fill={mark.colour}
            />
          ))}

          <text x={PAD.l + 8} y={PAD.t + 14} fontSize="9" fill="#fdba74">
            shaded: everything proven between 1986 and 2020 — below 4ᵏ, same limit
          </text>

          {/* x ticks, decade by decade */}
          <text
            x={xOf(LOG_K_MIN)}
            y={PAD.t + PLOT_H + 15}
            textAnchor="middle"
            fontSize="9"
            fill="#8b7580"
          >
            25
          </text>
          {[2, 3, 4, 5, 6, 7].map((d) => (
            <text
              key={d}
              x={xOf(d)}
              y={PAD.t + PLOT_H + 15}
              textAnchor="middle"
              fontSize="9"
              fill="#8b7580"
            >
              10<SvgMathText>{'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]}</SvgMathText>
            </text>
          ))}
          <text
            x={PAD.l + PLOT_W / 2}
            y={H - 10}
            textAnchor="middle"
            fontSize="9"
            fill="#8b7580"
          >
            k, logarithmic
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-muted-foreground">
                <th className="text-left py-1 pr-3 font-medium">Year</th>
                <th className="text-left py-1 pr-3 font-medium">Bound</th>
                <th className="text-left py-1 pr-3 font-medium">Saving over 4ᵏ</th>
                <th className="text-left py-1 font-medium">k-th root</th>
              </tr>
            </thead>
            <tbody>
              {RESULTS.map((r, i) => (
                <tr
                  key={r.year}
                  onClick={() => setActive(i)}
                  className={`cursor-pointer border-t border-border transition-colors ${
                    i === active
                      ? 'bg-primary/10'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  <td className="py-1.5 pr-3 font-mono text-foreground">
                    {r.year}
                  </td>
                  <td className="py-1.5 pr-3 font-mono text-foreground/80 whitespace-nowrap">
                    <MathText>{r.bound}</MathText>
                  </td>
                  <td className="py-1.5 pr-3 text-foreground/80">
                    <MathText>{r.saving}</MathText>
                  </td>
                  <td
                    className={`py-1.5 font-mono font-semibold ${
                      r.movedBase
                        ? 'text-module'
                        : 'text-muted-foreground'
                    }`}
                  >
                    <MathText>{r.limit}</MathText>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-border bg-card p-3 min-h-[112px]">
          <div className="flex flex-wrap items-baseline gap-2 mb-1">
            <span className="font-mono text-sm font-semibold text-foreground">
              {current.year}
            </span>
            <span className="text-xs text-muted-foreground">
              <MathText>{current.who}</MathText>
            </span>
            {current.movedBase && (
              <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide bg-primary/10 text-module">
                base moved
              </span>
            )}
          </div>
          <p className="text-sm text-foreground/80"><MathText>{current.note}</MathText></p>
        </div>

        <p className="text-xs text-gray-500">
          One curve on that chart is exact: the k-th root of the 1935 binomial
          coefficient, which climbs towards 4 and never reaches it. Everything
          proven between 1986 and 2020 sits somewhere in the shaded sliver
          underneath — below 4ᵏ, with the same limit — and none of those curves is
          drawn, because the constants inside them were never specified and any
          plot would be an invention. Note where the dots sit: the old binomial
          bound is numerically smaller than 3.8ᵏ until k ≈{' '}
          <MathText>{cross38.toLocaleString()}</MathText> and smaller than 3.993ᵏ until k ≈{' '}
          <MathText>{cross3993.toLocaleString()}</MathText>. The 2023 theorem is an asymptotic
          statement, and for every k anyone will ever compute with, the 1935
          bound is still the better number. What changed is the rate.
        </p>
      </div>
    </div>
  );
}
