'use client';

import React, { useState, useMemo } from 'react';
import { catalan, catalanTable } from '@/lib/algorithms/combinatorics/catalan';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function GeneratingFunctionBuilder() {
  const [maxN, setMaxN] = useState(8);
  const [showDerivation, setShowDerivation] = useState(true);

  const catalanNumbers = useMemo(() => catalanTable(maxN), [maxN]);

  // Generate the polynomial string representation
  const polynomialString = useMemo(() => {
    return catalanNumbers
      .map((c, i) => {
        if (i === 0) return `${c}`;
        if (i === 1) return `${c}x`;
        return `${c}x^${i}`;
      })
      .join(' + ');
  }, [catalanNumbers]);

  return (
    <div className="bg-card rounded-lg p-6 border border-border">
      {/* Controls */}
      <div className="flex gap-4 mb-6 items-center">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Show terms up to x<sup>{maxN}</sup>
          </label>
          <RangeInput
            min={3}
            max={12}
            value={maxN}
            onChange={(e) => setMaxN(Number(e.target.value))}
            className="w-40"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showDerivation}
            onChange={(e) => setShowDerivation(e.target.checked)}
            className="rounded border-gray-300 text-emerald-600"
          />
          Show derivation
        </label>
      </div>

      {/* The Functional Equation */}
      <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
        <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 mb-2">
          The Generating Function Equation
        </h4>
        <div className="text-center">
          <div className="text-xl font-mono text-emerald-800 dark:text-emerald-200 mb-2">
            C(x) = 1 + x · C(x)<sup>2</sup>
          </div>
          <p className="text-sm text-muted-foreground">
            A binary tree is either empty (1) or a root with two subtrees (x · C(x)²)
          </p>
        </div>
      </div>

      {showDerivation && (
        <div className="mb-6 space-y-4">
          {/* Step 1: Quadratic */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <h4 className="text-sm font-semibold text-foreground/80 mb-2">
              Step 1: Rearrange as Quadratic
            </h4>
            <div className="font-mono text-sm space-y-1">
              <div>C(x) = 1 + x·C(x)²</div>
              <div>x·C(x)² - C(x) + 1 = 0</div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              This is a quadratic in C(x)!
            </p>
          </div>

          {/* Step 2: Quadratic Formula */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <h4 className="text-sm font-semibold text-foreground/80 mb-2">
              Step 2: Apply Quadratic Formula
            </h4>
            <div className="font-mono text-sm space-y-1">
              <div>C(x) = (1 ± √(1 - 4x)) / (2x)</div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              We need C(0) = 1, so we take the minus sign (the plus would give ∞ at x=0)
            </p>
          </div>

          {/* Step 3: Closed Form */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <h4 className="text-sm font-semibold text-foreground/80 mb-2">
              Step 3: Closed Form
            </h4>
            <div className="font-mono text-lg text-center text-emerald-700 dark:text-emerald-300">
              C(x) = (1 - √(1 - 4x)) / (2x)
            </div>
          </div>

          {/* Step 4: Extract Coefficients */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <h4 className="text-sm font-semibold text-foreground/80 mb-2">
              Step 4: Taylor Expand to Get Coefficients
            </h4>
            <div className="font-mono text-sm">
              <div>C<sub>n</sub> = coefficient of x<sup>n</sup> in C(x)</div>
              <div className="mt-2">C<sub>n</sub> = C(2n, n) / (n + 1)</div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              The binomial series of √(1-4x) gives us the Catalan numbers!
            </p>
          </div>
        </div>
      )}

      {/* Coefficient Table */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground/80 mb-3">
          Coefficients (Catalan Numbers)
        </h4>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-900">
                <th className="px-3 py-2 text-left font-medium text-muted-foreground">n</th>
                {catalanNumbers.map((_, i) => (
                  <th key={i} className="px-3 py-2 text-center font-medium text-muted-foreground">
                    {i}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-3 py-2 font-medium text-foreground/80">
                  C<sub>n</sub>
                </td>
                {catalanNumbers.map((c, i) => (
                  <td key={i} className="px-3 py-2 text-center font-mono text-emerald-700 dark:text-emerald-300">
                    {c}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Power Series */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="text-sm font-semibold text-foreground/80 mb-2">
          C(x) as Power Series
        </h4>
        <div className="font-mono text-sm text-foreground/80 break-all">
          C(x) = <MathText>{polynomialString}</MathText> + ...
        </div>
      </div>

      {/* Recurrence Verification */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="text-sm font-semibold text-foreground/80 mb-3">
          Verify: C(x)² Convolution
        </h4>
        <p className="text-xs text-muted-foreground mb-3">
          The coefficient of x<sup>n</sup> in C(x)² is Σ<sub>i=0</sub><sup>n</sup> C<sub>i</sub>·C<sub>n-i</sub>
        </p>
        <div className="space-y-2">
          {catalanNumbers.slice(0, Math.min(5, maxN)).map((_, n) => {
            const terms: string[] = [];
            let sum = 0;
            for (let i = 0; i <= n; i++) {
              const term = catalanNumbers[i] * catalanNumbers[n - i];
              sum += term;
              terms.push(`${catalanNumbers[i]}·${catalanNumbers[n - i]}`);
            }
            // This should equal C_{n+1} (coefficient of x^{n+1} in x·C(x)²)
            const expected = n + 1 < catalanNumbers.length ? catalanNumbers[n + 1] : catalan(n + 1);

            return (
              <div key={n} className="text-sm font-mono">
                <span className="text-gray-500">x<sup>{n}</sup> in C²: </span>
                <span className="text-foreground/80"><MathText>{terms.join(' + ')}</MathText></span>
                <span className="text-gray-500"> = </span>
                <span className="text-emerald-600 dark:text-emerald-400">{sum}</span>
                <span className="text-gray-400 ml-2">
                  (→ C<sub>{n + 1}</sub> = {expected} ✓)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Key Insight */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-1">
          The Power of Generating Functions
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Instead of counting directly, we encode counts as coefficients of a formal power series.
          Algebraic manipulation (solving the quadratic) automatically derives the formula!
          This technique handles complex recurrences that would be hard to solve directly.
        </p>
      </div>
    </div>
  );
}
