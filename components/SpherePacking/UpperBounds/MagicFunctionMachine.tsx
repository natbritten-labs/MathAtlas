'use client';

import React, { useState, useMemo } from 'react';
import {
  evaluateF,
  evaluateFHat,
  checkLP,
  optimalTwoTermCoefficients,
  hasViableLeadingTerm,
} from '@/lib/sphere-packing/lpbound';
import { PACKING_RECORDS } from '@/lib/sphere-packing/constants';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Operate the Cohn–Elkies bound by hand.
 *
 * The reader shapes a radial function, watches its Fourier transform respond,
 * and sees the two sign conditions pass or fail. When both hold, the function
 * certifies that no packing anywhere in that dimension beats a number.
 */

const DIMENSIONS = [2, 3, 8, 24];
const TERMS = 4;
const PLOT_MAX = 2.6;
const SAMPLES = 220;

export function MagicFunctionMachine() {
  const [dimension, setDimension] = useState(8);
  const [coefficients, setCoefficients] = useState<number[]>(() => [
    ...optimalTwoTermCoefficients(8),
    0,
    0,
  ]);

  const check = useMemo(() => checkLP(coefficients, dimension), [coefficients, dimension]);

  const truth = PACKING_RECORDS.find((r) => r.dimension === dimension);

  const curves = useMemo(() => {
    const f: Array<[number, number]> = [];
    const fHat: Array<[number, number]> = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const radius = (i / SAMPLES) * PLOT_MAX;
      f.push([radius, evaluateF(coefficients, dimension, radius)]);
      fHat.push([radius, evaluateFHat(coefficients, dimension, radius)]);
    }
    return { f, fHat };
  }, [coefficients, dimension]);

  const setCoefficient = (index: number, value: number) => {
    setCoefficients((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const reset = (d: number) => {
    setDimension(d);
    setCoefficients([...optimalTwoTermCoefficients(d), 0, 0]);
  };

  // Shared plotting helpers.
  const W = 320;
  const H = 130;
  const plot = (points: Array<[number, number]>) => {
    const values = points.map((p) => p[1]);
    const maxAbs = Math.max(...values.map(Math.abs), 1e-9);
    const toX = (r: number) => (r / PLOT_MAX) * W;
    const toY = (v: number) => H / 2 - (v / maxAbs) * (H / 2 - 8);
    return {
      path: points
        .map(([r, v], i) => `${i === 0 ? 'M' : 'L'} ${toX(r).toFixed(2)} ${toY(v).toFixed(2)}`)
        .join(' '),
      zeroY: toY(0),
      toX,
      maxAbs,
    };
  };

  const fPlot = plot(curves.f);
  const fHatPlot = plot(curves.fHat);

  const ratio = check.bound && truth ? check.bound / truth.density : null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      {/* Dimension selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Dimension</span>
        {DIMENSIONS.map((d) => (
          <ToggleButton pressed={dimension === d} onPressedChange={() => reset(d)} key={d}>
            {d}
          </ToggleButton>
        ))}
      </div>

      {/* The two plots */}
      <div className="grid md:grid-cols-2 gap-4">
        {[
          {
            title: 'f — must be ≤ 0 beyond r',
            data: fPlot,
            ok: check.fConditionHolds,
            color: '#a78bfa',
            shadeAbove: false,
          },
          {
            title: 'f̂ — must be ≥ 0 everywhere',
            data: fHatPlot,
            ok: check.fHatConditionHolds,
            color: '#22d3ee',
            shadeAbove: true,
          },
        ].map((panel) => (
          <div key={panel.title}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">{panel.title}</span>
              <span
                className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                  panel.ok
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                }`}
              >
                {panel.ok ? 'satisfied' : 'violated'}
              </span>
            </div>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full bg-muted/50 rounded-lg"
            >
              {/* The forbidden half-plane */}
              <rect
                x="0"
                y={panel.shadeAbove ? panel.data.zeroY : 0}
                width={W}
                height={panel.shadeAbove ? H - panel.data.zeroY : panel.data.zeroY}
                fill={panel.ok ? 'rgba(148,163,184,0.07)' : 'rgba(244,63,94,0.12)'}
              />
              <line
                x1="0"
                x2={W}
                y1={panel.data.zeroY}
                y2={panel.data.zeroY}
                stroke="currentColor"
                className="text-gray-400 dark:text-gray-600"
                strokeWidth="0.7"
              />
              {/* r marker on the f panel */}
              {!panel.shadeAbove && check.r !== null && check.r < PLOT_MAX && (
                <>
                  <line
                    x1={panel.data.toX(check.r)}
                    x2={panel.data.toX(check.r)}
                    y1="0"
                    y2={H}
                    stroke="#fbbf24"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={panel.data.toX(check.r) + 4}
                    y="12"
                    fontSize="9"
                    fill="#fbbf24"
                  >
                    r = {check.r.toFixed(3)}
                  </text>
                </>
              )}
              <path d={panel.data.path} fill="none" stroke={panel.color} strokeWidth="1.8" />
            </svg>
          </div>
        ))}
      </div>

      {/* Coefficient sliders */}
      <div className="space-y-2">
        {Array.from({ length: TERMS }, (_, k) => (
          <div key={k} className="flex items-center gap-3">
            <label className="text-xs font-mono text-muted-foreground w-8 shrink-0">
              c{k}
            </label>
            <RangeInput
              min={k === 0 ? 0.1 : -0.6}
              max={k === 0 ? 2 : 0.6}
              step={0.002}
              value={coefficients[k] ?? 0}
              onChange={(e) => setCoefficient(k, parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="text-xs font-mono text-muted-foreground w-14 text-right">
              {(coefficients[k] ?? 0).toFixed(3)}
            </span>
          </div>
        ))}
      </div>

      {/* Verdict */}
      <div className="rounded-lg bg-muted/50 p-3">
        {check.bound !== null ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <div className="text-base font-bold font-mono text-module">
                {(check.bound * 100).toPrecision(4)}%
              </div>
              <div className="text-[10px] text-muted-foreground">
                certified upper bound
              </div>
            </div>
            <div>
              <div className="text-base font-bold font-mono text-amber-600 dark:text-amber-400">
                {truth ? `${(truth.density * 100).toPrecision(4)}%` : '—'}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {truth?.proven ? 'proven optimum' : 'best packing known'}
              </div>
            </div>
            <div>
              <div className="text-base font-bold font-mono text-foreground/80">
                {ratio ? `${ratio.toFixed(2)}×` : '—'}
              </div>
              <div className="text-[10px] text-muted-foreground">
                how far off
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-rose-600 dark:text-rose-400">
            {!hasViableLeadingTerm(coefficients)
              ? 'No bound: the highest nonzero coefficient sits at an even index. For large radii the two conditions then demand that the same number be both ≤ 0 and ≥ 0, so no tuning can rescue it — the leading term has to be an odd one.'
              : 'No bound: one of the two sign conditions is violated, so this function certifies nothing.'}
          </p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Both conditions green means a theorem: no packing in {dimension} dimensions,
        lattice or otherwise, exceeds that percentage. The sliders move a
        combination of Laguerre functions, chosen because each is its own
        Fourier transform up to sign — so f̂ is computed exactly rather than
        numerically. Getting from here to the exact answer in dimensions 8 and
        24 took functions built from modular forms, with double roots at every
        distance occurring in the lattice, and thirteen years of searching.
      </p>
    </div>
  );
}
