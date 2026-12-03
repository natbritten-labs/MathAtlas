'use client';

import React, { useMemo, useState } from 'react';
import {
  CGMS_BASE,
  ERDOS_LOWER_BASE,
  ERDOS_SZEKERES_BASE,
  GNNW_BASE,
  RAMSEY_VALUES,
} from '@/lib/ramsey/constants';
import { fromLog10, superscript } from './format';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

// ---------------------------------------------------------------------------
// The diagonal bound race
// ---------------------------------------------------------------------------
// Everything here is carried as log10(bound) = k · log10(base). 4^1000 has 603
// digits and would come back as Infinity if anyone were careless enough to
// evaluate it, so nothing on this chart is ever exponentiated.
// ---------------------------------------------------------------------------

const W = 700;
const H = 380;
const PAD = { l: 62, r: 116, t: 28, b: 50 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const K_MIN = 2;
const RANGES = [20, 100, 1000];

const CURVES = [
  {
    id: 'es',
    base: ERDOS_SZEKERES_BASE,
    label: '4ᵏ',
    who: 'Erdős–Szekeres 1935',
    colour: '#fb923c',
    dash: undefined as string | undefined,
  },
  {
    id: 'cgms',
    base: CGMS_BASE,
    label: '3.993ᵏ',
    who: 'Campos–Griffiths–Morris–Sahasrabudhe 2023',
    colour: '#fbbf24',
    dash: '5 4',
  },
  {
    id: 'gnnw',
    base: GNNW_BASE,
    label: '3.8ᵏ',
    who: 'Gupta–Ndiaye–Norin–Wei 2024',
    colour: '#fde047',
    dash: undefined,
  },
];

const LOWER = {
  base: ERDOS_LOWER_BASE,
  label: '√2ᵏ',
  who: 'Erdős 1947',
  colour: '#38bdf8',
};

const DIAGONALS = RAMSEY_VALUES.filter((v) => v.s === v.t);

export function DiagonalBoundRace() {
  const [kMax, setKMax] = useState(100);
  const [k, setK] = useState(40);

  const kClamped = Math.min(Math.max(k, K_MIN), kMax);
  const logTop = kMax * Math.log10(ERDOS_SZEKERES_BASE);

  const xOf = (value: number) =>
    PAD.l + ((value - K_MIN) / (kMax - K_MIN)) * PLOT_W;
  const yOf = (log10Value: number) =>
    PAD.t + PLOT_H - (Math.min(log10Value, logTop) / logTop) * PLOT_H;

  const lineOf = (base: number) => {
    const slope = Math.log10(base);
    return {
      x1: xOf(K_MIN),
      y1: yOf(K_MIN * slope),
      x2: xOf(kMax),
      y2: yOf(kMax * slope),
    };
  };

  const decades = useMemo(() => {
    const stepSize = 10 ** Math.max(0, Math.floor(Math.log10(logTop / 6)));
    const out: number[] = [];
    for (let d = 0; d <= logTop; d += stepSize) out.push(d);
    return out;
  }, [logTop]);

  const logLower = kClamped * Math.log10(LOWER.base);
  const logES = kClamped * Math.log10(ERDOS_SZEKERES_BASE);
  const logCGMS = kClamped * Math.log10(CGMS_BASE);
  const logGNNW = kClamped * Math.log10(GNNW_BASE);
  const logGap = logGNNW - logLower;

  const showKnown = kMax <= 20;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Where R(k,k) is allowed to live
        </span>
        <span className="font-mono text-sm text-module">
          k = {kClamped}
        </span>
      </div>

      <div className="w-full bg-[#12070c] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 360 }}
          role="img"
          aria-label="Logarithmic chart of the lower and upper bounds on the diagonal Ramsey number against k"
        >
          {/* decade gridlines */}
          {decades.map((d) => (
            <g key={d}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={yOf(d)}
                y2={yOf(d)}
                stroke="rgba(255,255,255,0.06)"
              />
              <text
                x={PAD.l - 8}
                y={yOf(d) + 3}
                textAnchor="end"
                fontSize="9"
                fill="#8b7580"
              >
                <SvgMathText>{d === 0 ? '1' : `10${superscript(d)}`}</SvgMathText>
              </text>
            </g>
          ))}

          {/* the region nobody has ruled out */}
          <polygon
            points={`${xOf(K_MIN)},${yOf(K_MIN * Math.log10(LOWER.base))} ${xOf(kMax)},${yOf(kMax * Math.log10(LOWER.base))} ${xOf(kMax)},${yOf(kMax * Math.log10(GNNW_BASE))} ${xOf(K_MIN)},${yOf(K_MIN * Math.log10(GNNW_BASE))}`}
            fill="rgba(244,63,94,0.12)"
          />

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

          {/* upper envelopes */}
          {CURVES.map((c) => {
            const l = lineOf(c.base);
            return (
              <line
                key={c.id}
                x1={l.x1}
                y1={l.y1}
                x2={l.x2}
                y2={l.y2}
                stroke={c.colour}
                strokeWidth={2}
                strokeDasharray={c.dash}
              />
            );
          })}

          {/* the lower envelope */}
          <line
            x1={lineOf(LOWER.base).x1}
            y1={lineOf(LOWER.base).y1}
            x2={lineOf(LOWER.base).x2}
            y2={lineOf(LOWER.base).y2}
            stroke={LOWER.colour}
            strokeWidth={2.5}
          />

          {/* curve labels, stacked so the two near-identical upper lines separate */}
          <text x={W - PAD.r + 6} y={yOf(kMax * Math.log10(4)) + 2} fontSize="10" fill="#fb923c">
            4ᵏ
          </text>
          <text x={W - PAD.r + 26} y={yOf(kMax * Math.log10(4)) + 2} fontSize="9" fill="#fbbf24">
            = 3.993ᵏ here
          </text>
          <text
            x={W - PAD.r + 6}
            y={yOf(kMax * Math.log10(GNNW_BASE)) + 12}
            fontSize="10"
            fill="#fde047"
          >
            3.8ᵏ
          </text>
          <text
            x={W - PAD.r + 6}
            y={yOf(kMax * Math.log10(LOWER.base)) + 3}
            fontSize="10"
            fill={LOWER.colour}
          >
            √2ᵏ
          </text>

          {/* what is actually known, when the scale allows it */}
          {showKnown &&
            DIAGONALS.filter((v) => v.s >= K_MIN && v.s <= kMax).map((v) => (
              <g key={v.s}>
                <line
                  x1={xOf(v.s)}
                  x2={xOf(v.s)}
                  y1={yOf(Math.log10(v.lower))}
                  y2={yOf(Math.log10(v.upper))}
                  stroke="#e2e8f0"
                  strokeWidth={3}
                  strokeLinecap="round"
                  opacity={0.85}
                />
                <circle
                  cx={xOf(v.s)}
                  cy={yOf(Math.log10(v.lower))}
                  r={2.5}
                  fill="#e2e8f0"
                />
              </g>
            ))}
          {showKnown && (
            <text x={PAD.l + 8} y={PAD.t + PLOT_H - 12} fontSize="9" fill="#e2e8f0">
              white bars: everything actually known about R(k,k)
            </text>
          )}

          {/* the chosen k */}
          <line
            x1={xOf(kClamped)}
            x2={xOf(kClamped)}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="rgba(255,255,255,0.3)"
          />
          <circle cx={xOf(kClamped)} cy={yOf(logLower)} r={4} fill={LOWER.colour} />
          <circle cx={xOf(kClamped)} cy={yOf(logGNNW)} r={4} fill="#fde047" />

          <text
            x={PAD.l + PLOT_W / 2}
            y={H - 12}
            textAnchor="middle"
            fontSize="9"
            fill="#8b7580"
          >
            k — the size of the monochromatic clique you are trying to force
          </text>
          <text
            x={14}
            y={PAD.t + PLOT_H / 2}
            fontSize="9"
            fill="#8b7580"
            textAnchor="middle"
            transform={`rotate(-90 14 ${PAD.t + PLOT_H / 2})`}
          >
            R(k,k), logarithmic
          </text>

          {/* x ticks */}
          {[K_MIN, Math.round(kMax / 4), Math.round(kMax / 2), Math.round((3 * kMax) / 4), kMax].map(
            (tick) => (
              <text
                key={tick}
                x={xOf(tick)}
                y={PAD.t + PLOT_H + 15}
                textAnchor="middle"
                fontSize="9"
                fill="#8b7580"
              >
                {tick}
              </text>
            ),
          )}
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Plot k up to</span>
          {RANGES.map((r) => (
            <ToggleButton
              pressed={kMax === r}
              onPressedChange={() => {
                setKMax(r);
                setK((current) => Math.min(Math.max(current, K_MIN), r));
              }}
              key={r}
              className="font-mono"
            >
              {r}
            </ToggleButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground w-8">k =</span>
          <RangeInput
            min={K_MIN}
            max={kMax}
            step={1}
            value={kClamped}
            onChange={(e) => setK(Number(e.target.value))}
            className="flex-1 min-w-[160px]"
            aria-label="Choose k"
          />
          <span className="font-mono text-sm text-foreground w-12 text-right">
            {kClamped}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">
              R({kClamped},{kClamped}) &gt;
            </div>
            <div className="font-mono text-sm font-semibold text-sky-600 dark:text-sky-400">
              <MathText>{fromLog10(logLower)}</MathText>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">1935: 4ᵏ</div>
            <div className="font-mono text-sm font-semibold text-orange-600 dark:text-orange-400">
              <MathText>{fromLog10(logES)}</MathText>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">2023: 3.993ᵏ</div>
            <div className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400">
              <MathText>{fromLog10(logCGMS)}</MathText>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">2024: 3.8ᵏ</div>
            <div className="font-mono text-sm font-semibold text-yellow-600 dark:text-yellow-400">
              <MathText>{fromLog10(logGNNW)}</MathText>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-0.5"
              style={{ backgroundColor: LOWER.colour }}
            />
            <MathText>{LOWER.label}</MathText> — <MathText>{LOWER.who}</MathText>
          </span>
          {CURVES.map((c) => (
            <span key={c.id} className="flex items-center gap-1.5">
              <span
                className="inline-block w-3 h-0.5"
                style={{ backgroundColor: c.colour }}
              />
              <MathText>{c.label}</MathText> — <MathText>{c.who}</MathText>
            </span>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-sm text-foreground/80">
            At k = {kClamped} the two sides differ by a factor of{' '}
            <span className="font-mono text-module">
              <MathText>{fromLog10(logGap)}</MathText>
            </span>
            . The breakthrough moved the upper bound down by a factor of{' '}
            <span className="font-mono"><MathText>{fromLog10(logES - logCGMS)}</MathText></span>, and
            the 2024 refinement by{' '}
            <span className="font-mono"><MathText>{fromLog10(logES - logGNNW)}</MathText></span> — real
            progress, and nowhere near enough to reach the blue line.
          </p>
        </div>

        <p className="text-xs text-gray-500">
          Every bound here is exponential in k, so on a logarithmic axis they are
          all straight lines and the only thing that distinguishes them is the
          slope. That is why 4ᵏ and 3.993ᵏ are drawn on top of each other: their
          slopes differ in the fourth decimal place. The honest summary is the
          shaded wedge. Erdős offered $100 for a proof that lim R(k,k)<sup>1/k</sup>{' '}
          exists at all, and $250 for its value. Ninety years on, nobody knows
          whether the limit exists; all that is proven is that it would have to
          lie between √2 ≈ 1.414 and 3.8. Both prizes stand.
        </p>
      </div>
    </div>
  );
}
