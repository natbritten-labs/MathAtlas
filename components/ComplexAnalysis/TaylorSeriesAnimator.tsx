'use client';

import React, { useState } from 'react';
import { Complex, power, add, multiply } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

type FunctionType = 'exp' | 'sin' | 'cos' | '1/(1-z)' | '1/(1+z^2)';

interface SeriesDef {
  name: string;
  formula: string;
  actualFn: (z: Complex) => Complex;
  coefficient: (n: number) => Complex;
  center: Complex;
  radiusOfConvergence: number;
  description: string;
}

const SERIES: Record<FunctionType, SeriesDef> = {
  exp: {
    name: 'Exponential',
    formula: 'e^z = Σ z^n / n!',
    actualFn: (z) => {
      // e^z
      const er = Math.exp(z.re);
      return { re: er * Math.cos(z.im), im: er * Math.sin(z.im) };
    },
    coefficient: (n) => {
      // aₙ = 1/n!
      let factorial = 1;
      for (let i = 2; i <= n; i++) factorial *= i;
      return { re: 1 / factorial, im: 0 };
    },
    center: { re: 0, im: 0 },
    radiusOfConvergence: Infinity,
    description: 'Converges everywhere (R = ∞). An entire function.',
  },
  sin: {
    name: 'Sine',
    formula: 'sin(z) = Σ (-1)^n z^(2n+1) / (2n+1)!',
    actualFn: (z) => {
      // sin(z) = (e^(iz) - e^(-iz)) / (2i)
      const iz = { re: -z.im, im: z.re };
      const minusIz = { re: z.im, im: -z.re };

      const eiz = {
        re: Math.exp(iz.re) * Math.cos(iz.im),
        im: Math.exp(iz.re) * Math.sin(iz.im)
      };
      const eminusIz = {
        re: Math.exp(minusIz.re) * Math.cos(minusIz.im),
        im: Math.exp(minusIz.re) * Math.sin(minusIz.im)
      };

      const diff = { re: eiz.re - eminusIz.re, im: eiz.im - eminusIz.im };
      return { re: diff.im / 2, im: -diff.re / 2 };
    },
    coefficient: (n) => {
      // Only odd powers: aₙ = (-1)^k / (2k+1)! where n = 2k+1
      if (n % 2 === 0) return { re: 0, im: 0 };
      const k = (n - 1) / 2;
      let factorial = 1;
      for (let i = 2; i <= n; i++) factorial *= i;
      const sign = k % 2 === 0 ? 1 : -1;
      return { re: sign / factorial, im: 0 };
    },
    center: { re: 0, im: 0 },
    radiusOfConvergence: Infinity,
    description: 'Converges everywhere (R = ∞). Only odd powers present.',
  },
  cos: {
    name: 'Cosine',
    formula: 'cos(z) = Σ (-1)^n z^(2n) / (2n)!',
    actualFn: (z) => {
      // cos(z) = (e^(iz) + e^(-iz)) / 2
      const iz = { re: -z.im, im: z.re };
      const minusIz = { re: z.im, im: -z.re };

      const eiz = {
        re: Math.exp(iz.re) * Math.cos(iz.im),
        im: Math.exp(iz.re) * Math.sin(iz.im)
      };
      const eminusIz = {
        re: Math.exp(minusIz.re) * Math.cos(minusIz.im),
        im: Math.exp(minusIz.re) * Math.sin(minusIz.im)
      };

      return { re: (eiz.re + eminusIz.re) / 2, im: (eiz.im + eminusIz.im) / 2 };
    },
    coefficient: (n) => {
      // Only even powers: aₙ = (-1)^k / (2k)! where n = 2k
      if (n % 2 === 1) return { re: 0, im: 0 };
      const k = n / 2;
      let factorial = 1;
      for (let i = 2; i <= n; i++) factorial *= i;
      const sign = k % 2 === 0 ? 1 : -1;
      return { re: sign / factorial, im: 0 };
    },
    center: { re: 0, im: 0 },
    radiusOfConvergence: Infinity,
    description: 'Converges everywhere (R = ∞). Only even powers present.',
  },
  '1/(1-z)': {
    name: 'Geometric Series',
    formula: '1/(1-z) = Σ z^n',
    actualFn: (z) => {
      // 1/(1-z)
      const denom = { re: 1 - z.re, im: -z.im };
      const denomMagSq = denom.re * denom.re + denom.im * denom.im;
      if (denomMagSq < 0.0001) return { re: Infinity, im: Infinity };
      return { re: denom.re / denomMagSq, im: -denom.im / denomMagSq };
    },
    coefficient: (_n) => ({ re: 1, im: 0 }),
    center: { re: 0, im: 0 },
    radiusOfConvergence: 1,
    description: 'Converges for |z| < 1. Pole at z = 1.',
  },
  '1/(1+z^2)': {
    name: 'Rational Function',
    formula: '1/(1+z²) = Σ (-1)^n z^(2n)',
    actualFn: (z) => {
      // 1/(1+z²)
      const z2 = power(z, 2);
      const denom = add({ re: 1, im: 0 }, z2);
      const denomMagSq = denom.re * denom.re + denom.im * denom.im;
      if (denomMagSq < 0.0001) return { re: Infinity, im: Infinity };
      return { re: denom.re / denomMagSq, im: -denom.im / denomMagSq };
    },
    coefficient: (n) => {
      // Only even powers: aₙ = (-1)^k where n = 2k
      if (n % 2 === 1) return { re: 0, im: 0 };
      const k = n / 2;
      const sign = k % 2 === 0 ? 1 : -1;
      return { re: sign, im: 0 };
    },
    center: { re: 0, im: 0 },
    radiusOfConvergence: 1,
    description: 'Converges for |z| < 1. Poles at z = ±i.',
  },
};

