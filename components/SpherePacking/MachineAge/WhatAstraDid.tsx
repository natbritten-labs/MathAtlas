'use client';

import React, { useState } from 'react';
import {
  KL_EXPONENT,
  LP_ASYMPTOTIC_LIMIT,
  LP_CEILING_EXPONENT,
} from '@/lib/sphere-packing/constants';
import {
  boundExponent,
  log2KlartagLowerBound,
} from '@/lib/sphere-packing/highdim';
import {
  formatFromLog10,
  superscript,
} from '@/components/SpherePacking/HigherDimensions/format';
import { AXIS_TEXT, KIND_COLOR } from './palette';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

// ---------------------------------------------------------------------------
// What the 2026 result actually was
// ---------------------------------------------------------------------------
// The improvement is a sliver on the exponent axis and an exponentially large
// factor in density. Both statements are true, and the demo shows them side by
// side rather than picking the flattering one.
// ---------------------------------------------------------------------------

const W = 660;
const H = 142;
const PAD = { l: 24, r: 24, t: 52, b: 40 };
const BAR_H = 28;
const PLOT_W = W - PAD.l - PAD.r;

const C_LEFT = 0.55;
const C_RIGHT = 1.05;

const DELTA = LP_CEILING_EXPONENT - KL_EXPONENT;

const LOG_MIN = 2;
const LOG_MAX = 4;

const PRESETS = [100, 500, 1000, 5000, 10000];

const xOf = (c: number) =>
  PAD.l + ((c - C_LEFT) / (C_RIGHT - C_LEFT)) * PLOT_W;

