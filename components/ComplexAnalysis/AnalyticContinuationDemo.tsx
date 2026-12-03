'use client';

import React, { useState } from 'react';
import { Complex, power, add, divide, log } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

type ExampleType = '1/(1-z)' | 'log(z)' | 'sqrt(z)';

interface ContinuationExample {
  name: string;
  formula: string;
  seriesFn: (z: Complex, N: number) => Complex;
  continuedFn: (z: Complex) => Complex;
  originalDomain: string;
  extendedDomain: string;
  description: string;
  seriesFormula: string;
}

const EXAMPLES: Record<ExampleType, ContinuationExample> = {
  '1/(1-z)': {
    name: 'Geometric Series',
    formula: '1/(1-z)',
    seriesFn: (z, N) => {
      // Series: 1 + z + z² + ... + zᴺ
      let sum: Complex = { re: 0, im: 0 };
      for (let n = 0; n <= N; n++) {
        sum = add(sum, power(z, n));
      }
      return sum;
    },
    continuedFn: (z) => divide({ re: 1, im: 0 }, { re: 1 - z.re, im: -z.im }),
    originalDomain: '|z| < 1',
    extendedDomain: 'ℂ \\ {1}',
    seriesFormula: '1 + z + z² + z³ + ...',
    description:
      'The geometric series converges only for |z| < 1, but the function 1/(1-z) is defined everywhere except z = 1. Analytic continuation extends the series beyond its circle of convergence.',
  },
  'log(z)': {
    name: 'Logarithm',
    formula: 'log(z)',
    seriesFn: (z, N) => {
      // Series around z=1: log(z) = (z-1) - (z-1)²/2 + (z-1)³/3 - ...
      // Valid for |z-1| < 1
      const w = { re: z.re - 1, im: z.im };
      let sum: Complex = { re: 0, im: 0 };
      for (let n = 1; n <= N; n++) {
        const sign = n % 2 === 1 ? 1 : -1;
        const wPower = power(w, n);
        const term = { re: (sign / n) * wPower.re, im: (sign / n) * wPower.im };
        sum = add(sum, term);
      }
      return sum;
    },
    continuedFn: (z) => log(z),
    originalDomain: '|z-1| < 1 (disk around z=1)',
    extendedDomain: 'ℂ \\ (-∞, 0] (cut along negative real axis)',
    seriesFormula: '(z-1) - (z-1)²/2 + (z-1)³/3 - ...',
    description:
      'The logarithm series around z=1 converges in a disk of radius 1, but log(z) can be extended to the entire plane except the negative real axis (branch cut).',
  },
  'sqrt(z)': {
    name: 'Square Root',
    formula: '√z',
    seriesFn: (z, N) => {
      // Binomial series around z=1: √z = 1 + (z-1)/2 - (z-1)²/8 + ...
      // Valid for |z-1| < 1
      const w = { re: z.re - 1, im: z.im };
      let sum: Complex = { re: 1, im: 0 };

      // Binomial coefficients for (1+w)^(1/2)
      let term: Complex = { re: 1, im: 0 };
      for (let n = 1; n <= Math.min(N, 10); n++) {
        const coef = (0.5 - (n - 1)) / n;
        term = { re: coef * term.re * w.re - coef * term.im * w.im,
                 im: coef * term.re * w.im + coef * term.im * w.re };
        sum = add(sum, term);
      }
      return sum;
    },
    continuedFn: (z) => {
      // √z in principal branch
      const r = Math.sqrt(Math.sqrt(z.re * z.re + z.im * z.im));
      const theta = Math.atan2(z.im, z.re) / 2;
      return { re: r * Math.cos(theta), im: r * Math.sin(theta) };
    },
    originalDomain: '|z-1| < 1 (disk around z=1)',
    extendedDomain: 'ℂ \\ (-∞, 0] (principal branch)',
    seriesFormula: '1 + (z-1)/2 - (z-1)²/8 + (z-1)³/16 - ...',
    description:
      'The square root series around z=1 has radius 1, but √z extends to the whole plane (with a branch cut along negative reals).',
  },
};

