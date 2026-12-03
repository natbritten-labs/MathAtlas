'use client';

import React, { useMemo, useState } from 'react';
import {
  KL_EXPONENT,
  LP_CEILING_EXPONENT,
  PACKING_RECORDS,
} from '@/lib/sphere-packing/constants';
import {
  ASYMPTOTIC_REGIME_START,
  boundExponent,
  boundGapExponent,
  kabatianskiiLevenshteinUpperBound,
  log2BallLowerBound,
  log2KlartagLowerBound,
  log2MinkowskiLowerBound,
  log2RogersLowerBound,
} from '@/lib/sphere-packing/highdim';
import {
  formatFromLog10,
  superscript,
} from '@/components/SpherePacking/HigherDimensions/format';
import { AXIS_COLOR, AXIS_TEXT, GRID_COLOR, KIND_COLOR } from './palette';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

// ---------------------------------------------------------------------------
// The Exponent Gap
// ---------------------------------------------------------------------------
// Everything here is plotted as the exponent c in density = 2^(−c·n), computed
// from the log-space bound functions so nothing underflows. The horizontal axis
// starts at ASYMPTOTIC_REGIME_START and never goes below it: these bounds are
// asymptotic statements and are simply false as numeric claims in small
// dimensions.
// ---------------------------------------------------------------------------

const N_MIN = ASYMPTOTIC_REGIME_START;
const N_MAX = 5000;
const LOG_MIN = Math.log10(N_MIN);
const LOG_MAX = Math.log10(N_MAX);
const SAMPLE_COUNT = 150;

const W = 660;
const H = 340;
const PAD = { l: 56, r: 22, t: 26, b: 46 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const RANGES = {
  full: { top: 0.55, bottom: 1.02, ticks: [0.6, 0.7, 0.8, 0.9, 1.0], digits: 1 },
  zoom: {
    top: 0.5955,
    bottom: 0.6075,
    ticks: [0.597, 0.599, 0.601, 0.603, 0.605, 0.607],
    digits: 3,
  },
} as const;

type RangeKey = keyof typeof RANGES;

interface Sample {
  n: number;
  klartag: number;
  ball: number;
  rogers: number;
  minkowski: number;
}

function buildSamples(): Sample[] {
  const out: Sample[] = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const n = Math.pow(10, LOG_MIN + ((LOG_MAX - LOG_MIN) * i) / (SAMPLE_COUNT - 1));
    out.push({
      n,
      klartag: boundExponent(log2KlartagLowerBound(n), n),
      ball: boundExponent(log2BallLowerBound(n), n),
      rogers: boundExponent(log2RogersLowerBound(n), n),
      minkowski: boundExponent(log2MinkowskiLowerBound(n), n),
    });
  }
  return out;
}

const X_TICKS = [100, 200, 500, 1000, 2000, 5000];

const LOWER_SERIES: { key: keyof Omit<Sample, 'n'>; label: string; opacity: number; dash?: string; width: number }[] = [
  { key: 'klartag', label: 'Klartag 2025, c·n²·2⁻ⁿ', opacity: 1, width: 2.5 },
  { key: 'ball', label: 'Ball 1992, 2(n−1)ζ(n)·2⁻ⁿ', opacity: 0.6, dash: '5 4', width: 1.5 },
  { key: 'rogers', label: 'Rogers 1947, c·n·2⁻ⁿ', opacity: 0.45, dash: '3 4', width: 1.5 },
  { key: 'minkowski', label: 'Minkowski 1905, ζ(n)·2¹⁻ⁿ', opacity: 0.3, dash: '2 4', width: 1.5 },
];

