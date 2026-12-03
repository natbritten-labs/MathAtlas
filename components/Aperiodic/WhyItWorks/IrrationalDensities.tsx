'use client';

/**
 * The densities a periodic tiling could not have.
 *
 * A tiling with a period has a fundamental domain: a finite patch that repeats.
 * Every ratio you can measure in such a tiling — how many H per T, how many hats
 * are reflected — is therefore a ratio of two integers counted inside that one
 * patch. It is rational, necessarily.
 *
 * The hat tiling's ratios are not. They are the left eigenvector of the
 * substitution matrix, and this component shows the power iteration walking on
 * to them along with the closed forms they land on: one third for H, and
 * root 5 minus 2 for P, and so on. Nothing rational is anywhere near.
 */

import React, { useMemo, useState } from 'react';

import { METATILES, type Metatile } from '@/lib/aperiodic/metatiles';
import {
  GOLDEN_RATIO,
  INFLATION_EIGENVALUE,
  HATS_DRAWN_PER_METATILE,
  limitingProportions,
  reflectedHatRatio,
  substituteRepeatedly,
  totalMetatiles,
} from '@/lib/aperiodic/substitution';
import { RangeInput } from '@/components/shared/DemoControls';

const CLOSED_FORM: Record<Metatile, { text: string; value: number }> = {
  H: { text: '1/3', value: 1 / 3 },
  T: { text: '1 / (3φ⁴)', value: 1 / (3 * GOLDEN_RATIO ** 4) },
  P: { text: '√5 − 2', value: Math.sqrt(5) - 2 },
  F: { text: '2 − φ', value: 2 - GOLDEN_RATIO },
};

const STEPS = 12;

export function IrrationalDensities() {
  const [step, setStep] = useState(STEPS);

  const trajectory = useMemo(() => {
    const start = { H: 1, T: 1, P: 1, F: 1 };
    return Array.from({ length: STEPS + 1 }, (_, k) => {
      const counts = substituteRepeatedly(start, k);
      const total = totalMetatiles(counts);
      return {
        H: counts.H / total,
        T: counts.T / total,
        P: counts.P / total,
        F: counts.F / total,
      };
    });
  }, []);

  const limits = useMemo(limitingProportions, []);
  const reflected = useMemo(reflectedHatRatio, []);
  const current = trajectory[step];

  // One reflected hat per phi^4 unreflected ones, so the fraction reflected is
  // 1 / (phi^4 + 1). Only H carries a reflected hat.
  const reflectedFraction = 1 / (reflected + 1);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        substitutions applied
        <RangeInput
          min={0}
          max={STEPS}
          value={step}
          onChange={(event) => setStep(Number(event.target.value))}
          className="w-40"
        />
        <span className="w-6 font-mono text-foreground">{step}</span>
      </label>

      <div className="space-y-2">
        {METATILES.map((type) => {
          const value = current[type];
          const limit = limits[type];
          return (
            <div key={type} className="flex items-center gap-3">
              <span className="w-4 font-mono text-sm font-bold text-module">
                {type}
              </span>
              <div className="relative h-5 flex-1 overflow-hidden rounded bg-gray-100 dark:bg-gray-900">
                <div
                  className="h-full bg-amber-500/70 transition-all duration-200"
                  style={{ width: `${(value * 100).toFixed(3)}%` }}
                />
                <div
                  className="absolute top-0 h-full w-0.5 bg-gray-800 dark:bg-white"
                  style={{ left: `${(limit * 100).toFixed(3)}%` }}
                />
              </div>
              <span className="w-24 text-right font-mono text-xs text-foreground">
                {value.toFixed(9)}
              </span>
              <span className="w-28 text-right font-mono text-xs text-muted-foreground">
                {CLOSED_FORM[type].text}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg bg-primary/10 p-3">
        <Figure
          value={reflected.toFixed(6)}
          label="unreflected hats per reflected hat, which is φ⁴"
        />
        <Figure
          value={`1 in ${(reflected + 1).toFixed(3)}`}
          label={`hats are reflected — ${(reflectedFraction * 100).toFixed(2)}% of them`}
        />
        <Figure value={INFLATION_EIGENVALUE.toFixed(6)} label="φ⁴" />
      </div>

      <div className="text-xs text-muted-foreground space-y-2">
        <p>
          The black tick on each bar is the limit. The bar is where the proportion stands after the
          chosen number of substitutions, starting from one tile of each type — and where it starts
          does not matter, because the matrix has a single dominant eigenvalue.
        </p>
        <p>
          The reflected hats are counted through H, the only metatile that contains one. The paper
          draws {HATS_DRAWN_PER_METATILE.H} hats in an H, {HATS_DRAWN_PER_METATILE.T} in a T, and{' '}
          {HATS_DRAWN_PER_METATILE.P} each in a P and an F; exactly one hat per H is reflected. On
          the limiting proportions that gives φ⁴ unreflected hats for every reflected one, and φ⁴ is
          irrational — so no finite patch, repeated, could produce this tiling.
        </p>
      </div>
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-base font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