/**
 * Analytic Continuation Demo
 */
export function AnalyticContinuationDemo() {
  const [selectedExample, setSelectedExample] = useState<ExampleType>('1/(1-z)');
  const [showSeries, setShowSeries] = useState(true);
  const [N, setN] = useState(10);

  const example = EXAMPLES[selectedExample];
  const currentFn = showSeries
    ? (z: Complex) => example.seriesFn(z, N)
    : example.continuedFn;

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Example Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function:
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(Object.keys(EXAMPLES) as ExampleType[]).map((key) => {
            const ex = EXAMPLES[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedExample(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedExample === key
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950'
                    : 'border-border bg-card hover:border-indigo-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground">{ex.name}</div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  {ex.formula}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Function Info */}
      <div className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-950 rounded-lg border border-indigo-200 dark:border-indigo-800">
        <div className="text-lg font-bold text-indigo-900 dark:text-indigo-100 mb-2">
          {example.name}: {example.formula}
        </div>
        <div className="text-sm text-foreground/80 mb-2">
          <strong>Series:</strong> {example.seriesFormula}
        </div>
        <div className="text-sm text-foreground/80">{example.description}</div>
      </div>

      {/* Domain Comparison */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-300 dark:border-blue-700">
          <div className="font-bold text-blue-900 dark:text-blue-100 mb-2">
            Original Domain (Series)
          </div>
          <div className="font-mono text-sm text-foreground/80">
            {example.originalDomain}
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            Where the power series converges
          </div>
        </div>

        <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border border-purple-300 dark:border-purple-700">
          <div className="font-bold text-purple-900 dark:text-purple-100 mb-2">
            Extended Domain (Function)
          </div>
          <div className="font-mono text-sm text-foreground/80">
            {example.extendedDomain}
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            Where the analytic continuation is defined
          </div>
        </div>
      </div>

      {/* Toggle and N Control */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <label className="text-sm font-medium text-foreground/80">
            Viewing Mode:
          </label>
          <ToggleButton
            pressed={showSeries}
            onPressedChange={() => setShowSeries(!showSeries)}
            tone="blue"
            size="default"
          >
            {showSeries ? 'Series Approximation' : 'Analytic Continuation'}
          </ToggleButton>
        </div>

        {showSeries && (
          <div>
            <label className="block text-sm text-foreground/80 mb-2">
              Number of Terms: N = {N}
            </label>
            <RangeInput
              min={1}
              max={20}
              step={1}
              value={N}
              onChange={(e) => setN(parseInt(e.target.value))}
              className="w-full"
            />
            <div className="text-xs text-muted-foreground mt-1">
              Partial sum with {N} terms
            </div>
          </div>
        )}
      </div>

      {/* Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          {showSeries ? `Series Approximation (N = ${N})` : 'Analytic Continuation'}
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
        <p className="text-xs text-muted-foreground mt-3 text-center">
          {showSeries
            ? 'Series diverges outside its circle of convergence (artifacts/discontinuities visible)'
            : 'Analytic continuation is smooth across the entire extended domain'}
        </p>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Analytic Continuation Explained:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            A power series has a <strong>radius of convergence</strong> R - it only converges for
            |z-z₀| &lt; R
          </li>
          <li>
            But the function it represents may be defined on a <strong>much larger domain</strong>
          </li>
          <li>
            <strong>Analytic continuation</strong> is the process of extending a function beyond
            its series&apos; convergence radius
          </li>
          <li>
            For 1/(1-z): series converges in |z| &lt; 1, but function is defined on all of ℂ except z=1
          </li>
          <li>
            This leads to <strong>multi-valued functions</strong> (like log, √) which need{' '}
            <strong>branch cuts</strong> to be single-valued
          </li>
          <li>
            Analytic continuation is <strong>unique</strong>: if two analytic functions agree on any
            open set, they agree everywhere they&apos;re both defined!
          </li>
        </ul>
      </div>
    </div>
  );
}