export function WhatAstraDid() {
  const [logN, setLogN] = useState(3);
  const n = Math.round(Math.pow(10, logN));

  const klartagExponent = boundExponent(log2KlartagLowerBound(n), n);
  const log2Old = -KL_EXPONENT * n;
  const log2New = -LP_CEILING_EXPONENT * n;
  const ratioLog2 = log2Old - log2New; // = DELTA · n
  const relativeMove = (DELTA / KL_EXPONENT) * 100;

  const zones = [
    {
      key: 'old',
      from: C_LEFT,
      to: KL_EXPONENT,
      fill: KIND_COLOR.upper,
      opacity: 0.4,
      label: 'ruled out in 1978',
    },
    {
      key: 'new',
      from: KL_EXPONENT,
      to: LP_CEILING_EXPONENT,
      fill: '#fde68a',
      opacity: 1,
      label: '',
    },
    {
      key: 'open',
      from: LP_CEILING_EXPONENT,
      to: klartagExponent,
      fill: KIND_COLOR.exact,
      opacity: 0.22,
      label: 'nobody knows',
    },
    {
      key: 'built',
      from: klartagExponent,
      to: C_RIGHT,
      fill: KIND_COLOR.lower,
      opacity: 0.3,
      label: 'already built',
    },
  ];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          The size of the 2026 improvement, measured two ways
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4">
        <div className="rounded-lg border-l-4 border-border bg-muted/50 p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
            What it did not do
          </div>
          <p className="text-sm text-foreground/80">
            It found no packing. Not one sphere was moved, no dimension was
            solved, and the densest arrangement known in any dimension is exactly
            what it was the day before.
          </p>
        </div>
        <div className="rounded-lg border-l-4 border-orange-400 bg-orange-50 dark:bg-orange-900/15 p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-300 mb-1">
            What it did do
          </div>
          <p className="text-sm text-foreground/80">
            It determined the exact asymptotic limit of the Cohn–Elkies linear
            programming bound: LP<sub>d</sub><sup>2/d</sup> → e/(2π) ≈{' '}
            {LP_ASYMPTOTIC_LIMIT.toFixed(4)} as d → ∞.
          </p>
        </div>
        <div className="rounded-lg border-l-4 border-violet-400 bg-primary/10 p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-module mb-1">
            What that pins down
          </div>
          <p className="text-sm text-foreground/80">
            A density exponent of {LP_CEILING_EXPONENT}, up from{' '}
            {KL_EXPONENT} — and simultaneously a ceiling: no argument of this
            family, however cleverly built, can ever do better.
          </p>
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-lg bg-muted/50 border border-border p-3 font-mono text-sm">
          <span className="text-muted-foreground">
            lim<sub>d→∞</sub> LP<sub>d</sub><sup>2/d</sup>
          </span>
          <span className="text-gray-400">=</span>
          <span className="text-module">e/(2π)</span>
          <span className="text-gray-400">≈</span>
          <span className="text-foreground">
            {LP_ASYMPTOTIC_LIMIT.toFixed(6)}
          </span>
          <span className="text-gray-400 px-1">→</span>
          <span className="text-muted-foreground">−½·log₂ =</span>
          <span className="text-foreground">
            {(-Math.log2(LP_ASYMPTOTIC_LIMIT) / 2).toFixed(7)}
          </span>
          <span className="text-gray-400 px-1">→</span>
          <span className="text-orange-600 dark:text-orange-400">
            density ≤ 2<sup>−{LP_CEILING_EXPONENT}·n</sup>
          </span>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          The whole result is that arrow. Everything downstream of it — the new
          exponent, and the proof that the method can never beat it — follows from
          knowing the limit exactly rather than approximately.
        </p>
      </div>

      <div className="w-full bg-[#0a0a1a] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 340 }}
          role="img"
          aria-label="The exponent axis divided into the region ruled out in 1978, the sliver added in 2026, the open region, and the region already achieved"
        >
          {zones.map((z) => (
            <rect
              key={z.key}
              x={xOf(z.from)}
              y={PAD.t}
              width={Math.max(0, xOf(z.to) - xOf(z.from))}
              height={BAR_H}
              fill={z.fill}
              opacity={z.opacity}
            />
          ))}

          {/* zone labels, skipping the sliver which gets a callout instead */}
          {zones
            .filter((z) => z.label)
            .map((z) => (
              <text
                key={`lbl-${z.key}`}
                x={(xOf(z.from) + xOf(z.to)) / 2}
                y={PAD.t + BAR_H / 2 + 4}
                textAnchor="middle"
                fontSize="10"
                fill="#e2e8f0"
              >
                {z.label}
              </text>
            ))}

          {/* the 2026 sliver, drawn honestly and then pointed at */}
          <path
            d={`M${(xOf(KL_EXPONENT) + xOf(LP_CEILING_EXPONENT)) / 2},${PAD.t - 4} L${
              (xOf(KL_EXPONENT) + xOf(LP_CEILING_EXPONENT)) / 2 + 30
            },${PAD.t - 18}`}
            stroke="#fde68a"
            strokeWidth={1}
            fill="none"
          />
          <text
            x={(xOf(KL_EXPONENT) + xOf(LP_CEILING_EXPONENT)) / 2 + 34}
            y={PAD.t - 15}
            fontSize="10"
            fill="#fde68a"
          >
            2026 adds this sliver: {DELTA.toFixed(7)} of exponent
          </text>

          {/* boundary ticks */}
          {[
            { c: KL_EXPONENT, text: String(KL_EXPONENT), color: '#fdba74' },
            {
              c: LP_CEILING_EXPONENT,
              text: String(LP_CEILING_EXPONENT),
              color: '#fdba74',
            },
            {
              c: klartagExponent,
              text: `${klartagExponent.toFixed(4)} (built, n = ${n.toLocaleString()})`,
              color: '#67e8f9',
            },
          ].map((tick, i) => (
            <g key={tick.text}>
              <line
                x1={xOf(tick.c)}
                x2={xOf(tick.c)}
                y1={PAD.t}
                y2={PAD.t + BAR_H + 6}
                stroke={tick.color}
                strokeWidth={1}
              />
              <text
                x={xOf(tick.c)}
                y={PAD.t + BAR_H + (i === 0 ? 18 : i === 1 ? 30 : 18)}
                textAnchor={i === 2 ? 'end' : i === 0 ? 'end' : 'start'}
                fontSize="9"
                fill={tick.color}
              >
                {tick.text}
              </text>
            </g>
          ))}

          <text x={PAD.l} y={18} fontSize="9" fill={AXIS_TEXT}>
            denser ◀
          </text>
          <text x={W - PAD.r} y={18} textAnchor="end" fontSize="9" fill={AXIS_TEXT}>
            ▶ sparser
          </text>
          <text
            x={PAD.l + PLOT_W / 2}
            y={18}
            textAnchor="middle"
            fontSize="9"
            fill={AXIS_TEXT}
          >
            <SvgMathText>{"the exponent c in density = 2^(−c·n)"}</SvgMathText>
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Compare the two bounds in dimension n = {n.toLocaleString()}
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

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ToggleButton
              pressed={n === p}
              onPressedChange={() => setLogN(Math.log10(p))}
              key={p}
              className="font-mono"
            >
              n = {p.toLocaleString()}
            </ToggleButton>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">
              Allowed by 1978
            </div>
            <div className="font-mono text-base font-semibold text-foreground">
              {formatFromLog10(log2Old * Math.LN2 / Math.LN10)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Allowed by 2026
            </div>
            <div className="font-mono text-base font-semibold text-orange-600 dark:text-orange-400">
              {formatFromLog10(log2New * Math.LN2 / Math.LN10)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Slack removed
            </div>
            <div className="font-mono text-base font-semibold text-module">
              2{superscript(Math.round(ratioLog2))}×
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Movement in the exponent
            </div>
            <div className="font-mono text-base font-semibold text-foreground">
              +{relativeMove.toFixed(2)}%
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Both readings are honest and they point in opposite directions. As a
          fraction of the exponent the gain is {relativeMove.toFixed(2)}% — the
          yellow sliver above, barely wide enough to see. As a fraction of the
          densities involved it is 2<sup>{DELTA.toFixed(7)}·n</sup>, which in
          dimension {n.toLocaleString()} means the 2026 bound forbids{' '}
          {formatFromLog10((ratioLog2 * Math.LN2) / Math.LN10)} times more density
          than the 1978 bound did. A tiny move in an exponent is never a tiny
          move.
        </p>

        <div className="bg-amber-50 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-900/40 rounded-lg p-3">
          <p className="text-xs text-foreground/80">
            <strong>On verification.</strong> This result shipped as one of ten,
            each with a proof written in Lean 4 and published in a public
            repository, <code className="font-mono">openai/ten-proofs</code>. A
            Lean proof that compiles has been checked line by line by a machine
            whose logic is itself checked, which is a stronger guarantee than most
            published mathematics carries. It is not the same thing as acceptance
            by the mathematical community: at announcement none of the ten had
            been through conventional peer review, and what a referee supplies —
            that the statement proved is the statement that matters, that the
            definitions say what they appear to say, that the result belongs in
            the literature — is not something a proof checker is asked to do.
            Both facts are worth holding at once.
          </p>
        </div>
      </div>
    </div>
  );
}
