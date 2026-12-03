'use client';

import React, { useMemo, useState } from 'react';
import { RAMSEY_VALUES } from '@/lib/ramsey/constants';
import {
  erdosBound,
  firstMomentThreshold,
  formatFromLog2,
  log2Expected,
  superscript,
} from './expectation';
import { LabeledSlider } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * Where the expected number of monochromatic k-cliques passes 1.
 *
 * The curve is C(n, k) · 2^(1 − C(k,2)) as a function of n, and its range is
 * absurd: for k = 25 it runs from 10^−90 to 10^22 over the plotted window.
 * Nothing on this chart is ever computed as a number. The y coordinate is
 * log₂ of the expectation, produced by log-gamma, and only converted to a
 * decimal when it is small enough to print. A direct evaluation would give
 * 0 at the left edge and Infinity at the right, and the crossing — the only
 * feature that matters — sits between two values neither of which a double
 * can hold.
 */

const K_MIN = 3;
const K_MAX = 25;

/** The real n at which the expectation equals 1, via the continuous log-gamma. */
function crossingPoint(k: number, threshold: number): number {
  let low = Math.max(k, threshold);
  let high = threshold + 1;
  if (log2Expected(low, k) >= 0) return low;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (log2Expected(mid, k) < 0) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export function ExpectationThreshold() {
  const [k, setK] = useState(8);

  const model = useMemo(() => {
    const threshold = firstMomentThreshold(k);
    const crossing = crossingPoint(k, threshold);
    const erdos = erdosBound(k);

    // A window either side of the crossing, wide enough to show the curve
    // sweeping through 1 but narrow enough that the decades stay readable.
    const xMin = Math.max(k, crossing / 8);
    const xMax = crossing * 4;

    const samples: Array<{ n: number; log10: number }> = [];
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const n = Math.exp(
        Math.log(xMin) + (i / steps) * (Math.log(xMax) - Math.log(xMin)),
      );
      samples.push({ n, log10: log2Expected(n, k) * Math.LN2 * Math.LOG10E });
    }

    const knownValue = RAMSEY_VALUES.find((v) => v.s === k && v.t === k);

    return { threshold, crossing, erdos, xMin, xMax, samples, knownValue };
  }, [k]);

  const width = 660;
  const height = 260;
  const padLeft = 54;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 30;

  const yValues = model.samples.map((s) => s.log10);
  const yLow = Math.min(...yValues);
  const yHigh = Math.max(...yValues);
  const yPad = (yHigh - yLow) * 0.08;

  const xScale = (n: number) =>
    padLeft +
    ((Math.log(n) - Math.log(model.xMin)) / (Math.log(model.xMax) - Math.log(model.xMin))) *
      (width - padLeft - padRight);
  const yScale = (log10: number) =>
    padTop +
    (1 - (log10 - (yLow - yPad)) / (yHigh + yPad - (yLow - yPad))) *
      (height - padTop - padBottom);

  const path = model.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${xScale(s.n).toFixed(2)},${yScale(s.log10).toFixed(2)}`)
    .join(' ');

  // Decade gridlines, thinned out so a 100-decade window does not turn black.
  const decadeStep = Math.max(1, Math.round((yHigh - yLow) / 8));
  const decades: number[] = [];
  for (
    let d = Math.ceil(yLow / decadeStep) * decadeStep;
    d <= yHigh;
    d += decadeStep
  ) {
    decades.push(d);
  }

  const xTicks = useMemo(() => {
    const ticks: number[] = [];
    const decadeLow = Math.floor(Math.log10(model.xMin));
    const decadeHigh = Math.ceil(Math.log10(model.xMax));
    for (let d = decadeLow; d <= decadeHigh; d++) {
      for (const m of [1, 2, 5]) {
        const value = m * Math.pow(10, d);
        if (value >= model.xMin && value <= model.xMax) ticks.push(value);
      }
    }
    return ticks;
  }, [model.xMin, model.xMax]);

  const erdosInWindow = model.erdos >= model.xMin && model.erdos <= model.xMax;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <LabeledSlider
        label="Clique size k"
        value={k}
        min={K_MIN}
        max={K_MAX}
        onValueChange={setK}
      />

      <div className="rounded-lg bg-muted/50 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full"
          role="img"
          aria-label={`Expected number of monochromatic ${k}-cliques against n, on a logarithmic scale`}
        >
          {decades.map((d) => (
            <g key={d}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={yScale(d)}
                y2={yScale(d)}
                className="stroke-gray-200 dark:stroke-gray-700"
                strokeWidth={1}
              />
              <text
                x={padLeft - 6}
                y={yScale(d) + 3}
                textAnchor="end"
                fontSize={9}
                className="fill-gray-500 dark:fill-gray-400"
              >
                10<SvgMathText>{superscript(d)}</SvgMathText>
              </text>
            </g>
          ))}

          {xTicks.map((t) => (
            <text
              key={t}
              x={xScale(t)}
              y={height - 14}
              textAnchor="middle"
              fontSize={9}
              className="fill-gray-500 dark:fill-gray-400"
            >
              {t >= 1000 ? `${t / 1000}k` : t}
            </text>
          ))}
          <text
            x={width - padRight}
            y={height - 3}
            textAnchor="end"
            fontSize={9}
            className="fill-gray-400 dark:fill-gray-500"
          >
            vertices n
          </text>

          {/* The line the whole argument turns on. */}
          {yLow < 0 && yHigh > 0 && (
            <>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={yScale(0)}
                y2={yScale(0)}
                className="stroke-emerald-500"
                strokeWidth={1.5}
              />
              <text
                x={padLeft + 4}
                y={yScale(0) - 5}
                fontSize={10}
                className="fill-emerald-600 dark:fill-emerald-400"
              >
                expected count = 1
              </text>
            </>
          )}

          {/* Everything left of here is proved safe. */}
          <rect
            x={padLeft}
            y={padTop}
            width={Math.max(0, xScale(model.crossing) - padLeft)}
            height={height - padTop - padBottom}
            className="fill-emerald-500"
            opacity={0.07}
          />

          <line
            x1={xScale(model.crossing)}
            x2={xScale(model.crossing)}
            y1={padTop}
            y2={height - padBottom}
            className="stroke-rose-500"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <text
            x={xScale(model.crossing) + 5}
            y={padTop + 11}
            fontSize={10}
            className="fill-rose-600 dark:fill-rose-400"
          >
            n = {model.threshold}
          </text>

          {erdosInWindow && (
            <>
              <line
                x1={xScale(model.erdos)}
                x2={xScale(model.erdos)}
                y1={padTop}
                y2={height - padBottom}
                className="stroke-sky-500"
                strokeWidth={1.5}
                strokeDasharray="2 4"
              />
              <text
                x={xScale(model.erdos) - 5}
                y={height - padBottom - 6}
                textAnchor="end"
                fontSize={10}
                className="fill-sky-600 dark:fill-sky-400"
              >
                <SvgMathText>{"2^(k/2)"}</SvgMathText>
              </text>
            </>
          )}

          <path d={path} fill="none" strokeWidth={2.5} className="stroke-rose-500" />
        </svg>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Readout
          value={model.threshold.toLocaleString()}
          label="largest n with expectation below 1"
        />
        <Readout
          value={Math.floor(model.erdos).toLocaleString()}
          label="Erdős's closed form ⌊2^(k/2)⌋"
        />
        <Readout
          value={formatFromLog2(log2Expected(model.threshold, k))}
          label={`expected count at n = ${model.threshold}`}
        />
        <Readout
          value={
            model.knownValue
              ? model.knownValue.lower.toLocaleString()
              : '—'
          }
          label={`best lower bound known for R(${k},${k})`}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        The curve is the expected number of monochromatic {k}-cliques in a random
        two-colouring of K<sub>n</sub>, drawn across{' '}
        <MathText>{Math.round(yHigh - yLow).toLocaleString()}</MathText> orders of magnitude. Anywhere
        in the green region the average is below 1, so a colouring with none must
        exist and R({k},{k}) is greater than {model.threshold}. The blue mark is
        the bound Erdős actually published — 2<sup>k/2</sup> is a deliberately loose
        simplification of the exact crossing, chosen because it is a formula
        rather than a search.
        {model.knownValue && (
          <>
            {' '}
            One page of probability gives {model.threshold}; every technique
            invented since has pushed the best known lower bound for R({k},{k})
            only as far as <MathText>{model.knownValue.lower.toLocaleString()}</MathText>.
          </>
        )}
      </p>
    </div>
  );
}

function Readout({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-lg font-bold font-mono text-module truncate">
        <MathText>{value}</MathText>
      </div>
      <div className="text-[10px] text-muted-foreground leading-tight"><MathText>{label}</MathText></div>
    </div>
  );
}
