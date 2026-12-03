'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ASYMPTOTIC_REGIME_START,
  KLARTAG_DISPLAY_CONSTANT,
  klartagGainOverRogers,
  log2BallLowerBound,
  log2KlartagLowerBound,
  log2MinkowskiLowerBound,
  log2RogersLowerBound,
} from '@/lib/sphere-packing/highdim';
import { BOUNDS_TIMELINE } from '@/lib/sphere-packing/constants';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Lower Bound Ladder, 1905 to 2025
// ---------------------------------------------------------------------------
// Four lower bounds, 120 years apart, all of the form poly(n)·2^(−n). Plotted
// as raw log₂ densities they are indistinguishable: the shared 2^(−n) is so
// violent that a century of work is thinner than the ink. Divide it out and
// the real content appears — on a log-log axis the curves become straight
// lines of slope 0, 1 and 2, one line per power of n anybody has managed to
// win. That slope is the honest content of the chart; the vertical offsets
// depend on constants, one of which the 2025 paper never states.
// ---------------------------------------------------------------------------

const W = 680;
const H = 372;
const PAD = { l: 58, r: 20, t: 26, b: 52 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const N_MIN = ASYMPTOTIC_REGIME_START; // 100 — below this the bounds say nothing
const N_MAX = 10000;
const LOG_MIN = Math.log10(N_MIN);
const LOG_MAX = Math.log10(N_MAX);

const X_TICKS = [100, 200, 500, 1000, 2000, 5000, 10000];
const SAMPLES = 180;

type Mode = 'prefactor' | 'raw';

interface Curve {
  key: string;
  label: string;
  year: number;
  who: string;
  formula: string;
  colour: string;
  text: string;
  /** log₂ of the bound in dimension n. */
  log2: (n: number) => number;
  /** Power of n in the prefactor — the slope on the log-log axis. */
  power: number;
}

const CURVES: Curve[] = [
  {
    key: 'minkowski',
    label: 'Minkowski',
    year: 1905,
    who: 'Hermann Minkowski',
    formula: 'ζ(n)·2¹⁻ⁿ',
    colour: '#94a3b8',
    text: '#cbd5e1',
    log2: log2MinkowskiLowerBound,
    power: 0,
  },
  {
    key: 'rogers',
    label: 'Rogers',
    year: 1947,
    who: 'Claude Ambrose Rogers',
    formula: 'c·n·2⁻ⁿ',
    colour: '#22d3ee',
    text: '#67e8f9',
    log2: log2RogersLowerBound,
    power: 1,
  },
  {
    key: 'ball',
    label: 'Ball',
    year: 1992,
    who: 'Keith Ball',
    formula: '2(n−1)ζ(n)·2⁻ⁿ',
    colour: '#38bdf8',
    text: '#7dd3fc',
    log2: log2BallLowerBound,
    power: 1,
  },
  {
    key: 'klartag',
    label: 'Klartag',
    year: 2025,
    who: 'Bo’az Klartag',
    formula: 'c·n²·2⁻ⁿ',
    colour: '#a78bfa',
    text: '#c4b5fd',
    log2: log2KlartagLowerBound,
    power: 2,
  },
];

const xOfN = (n: number) =>
  PAD.l + ((Math.log10(n) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * PLOT_W;

const nOfX = (x: number) =>
  Math.pow(10, LOG_MIN + ((x - PAD.l) / PLOT_W) * (LOG_MAX - LOG_MIN));

/** Prefactor view: log₂ of the bound with the shared 2⁻ⁿ divided out. */
const PREFACTOR_TOP = 28;
const PREFACTOR_BOTTOM = -1;
/** Raw view: log₂ of the density itself. */
const RAW_TOP = 0;
const RAW_BOTTOM = -N_MAX;

function yOfValue(value: number, mode: Mode): number {
  const top = mode === 'prefactor' ? PREFACTOR_TOP : RAW_TOP;
  const bottom = mode === 'prefactor' ? PREFACTOR_BOTTOM : RAW_BOTTOM;
  return PAD.t + ((top - value) / (top - bottom)) * PLOT_H;
}

const Y_TICKS: Record<Mode, number[]> = {
  prefactor: [0, 5, 10, 15, 20, 25],
  raw: [0, -2500, -5000, -7500, -10000],
};

/** Axis labels get a real minus sign rather than a hyphen. */
function formatTick(value: number): string {
  return value < 0
    ? `−${Math.abs(value).toLocaleString()}`
    : value.toLocaleString();
}

/** The plotted quantity, in each of the two views. */
function valueOf(curve: Curve, n: number, mode: Mode): number {
  const log2 = curve.log2(n);
  return mode === 'prefactor' ? log2 + n : log2;
}

/**
 * One label per distinct power of n, hung on the highest curve carrying it —
 * Ball rather than Rogers for slope 1, since the two are parallel.
 */
const SLOPE_LABELS = ['klartag', 'ball', 'minkowski'].map(
  (key) => CURVES.find((c) => c.key === key) as Curve,
);

const ROGERS_EVENT = BOUNDS_TIMELINE.find((e) => e.year === 1947);
const KLARTAG_EVENT = BOUNDS_TIMELINE.find((e) => e.year === 2025);

export function LowerBoundLadder() {
  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef(false);
  const [mode, setMode] = useState<Mode>('prefactor');
  const [dimension, setDimension] = useState(1000);

  /** One polyline per bound, plus the ribbon between Rogers and Klartag. */
  const { paths, bandPath } = useMemo(() => {
    const sampleN = (i: number) =>
      Math.pow(10, LOG_MIN + ((LOG_MAX - LOG_MIN) * i) / SAMPLES);
    const points: Record<string, Array<[number, number]>> = {};
    const out: Record<string, string> = {};

    for (const curve of CURVES) {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const n = sampleN(i);
        pts.push([xOfN(n), yOfValue(valueOf(curve, n, mode), mode)]);
      }
      points[curve.key] = pts;
      out[curve.key] = pts
        .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
        .join(' ');
    }

    const top = points.klartag;
    const bottom = points.rogers;
    const band = [
      ...top.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`),
      ...[...bottom]
        .reverse()
        .map(([x, y]) => `L${x.toFixed(2)},${y.toFixed(2)}`),
      'Z',
    ].join(' ');

    return { paths: out, bandPath: band };
  }, [mode]);

  const gain = klartagGainOverRogers(dimension);

  const setFromClientX = useCallback((clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const n = nOfX(Math.min(PAD.l + PLOT_W, Math.max(PAD.l, x)));
    setDimension(Math.round(Math.min(N_MAX, Math.max(N_MIN, n))));
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      draggingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setFromClientX(e.clientX);
    },
    [setFromClientX],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!draggingRef.current) return;
      setFromClientX(e.clientX);
    },
    [setFromClientX],
  );

  const endDrag = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const markerX = xOfN(dimension);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Lower bounds on packing density, 1905–2025
        </span>
        <div className="flex gap-1.5">
          {(
            [
              ['prefactor', '2⁻ⁿ divided out'],
              ['raw', 'raw log₂ density'],
            ] as Array<[Mode, string]>
          ).map(([value, label]) => (
            <ToggleButton
              pressed={mode === value}
              onPressedChange={() => setMode(value)}
              key={value}
            >
              {label}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="w-full bg-[#0a0a16] overflow-x-auto">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full touch-none select-none"
          style={{ minWidth: 340 }}
          role="img"
          aria-label="Lower bounds on sphere packing density from Minkowski 1905 to Klartag 2025, plotted in log space against dimension"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {/* horizontal gridlines */}
          {Y_TICKS[mode].map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={yOfValue(tick, mode)}
                y2={yOfValue(tick, mode)}
                stroke="#1e293b"
                strokeWidth={1}
              />
              <text
                x={PAD.l - 8}
                y={yOfValue(tick, mode) + 3}
                textAnchor="end"
                fontSize="9"
                fill="#64748b"
              >
                {formatTick(tick)}
              </text>
            </g>
          ))}

          {/* vertical gridlines at the decade-ish dimensions */}
          {X_TICKS.map((tick) => (
            <g key={tick}>
              <line
                x1={xOfN(tick)}
                x2={xOfN(tick)}
                y1={PAD.t}
                y2={PAD.t + PLOT_H}
                stroke="#152033"
                strokeWidth={1}
              />
              <text
                x={xOfN(tick)}
                y={PAD.t + PLOT_H + 15}
                textAnchor="middle"
                fontSize="9"
                fill="#64748b"
              >
                {tick.toLocaleString()}
              </text>
            </g>
          ))}

          {/* axes */}
          <line
            x1={PAD.l}
            x2={PAD.l}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="#334155"
            strokeWidth={1}
          />
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={PAD.t + PLOT_H}
            y2={PAD.t + PLOT_H}
            stroke="#334155"
            strokeWidth={1}
          />
          <text
            x={PAD.l + PLOT_W / 2}
            y={H - 8}
            textAnchor="middle"
            fontSize="9"
            fill="#64748b"
          >
            dimension n — logarithmic, starting where these bounds start meaning
            something
          </text>
          <text
            x={13}
            y={PAD.t + PLOT_H / 2}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            transform={`rotate(-90 13 ${PAD.t + PLOT_H / 2})`}
          >
            {mode === 'prefactor'
              ? 'log₂(density × 2ⁿ) — the polynomial factor alone'
              : 'log₂(density) — the bound itself'}
          </text>

          {/* the widening gain Klartag opens over Rogers */}
          {mode === 'prefactor' && (
            <path d={bandPath} fill="#a78bfa" opacity={0.09} />
          )}

          {/* the curves */}
          {CURVES.map((curve) => (
            <path
              key={curve.key}
              d={paths[curve.key]}
              fill="none"
              stroke={curve.colour}
              strokeWidth={curve.key === 'klartag' ? 2.8 : 2}
              strokeOpacity={mode === 'raw' ? 0.85 : 1}
            />
          ))}

          {/* the dimension marker */}
          <line
            x1={markerX}
            x2={markerX}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="#f8fafc"
            strokeOpacity={0.35}
            strokeWidth={1}
          />
          {CURVES.map((curve) => (
            <circle
              key={`dot-${curve.key}`}
              cx={markerX}
              cy={yOfValue(valueOf(curve, dimension, mode), mode)}
              r={4}
              fill={curve.colour}
              stroke="#0a0a16"
              strokeWidth={1.5}
            />
          ))}

          {/* slope annotations, which are the honest content of the picture */}
          {mode === 'prefactor' && (
            <g>
              {SLOPE_LABELS.map((curve) => (
                <text
                  key={`slope-${curve.key}`}
                  x={W - PAD.r - 6}
                  y={yOfValue(valueOf(curve, N_MAX, mode), mode) - 8}
                  textAnchor="end"
                  fontSize="10"
                  fill={curve.text}
                >
                  slope {curve.power} —{' '}
                  {curve.power === 0
                    ? 'no factor of n'
                    : curve.power === 1
                      ? 'one factor of n'
                      : 'two factors of n'}
                </text>
              ))}
            </g>
          )}

          {mode === 'raw' && (
            <text
              x={PAD.l + 12}
              y={PAD.t + 20}
              fontSize="10"
              fill="#94a3b8"
            >
              all four curves are here — 120 years of progress, thinner than the
              line
            </text>
          )}
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">
            Dimension
          </span>
          <RangeInput
            min={0}
            max={1000}
            step={1}
            value={Math.round(
              ((Math.log10(dimension) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 1000,
            )}
            onChange={(e) =>
              setDimension(
                Math.round(
                  Math.pow(
                    10,
                    LOG_MIN + (Number(e.target.value) / 1000) * (LOG_MAX - LOG_MIN),
                  ),
                ),
              )
            }
            className="flex-1 min-w-[160px]"
            aria-label="Choose a dimension"
          />
          <span className="font-mono text-sm text-module w-20 text-right">
            n = {dimension.toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-[11px] text-muted-foreground">
              Klartag ÷ Rogers
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              {gain >= 1000
                ? `${Math.round(gain).toLocaleString()}×`
                : `${gain.toFixed(1)}×`}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">
              that multiplier ÷ n
            </div>
            <div className="font-mono text-lg font-semibold text-cyan-600 dark:text-cyan-400">
              {(gain / dimension).toFixed(3)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">
              Shape of the gain
            </div>
            <div className="font-mono text-lg font-semibold text-foreground">
              ∝ n
            </div>
          </div>
        </div>

        <p className="text-sm text-foreground/80">
          In dimension {dimension.toLocaleString()}, and at the constants plotted
          here, the 2025 bound sits about{' '}
          <strong>
            {gain >= 1000 ? Math.round(gain).toLocaleString() : gain.toFixed(0)}×
          </strong>{' '}
          above the method of 1947 — that many more spheres in the same volume.
          The middle number is the one to trust: divide the multiplier by n and
          it does not move at all, whatever dimension you pick. The gain is not a
          better constant, it is one more whole factor of the dimension, and{' '}
          <em>that</em> is the part the theorem asserts.
        </p>

        <div className="grid gap-2 sm:grid-cols-2">
          {CURVES.map((curve) => (
            <div
              key={curve.key}
              className="flex items-center gap-2 text-xs text-foreground/80"
              title={curve.who}
            >
              <span
                className="inline-block w-3 h-3 rounded-sm shrink-0"
                style={{ backgroundColor: curve.colour }}
              />
              <span className="font-medium">
                {curve.label} {curve.year}
              </span>
              <span className="font-mono text-muted-foreground">
                {curve.formula}
              </span>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          <strong>What this chart is and is not.</strong> Every bound here has
          the form poly(n)·2⁻ⁿ, so on the raw axis they lie on top of one
          another: the exponential collapse dwarfs everything. Dividing 2⁻ⁿ out
          is what makes 120 years visible at all, and on a logarithmic dimension
          axis the surviving curves are straight lines whose{' '}
          <em>slope</em> counts the powers of n — 0 for Minkowski, 1 for Rogers
          and Ball, 2 for Klartag. That slope is a theorem. The vertical
          positions are not: Rogers&rsquo; constant is quoted here as 2/e, and
          Klartag&rsquo;s theorem states its bound with an unspecified absolute
          constant c &gt; 0, so the value {KLARTAG_DISPLAY_CONSTANT} plotted for
          it is a display choice made to give the curve somewhere to sit. Read
          the shape of the improvement, never its absolute height. The axis also
          starts at n = {ASYMPTOTIC_REGIME_START} because all of these are
          asymptotic statements that say nothing in low dimensions.
        </p>

        {ROGERS_EVENT && KLARTAG_EVENT && (
          <div className="grid gap-2 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-cyan-200 dark:border-cyan-500/25 bg-cyan-50 dark:bg-cyan-500/10 p-3">
              <div className="font-semibold text-cyan-800 dark:text-cyan-200">
                {ROGERS_EVENT.year} · {ROGERS_EVENT.title}
              </div>
              <p className="text-foreground/80 mt-1">
                {ROGERS_EVENT.summary}
              </p>
            </div>
            <div className="rounded-lg border border-violet-200 dark:border-violet-500/25 bg-violet-50 dark:bg-violet-500/10 p-3">
              <div className="font-semibold text-violet-800 dark:text-violet-200">
                {KLARTAG_EVENT.year} · {KLARTAG_EVENT.title}
              </div>
              <p className="text-foreground/80 mt-1">
                {KLARTAG_EVENT.summary}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
