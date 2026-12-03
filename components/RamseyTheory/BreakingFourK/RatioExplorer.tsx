'use client';

import React, { useMemo, useState } from 'react';
import { CGMS_BASE, ERDOS_SZEKERES_BASE, GNNW_BASE } from '@/lib/ramsey/constants';
import { fromLog10, superscript } from './format';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

// ---------------------------------------------------------------------------
// A 0.175% change that is a major theorem
// ---------------------------------------------------------------------------
// Two framings of the same result, both honest, pulling in opposite directions.
// The ratio is held as log10((4/base)^k) = k · log10(4/base) throughout, which
// is the only way to say anything about k = 100,000 without producing Infinity.
// ---------------------------------------------------------------------------

const W = 700;
const H = 300;
const PAD = { l: 58, r: 24, t: 24, b: 44 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const K_RANGES = [1000, 10000, 100000];

const OPTIONS = [
  {
    id: 'cgms',
    base: CGMS_BASE,
    label: '3.993ᵏ',
    year: 2023,
    who: 'Campos, Griffiths, Morris and Sahasrabudhe',
    colour: '#fbbf24',
  },
  {
    id: 'gnnw',
    base: GNNW_BASE,
    label: '3.8ᵏ',
    year: 2024,
    who: 'Gupta, Ndiaye, Norin and Wei',
    colour: '#fde047',
  },
];

/** log10 of (4/base)^k, the factor by which the new bound beats the old one. */
const logRatio = (base: number, k: number) =>
  k * Math.log10(ERDOS_SZEKERES_BASE / base);

/** Smallest k at which the ratio reaches 10^target. */
const kForRatio = (base: number, target: number) =>
  Math.ceil(target / Math.log10(ERDOS_SZEKERES_BASE / base));

const MILESTONES = [1, 6, 100];

/** Round a raw axis step up to the nearest 1, 2 or 5 times a power of ten. */
function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const multiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return multiplier * magnitude;
}