export function ExponentGap() {
  const [range, setRange] = useState<RangeKey>('full');
  const [logN, setLogN] = useState(3);

  const samples = useMemo(buildSamples, []);
  const n = Math.round(Math.pow(10, logN));

  const { top, bottom, ticks, digits } = RANGES[range];
  const xOf = (dim: number) =>
    PAD.l + ((Math.log10(dim) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * PLOT_W;
  const yOf = (c: number) => PAD.t + ((c - top) / (bottom - top)) * PLOT_H;
  const inView = (c: number) => c >= top && c <= bottom;

  const pathOf = (key: keyof Omit<Sample, 'n'>) => {
    const points = samples.filter((s) => inView(s[key]));
    if (points.length === 0) return '';
    return points
      .map(
        (s, i) =>
          `${i === 0 ? 'M' : 'L'}${xOf(s.n).toFixed(2)},${yOf(s[key]).toFixed(2)}`,
      )
      .join(' ');
  };

  /**
   * The region the true exponent is known to lie in: flat along the 2026
   * ceiling on top, back along the Klartag curve underneath.
   */
  const gapRegion =
    range === 'full'
      ? `M${xOf(N_MIN)},${yOf(LP_CEILING_EXPONENT)} L${xOf(N_MAX)},${yOf(
          LP_CEILING_EXPONENT,
        )} ${samples
          .slice()
          .reverse()
          .map((s) => `L${xOf(s.n).toFixed(2)},${yOf(s.klartag).toFixed(2)}`)
          .join(' ')} Z`
      : '';

  const klartagAtN = boundExponent(log2KlartagLowerBound(n), n);
  const gapExponent = boundGapExponent(n);
  const improvementExponent = (LP_CEILING_EXPONENT - KL_EXPONENT) * n;

  /** Why the curves stop at 100, stated with the numbers behind it. */
  const leech = PACKING_RECORDS.find((r) => r.dimension === 24);
  const klAt24 = kabatianskiiLevenshteinUpperBound(24);
  const nonsenseFactor = leech ? leech.density / klAt24 : 0;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Asymptotic exponents, dimension 100 to 5,000
        </span>
        <div className="flex rounded-md overflow-hidden border border-border">
          {(['full', 'zoom'] as const).map((mode) => (
            <ToggleButton
              pressed={range === mode}
              onPressedChange={() => setRange(mode)}
              key={mode}
            >
              {mode === 'full' ? 'Full range' : 'Zoom the upper bounds'}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="w-full bg-[#0a0a1a] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 340 }}
          role="img"
          aria-label="Asymptotic exponents of the best known upper and lower bounds against dimension"
        >
          {ticks.map((c) => (
            <g key={c}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={yOf(c)}
                y2={yOf(c)}
                stroke={GRID_COLOR}
                strokeWidth={1}
              />
              <text
                x={PAD.l - 8}
                y={yOf(c) + 3}
                textAnchor="end"
                fontSize="9"
                fill={AXIS_TEXT}
              >
                {c.toFixed(digits)}
              </text>
            </g>
          ))}

          {/* the window the truth is trapped in */}
          {range === 'full' ? (
            <path d={gapRegion} fill={KIND_COLOR.exact} opacity={0.12} />
          ) : (
            <rect
              x={PAD.l}
              y={yOf(KL_EXPONENT)}
              width={PLOT_W}
              height={yOf(LP_CEILING_EXPONENT) - yOf(KL_EXPONENT)}
              fill={KIND_COLOR.upper}
              opacity={0.25}
            />
          )}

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
          {X_TICKS.map((t) => (
            <text
              key={t}
              x={xOf(t)}
              y={PAD.t + PLOT_H + 14}
              textAnchor="middle"
              fontSize="9"
              fill={AXIS_TEXT}
            >
              {t.toLocaleString()}
            </text>
          ))}
          <text
            x={PAD.l + PLOT_W / 2}
            y={H - 8}
            textAnchor="middle"
            fontSize="9"
            fill={AXIS_TEXT}
          >
            dimension n (logarithmic)
          </text>
          <text
            x={13}
            y={PAD.t + PLOT_H / 2}
            fontSize="9"
            fill={AXIS_TEXT}
            textAnchor="middle"
            transform={`rotate(-90 13 ${PAD.t + PLOT_H / 2})`}
          >
            <SvgMathText>{"exponent c in density = 2^(−c·n)"}</SvgMathText>
          </text>

          {/* nothing is drawn to the left of here, and that is the point */}
          <line
            x1={PAD.l}
            x2={PAD.l}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="#f87171"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            strokeOpacity={0.8}
          />
          <text x={PAD.l + 6} y={PAD.t + PLOT_H - 8} fontSize="9" fill="#fca5a5">
            ◀ no curve is valid below n = 100 — see the note beneath the chart
          </text>

          {/* lower bounds */}
          {LOWER_SERIES.map((series) => {
            const d = pathOf(series.key);
            if (!d) return null;
            return (
              <path
                key={series.key}
                d={d}
                fill="none"
                stroke={KIND_COLOR.lower}
                strokeOpacity={series.opacity}
                strokeWidth={series.width}
                strokeDasharray={series.dash}
              />
            );
          })}

          {/* upper bounds */}
          {inView(KL_EXPONENT) && (
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={yOf(KL_EXPONENT)}
              y2={yOf(KL_EXPONENT)}
              stroke={KIND_COLOR.upper}
              strokeOpacity={0.55}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          )}
          {inView(LP_CEILING_EXPONENT) && (
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={yOf(LP_CEILING_EXPONENT)}
              y2={yOf(LP_CEILING_EXPONENT)}
              stroke={KIND_COLOR.upper}
              strokeWidth={2.5}
            />
          )}

          {/* labels */}
          {range === 'zoom' ? (
            <g>
              <text x={PAD.l + 10} y={yOf(KL_EXPONENT) - 6} fontSize="10" fill="#fdba74">
                1978, c = {KL_EXPONENT}
              </text>
              <text
                x={PAD.l + 10}
                y={yOf(LP_CEILING_EXPONENT) + 14}
                fontSize="10"
                fill="#fdba74"
              >
                2026, c = {LP_CEILING_EXPONENT}
              </text>
              <text
                x={W - PAD.r - 6}
                y={(yOf(KL_EXPONENT) + yOf(LP_CEILING_EXPONENT)) / 2 + 3}
                textAnchor="end"
                fontSize="10"
                fill="#fed7aa"
              >
                48 years of progress, 0.0053 of exponent
              </text>
            </g>
          ) : (
            <g>
              <text
                x={W - PAD.r - 6}
                y={yOf(LP_CEILING_EXPONENT) - 8}
                textAnchor="end"
                fontSize="10"
                fill="#fdba74"
              >
                upper bounds, 1978 and 2026 — 0.0053 apart
              </text>
              <text
                x={xOf(4000)}
                y={yOf(0.945)}
                textAnchor="end"
                fontSize="10"
                fill="#67e8f9"
              >
                lower bounds, all tending to c = 1
              </text>
              <text
                x={xOf(600)}
                y={yOf(0.76)}
                fontSize="11"
                fill="#c4b5fd"
              >
                everything true lives in here
              </text>
            </g>
          )}

          {/* cursor */}
          <line
            x1={xOf(n)}
            x2={xOf(n)}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="#f8fafc"
            strokeOpacity={0.3}
            strokeWidth={1}
          />
          {inView(klartagAtN) && (
            <circle cx={xOf(n)} cy={yOf(klartagAtN)} r={4} fill={KIND_COLOR.lower} />
          )}
          {inView(LP_CEILING_EXPONENT) && (
            <circle
              cx={xOf(n)}
              cy={yOf(LP_CEILING_EXPONENT)}
              r={4}
              fill={KIND_COLOR.upper}
            />
          )}
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Dimension n = {n.toLocaleString()}
          </label>
          <RangeInput
            min={LOG_MIN}
            max={LOG_MAX}
            step={0.002}
            value={logN}
            onChange={(e) => setLogN(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">
              Best upper bound
            </div>
            <div className="font-mono text-lg font-semibold text-orange-600 dark:text-orange-400">
              2<sup>−{LP_CEILING_EXPONENT}n</sup>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Best lower bound, as an exponent
            </div>
            <div className="font-mono text-lg font-semibold text-cyan-600 dark:text-cyan-400">
              {klartagAtN.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Width of the window
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              2{superscript(Math.round(gapExponent))}×
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Won by the 2026 result
            </div>
            <div className="font-mono text-lg font-semibold text-foreground">
              2{superscript(Math.round(improvementExponent))}×
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
          {LOWER_SERIES.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block w-4 h-0.5"
                style={{ backgroundColor: KIND_COLOR.lower, opacity: s.opacity }}
              />
              {s.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-4 h-0.5"
              style={{ backgroundColor: KIND_COLOR.upper }}
            />
            upper bounds, 1978 and 2026
          </span>
        </div>

        <div className="bg-red-50 dark:bg-red-900/15 border border-red-200 dark:border-red-900/40 rounded-lg p-3">
          <p className="text-xs text-foreground/80">
            <strong>Why the chart starts at 100.</strong> Every curve here is
            asymptotic: each is a statement about the exponent as n → ∞, carrying
            an unspecified constant or a (1 + o(1)) that vanishes only in the
            limit. Evaluate the 1978 upper bound at n = 24 and it returns{' '}
            {formatFromLog10(Math.log10(klAt24))}, which is about{' '}
            {nonsenseFactor.toFixed(0)} times <em>smaller</em> than the density the
            Leech lattice demonstrably achieves. The formula is not wrong — it
            simply says nothing at n = 24, and plotting it there would be a lie
            drawn to scale.
          </p>
        </div>

        <p className="text-xs text-gray-500">
          Read the axis as density: smaller c means denser, so upward is better
          packing. After the two headline results of 2025 and 2026, the densest
          possible packing in dimension {n.toLocaleString()} is known to lie
          somewhere between 2<sup>−{LP_CEILING_EXPONENT}n</sup> and roughly
          2<sup>−n</sup>. That is not a near miss. It is a window
          2{superscript(Math.round(gapExponent))} wide, and it has been widening,
          not narrowing, with every dimension you add.
        </p>
      </div>
    </div>
  );
}
