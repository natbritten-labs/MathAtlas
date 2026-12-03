'use client';

import React, { useState } from 'react';
import { Complex, log, sqrt, arg, modulus } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { MathText } from '@/components/shared/MathText';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -3, xMax: 3, yMin: -3, yMax: 3 };

type BranchFunction = 'log' | 'sqrt' | 'cube-root';

interface FunctionDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  description: string;
  branchCut: string;
}

const FUNCTIONS: Record<BranchFunction, FunctionDef> = {
  log: {
    name: 'Natural Logarithm',
    formula: 'f(z) = log(z)',
    fn: (z) => log(z),
    description: 'The inverse of the exponential function',
    branchCut: 'Negative real axis (θ = π)',
  },
  sqrt: {
    name: 'Square Root',
    formula: 'f(z) = √z',
    fn: (z) => sqrt(z),
    description: 'The inverse of z²',
    branchCut: 'Negative real axis (θ = π)',
  },
  'cube-root': {
    name: 'Cube Root',
    formula: 'f(z) = z^(1/3)',
    fn: (z) => {
      const r = modulus(z);
      const theta = arg(z);
      return {
        re: Math.pow(r, 1 / 3) * Math.cos(theta / 3),
        im: Math.pow(r, 1 / 3) * Math.sin(theta / 3),
      };
    },
    description: 'The inverse of z³',
    branchCut: 'Negative real axis (θ = π)',
  },
};

/**
 * Demonstrates branch cuts for multi-valued functions
 */
export function BranchCutDemo() {
  const [selectedFunction, setSelectedFunction] = useState<BranchFunction>('log');

  const currentFn = FUNCTIONS[selectedFunction];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a multi-valued function:
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(Object.keys(FUNCTIONS) as BranchFunction[]).map((key) => {
            const func = FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedFunction === key
                    ? 'border-lime-500 bg-lime-50 dark:bg-lime-950'
                    : 'border-border bg-card hover:border-lime-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{func.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{func.formula}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Function Info */}
      <div className="mb-6 p-4 bg-lime-50 dark:bg-lime-950 rounded-lg border border-lime-200 dark:border-lime-800">
        <div className="text-lg font-bold text-lime-900 dark:text-lime-100 mb-1">
          <MathText>{currentFn.name}</MathText>: <MathText>{currentFn.formula}</MathText>
        </div>
        <div className="text-sm text-foreground/80 mb-2">
          <MathText>{currentFn.description}</MathText>
        </div>
        <div className="text-sm text-lime-800 dark:text-lime-200">
          <strong>Branch Cut:</strong> <MathText>{currentFn.branchCut}</MathText>
        </div>
      </div>

      {/* Domain Coloring Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Domain Coloring - Notice the Discontinuity!
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={currentFn.fn}
            width={500}
            height={500}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          The sharp color discontinuity along the negative real axis is the{' '}
          <strong>branch cut</strong>
        </p>
      </div>

      {/* Explanation */}
      <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-100 mb-2">
          What You&apos;re Seeing:
        </h4>
        <div className="text-sm text-foreground/80 space-y-2">
          <p>
            Look carefully at the negative real axis (left side of the plot). Notice the{' '}
            <strong>sharp discontinuity</strong> where colors abruptly jump from one value to
            another.
          </p>
          <p>This discontinuity is the <strong>branch cut</strong> - a line where we artificially make the function single-valued.</p>
        </div>
      </div>

      {/* Multi-valued Explanation */}
      <div className="text-sm text-foreground/80 space-y-3 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold">Why Multi-valued?</p>

        {selectedFunction === 'log' && (
          <>
            <p>
              The logarithm is multi-valued because e<sup>z</sup> is periodic with period 2πi.
              This means:
            </p>
            <p className="font-mono text-xs bg-card p-2 rounded">
              log(z) = log|z| + i·arg(z) + 2πik for any integer k
            </p>
            <p>
              We choose the <strong>principal branch</strong> where -π &lt; arg(z) ≤ π, creating
              a discontinuity at arg(z) = π (the negative real axis).
            </p>
          </>
        )}

        {selectedFunction === 'sqrt' && (
          <>
            <p>
              The square root is multi-valued because both √z and -√z are valid square roots (both
              squared give z). This means:
            </p>
            <p className="font-mono text-xs bg-card p-2 rounded">
              √z = √|z| · e<sup>i·arg(z)/2</sup>
            </p>
            <p>
              As you go around the origin, arg(z) increases by 2π, but arg(√z) only increases by
              π - so you end up at -√z instead of √z!
            </p>
            <p>
              The branch cut forces a discontinuity so we stay on one &quot;sheet&quot; of the
              function.
            </p>
          </>
        )}

        {selectedFunction === 'cube-root' && (
          <>
            <p>
              The cube root is three-valued because z<sup>1/3</sup>, ω·z<sup>1/3</sup>, and ω²·z
              <sup>1/3</sup> are all valid (where ω = e<sup>2πi/3</sup>).
            </p>
            <p className="font-mono text-xs bg-card p-2 rounded">
              z<sup>1/3</sup> = |z|<sup>1/3</sup> · e<sup>i·arg(z)/3</sup>
            </p>
            <p>
              Going around the origin three times brings you back to the starting value, but
              the branch cut keeps us on one sheet.
            </p>
          </>
        )}

        <p className="font-semibold mt-4">Branch Cuts Are Necessary:</p>
        <p>
          Without branch cuts, these functions would be discontinuous everywhere (technically,
          they wouldn&apos;t be functions at all!). The branch cut is a trade-off: we accept
          one line of discontinuity to have a single-valued function everywhere else.
        </p>

        <p className="italic text-xs mt-3">
          Advanced: The full picture involves Riemann surfaces, where multi-valued functions
          become single-valued on a multi-sheeted surface!
        </p>
      </div>
    </div>
  );
}