/**
 * Compute partial sum of Taylor series
 */
function partialSum(series: SeriesDef, N: number): (z: Complex) => Complex {
  return (z: Complex) => {
    let sum: Complex = { re: 0, im: 0 };
    const zMinusCenter = { re: z.re - series.center.re, im: z.im - series.center.im };

    for (let n = 0; n <= N; n++) {
      const an = series.coefficient(n);
      const zPower = power(zMinusCenter, n);
      const term = multiply(an, zPower);
      sum = add(sum, term);
    }

    return sum;
  };
}

/**
 * Taylor Series Animator
 */
export function TaylorSeriesAnimator() {
  const [selectedSeries, setSelectedSeries] = useState<FunctionType>('exp');
  const [N, setN] = useState(5);
  const [showActual, setShowActual] = useState(false);

  const series = SERIES[selectedSeries];
  const currentFn = showActual ? series.actualFn : partialSum(series, N);

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Series Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(SERIES) as FunctionType[]).map((key) => {
            const s = SERIES[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedSeries(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedSeries === key
                    ? 'border-violet-500 bg-violet-50 dark:bg-violet-950'
                    : 'border-border bg-card hover:border-violet-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{s.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{s.formula.split('=')[0]}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Series Info */}
      <div className="mb-6 p-4 bg-violet-50 dark:bg-violet-950 rounded-lg border border-violet-200 dark:border-violet-800">
        <div className="text-lg font-bold text-violet-900 dark:text-violet-100 mb-2">
          <MathText>{series.name}</MathText>
        </div>
        <div className="font-mono text-sm text-foreground/80 mb-2">
          <MathText>{series.formula}</MathText>
        </div>
        <div className="text-sm text-foreground/80">
          <strong>Radius of Convergence:</strong>{' '}
          {series.radiusOfConvergence === Infinity ? '∞' : series.radiusOfConvergence}
        </div>
        <div className="text-sm text-foreground/80"><MathText>{series.description}</MathText></div>
      </div>

      {/* N Slider */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-foreground/80">
            Number of Terms (N): {N + 1} terms
          </label>
          <ToggleButton
            pressed={showActual}
            onPressedChange={() => setShowActual(!showActual)}
            tone="blue"
            size="default"
          >
            {showActual ? 'Showing: Actual Function' : 'Showing: Partial Sum'}
          </ToggleButton>
        </div>
        <RangeInput
          min={0}
          max={20}
          step={1}
          value={N}
          onChange={(e) => setN(parseInt(e.target.value))}
          className="w-full"
        />
        <div className="text-xs text-muted-foreground mt-1">
          Sₙ(z) = Σ(k=0 to {N}) aₖ·zᵏ
        </div>
      </div>

      {/* Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          <MathText>{showActual ? 'Actual Function' : `Partial Sum (N = ${N})`}</MathText>
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={currentFn}
            width={400}
            height={400}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        {!showActual && series.radiusOfConvergence < Infinity && (
          <p className="text-xs text-muted-foreground mt-3 text-center">
            The series converges inside the circle |z| = {series.radiusOfConvergence}. Outside,
            partial sums diverge.
          </p>
        )}
      </div>

      {/* Coefficient Display */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Taylor Coefficients (first {Math.min(N + 1, 10)} terms):
        </h4>
        <div className="bg-muted/50 rounded-lg p-4 font-mono text-sm">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {Array.from({ length: Math.min(N + 1, 10) }, (_, n) => {
              const coef = series.coefficient(n);
              const isZero = Math.abs(coef.re) < 0.0001 && Math.abs(coef.im) < 0.0001;
              if (isZero) return null;

              return (
                <div key={n} className="text-foreground">
                  a<sub>{n}</sub> = <MathText>{coef.re.toFixed(4)}</MathText>
                </div>
              );
            }).filter(Boolean)}
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Understanding Taylor Series:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            <strong>Partial sums</strong> S<sub>N</sub> = a₀ + a₁z + a₂z² + ... + a<sub>N</sub>z<sup>N</sup> approximate the actual
            function
          </li>
          <li>
            As N increases, the approximation gets better (within the radius of convergence)
          </li>
          <li>
            For <strong>entire functions</strong> (R = ∞), series converges everywhere
          </li>
          <li>
            For functions with <strong>poles</strong>, series stops at the nearest singularity
          </li>
          <li>
            Toggle between partial sum and actual function to see convergence quality
          </li>
        </ul>
      </div>
    </div>
  );
}