export function RatioExplorer() {
  const [optionIndex, setOptionIndex] = useState(0);
  const [kMax, setKMax] = useState(1000);
  const [k, setK] = useState(1000);

  const option = OPTIONS[optionIndex];
  const kClamped = Math.min(Math.max(k, 1), kMax);

  const percentDrop = ((ERDOS_SZEKERES_BASE - option.base) / ERDOS_SZEKERES_BASE) * 100;
  const logNow = logRatio(option.base, kClamped);
  const logOld = kClamped * Math.log10(ERDOS_SZEKERES_BASE);
  const logNew = kClamped * Math.log10(option.base);

  // The vertical scale follows whichever bound is selected, so the smaller of
  // the two improvements is never squashed into the axis.
  const yTop = logRatio(option.base, kMax);

  const xOf = (value: number) => PAD.l + (value / kMax) * PLOT_W;
  const yOf = (logValue: number) =>
    PAD.t + PLOT_H - (Math.min(logValue, yTop) / yTop) * PLOT_H;

  /** Where each line leaves the top of the plot, so nothing is drawn bent. */
  const endOf = (base: number) =>
    Math.min(kMax, yTop / Math.log10(ERDOS_SZEKERES_BASE / base));

  const gridSteps = useMemo(() => {
    const step = niceStep(yTop / 5);
    const count = Math.floor(yTop / step);
    return Array.from({ length: count + 1 }, (_, i) => i * step);
  }, [yTop]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Two honest ways to describe the same theorem
        </span>
        <span className="font-mono text-sm text-module">
          k = <MathText>{kClamped.toLocaleString()}</MathText>
        </span>
      </div>

      {/* framing one: the base barely moved */}
      <div className="px-4 py-4 border-b border-border">
        <div className="text-xs text-muted-foreground mb-2">
          Framing one — the base, drawn to scale
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-muted-foreground w-14">
              4
            </span>
            <div className="flex-1 h-4 bg-secondary rounded overflow-hidden">
              <div className="h-full bg-orange-400 dark:bg-orange-500" style={{ width: '100%' }} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-muted-foreground w-14">
              {option.base}
            </span>
            <div className="flex-1 h-4 bg-secondary rounded overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${(option.base / ERDOS_SZEKERES_BASE) * 100}%`,
                  backgroundColor: option.colour,
                }}
              />
            </div>
          </div>
        </div>
        <p className="mt-2 text-sm text-foreground/80">
          The base fell by{' '}
          <strong className="text-module">
            <MathText>{percentDrop.toFixed(3)}</MathText>%
          </strong>
          . On this picture the {option.year} theorem of <MathText>{option.who}</MathText> is almost
          invisible.
        </p>
      </div>

      {/* framing two: the ratio explodes */}
      <div className="px-4 pt-4 text-xs text-muted-foreground">
        Framing two — the factor (4 / {option.base})ᵏ, plotted as its number of
        digits
      </div>

      <div className="w-full bg-[#12070c] mt-2 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 340 }}
          role="img"
          aria-label={`Chart of how many digits the ratio between 4 to the k and ${option.base} to the k has, against k`}
        >
          {gridSteps.map((v) => (
            <g key={v}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={yOf(v)}
                y2={yOf(v)}
                stroke="rgba(255,255,255,0.06)"
              />
              <text
                x={PAD.l - 8}
                y={yOf(v) + 3}
                textAnchor="end"
                fontSize="9"
                fill="#8b7580"
              >
                <SvgMathText>{v === 0
                  ? '1'
                  : Number.isInteger(v)
                    ? `10${superscript(v)}`
                    : fromLog10(v, 1)}</SvgMathText>
              </text>
            </g>
          ))}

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

          {/* both bases, so the difference in slope is visible */}
          {OPTIONS.map((o, i) => (
            <line
              key={o.id}
              x1={xOf(0)}
              y1={yOf(0)}
              x2={xOf(endOf(o.base))}
              y2={yOf(logRatio(o.base, endOf(o.base)))}
              stroke={o.colour}
              strokeWidth={i === optionIndex ? 2.5 : 1.5}
              strokeOpacity={i === optionIndex ? 1 : 0.4}
              strokeDasharray={i === optionIndex ? undefined : '5 4'}
            />
          ))}

          {/* the chosen k */}
          <line
            x1={xOf(kClamped)}
            x2={xOf(kClamped)}
            y1={PAD.t}
            y2={PAD.t + PLOT_H}
            stroke="rgba(255,255,255,0.3)"
          />
          <circle cx={xOf(kClamped)} cy={yOf(logNow)} r={4.5} fill={option.colour} />
          <text
            x={Math.min(W - PAD.r - 8, xOf(kClamped) + 8)}
            y={Math.max(PAD.t + 12, yOf(logNow) - 8)}
            fontSize="10"
            fill="#fecdd3"
            textAnchor={xOf(kClamped) > W - PAD.r - 120 ? 'end' : 'start'}
          >
            <SvgMathText>{fromLog10(logNow)}</SvgMathText>× smaller
          </text>

          {OPTIONS.map((o, i) => (
            <text
              key={`label-${o.id}`}
              x={Math.min(W - PAD.r - 6, xOf(endOf(o.base)) - 6)}
              y={yOf(logRatio(o.base, endOf(o.base))) + (i === optionIndex ? 14 : -6)}
              textAnchor="end"
              fontSize="10"
              fill={o.colour}
              opacity={i === optionIndex ? 1 : 0.55}
            >
              4ᵏ / {o.base}ᵏ
            </text>
          ))}

          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <text
              key={f}
              x={xOf(f * kMax)}
              y={PAD.t + PLOT_H + 15}
              textAnchor="middle"
              fontSize="9"
              fill="#8b7580"
            >
              <SvgMathText>{Math.round(f * kMax).toLocaleString()}</SvgMathText>
            </text>
          ))}
          <text
            x={PAD.l + PLOT_W / 2}
            y={H - 10}
            textAnchor="middle"
            fontSize="9"
            fill="#8b7580"
          >
            k
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {OPTIONS.map((o, i) => (
            <ToggleButton
              pressed={i === optionIndex}
              onPressedChange={() => setOptionIndex(i)}
              key={o.id}
            >
              {o.year}: <MathText>{o.label}</MathText>
            </ToggleButton>
          ))}
          <span className="ml-auto text-xs text-muted-foreground">
            k up to
          </span>
          {K_RANGES.map((r) => (
            <ToggleButton
              pressed={kMax === r}
              onPressedChange={() => {
                setKMax(r);
                setK((current) => Math.min(current, r));
              }}
              key={r}
              className="font-mono"
            >
              <MathText>{r.toLocaleString()}</MathText>
            </ToggleButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground w-8">k =</span>
          <RangeInput
            min={1}
            max={kMax}
            step={1}
            value={kClamped}
            onChange={(e) => setK(Number(e.target.value))}
            className="flex-1 min-w-[160px]"
            aria-label="Choose k"
          />
          <span className="font-mono text-sm text-foreground w-20 text-right">
            <MathText>{kClamped.toLocaleString()}</MathText>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">
              4ᵏ, digits
            </div>
            <div className="font-mono text-lg font-semibold text-orange-600 dark:text-orange-400">
              <MathText>{Math.floor(logOld + 1).toLocaleString()}</MathText>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              {option.base}ᵏ, digits
            </div>
            <div className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
              <MathText>{Math.floor(logNew + 1).toLocaleString()}</MathText>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              The new bound is smaller by
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              <MathText>{fromLog10(logNow)}</MathText>×
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-3 space-y-1.5">
          {MILESTONES.map((m) => (
            <p key={m} className="text-sm text-foreground/80">
              The factor reaches{' '}
              <span className="font-mono text-module">
                <MathText>{m === 1 ? '10' : `10${superscript(m)}`}</MathText>
              </span>{' '}
              at k ={' '}
              <span className="font-mono">
                <MathText>{kForRatio(option.base, m).toLocaleString()}</MathText>
              </span>
              .
            </p>
          ))}
        </div>

        <p className="text-xs text-gray-500">
          Both framings are true and neither is the whole story. Shaving 0.175%
          off the base is, at k = 1,000, worth a factor of about 5.8 — you would
          not notice it in the digit count. But the factor is (4/3.993)ᵏ, and an
          exponential in k does not stay small: by k ={' '}
          <MathText>{kForRatio(CGMS_BASE, 100).toLocaleString()}</MathText> it exceeds a googol. That is the difference between improving a bound and changing
          its rate, and it is the reason a theorem worth 0.175% took eighty-eight
          years and a new algorithm.
        </p>
      </div>
    </div>
  );
}
