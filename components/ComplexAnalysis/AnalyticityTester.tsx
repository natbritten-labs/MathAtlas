'use client';

import React, { useState } from 'react';
import { Complex, exp, sin, power, conjugate, modulus } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { MathText } from '@/components/shared/MathText';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

type TestCase = {
  id: string;
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  isAnalytic: boolean;
  analyticWhere: string;
  reason: string;
  crCheck: {
    u: string;
    v: string;
    u_x: string;
    u_y: string;
    v_x: string;
    v_y: string;
    eq1: string;
    eq2: string;
  };
};

const TEST_CASES: TestCase[] = [
  {
    id: 'z',
    name: 'Identity',
    formula: 'f(z) = z',
    fn: (z) => z,
    isAnalytic: true,
    analyticWhere: 'Entire complex plane (entire function)',
    reason: 'Linear function with constant partial derivatives',
    crCheck: {
      u: 'x',
      v: 'y',
      u_x: '1',
      u_y: '0',
      v_x: '0',
      v_y: '1',
      eq1: '1 = 1 ✓',
      eq2: '0 = -0 ✓',
    },
  },
  {
    id: 'z-squared',
    name: 'Square',
    formula: 'f(z) = z²',
    fn: (z) => power(z, 2),
    isAnalytic: true,
    analyticWhere: 'Entire complex plane (entire function)',
    reason: 'Polynomial functions are always analytic',
    crCheck: {
      u: 'x² - y²',
      v: '2xy',
      u_x: '2x',
      u_y: '-2y',
      v_x: '2y',
      v_y: '2x',
      eq1: '2x = 2x ✓',
      eq2: '-2y = -2y ✓',
    },
  },
  {
    id: 'z-conjugate',
    name: 'Conjugate',
    formula: 'f(z) = z̄',
    fn: (z) => conjugate(z),
    isAnalytic: false,
    analyticWhere: 'Nowhere (except if we consider isolated points)',
    reason: 'Conjugation reverses orientation; fails C-R equations everywhere',
    crCheck: {
      u: 'x',
      v: '-y',
      u_x: '1',
      u_y: '0',
      v_x: '0',
      v_y: '-1',
      eq1: '1 ≠ -1 ✗',
      eq2: '0 = 0 ✓',
    },
  },
  {
    id: 'z-modulus-squared',
    name: 'Modulus Squared',
    formula: 'f(z) = |z|²',
    fn: (z) => {
      const m = modulus(z);
      return { re: m * m, im: 0 };
    },
    isAnalytic: false,
    analyticWhere: 'Only at z = 0 (isolated point)',
    reason: 'Maps to real numbers only; imaginary part is always 0',
    crCheck: {
      u: 'x² + y²',
      v: '0',
      u_x: '2x',
      u_y: '2y',
      v_x: '0',
      v_y: '0',
      eq1: '2x = 0 only if x=0 ✗',
      eq2: '2y = 0 only if y=0 ✗',
    },
  },
  {
    id: 're-z',
    name: 'Real Part',
    formula: 'f(z) = Re(z)',
    fn: (z) => ({ re: z.re, im: 0 }),
    isAnalytic: false,
    analyticWhere: 'Nowhere (except on the real axis, but not analytic)',
    reason: 'Projects onto real axis; loses imaginary information',
    crCheck: {
      u: 'x',
      v: '0',
      u_x: '1',
      u_y: '0',
      v_x: '0',
      v_y: '0',
      eq1: '1 ≠ 0 ✗',
      eq2: '0 = 0 ✓',
    },
  },
  {
    id: 'exp',
    name: 'Exponential',
    formula: 'f(z) = e^z',
    fn: (z) => exp(z),
    isAnalytic: true,
    analyticWhere: 'Entire complex plane (entire function)',
    reason: 'Transcendental function satisfying C-R everywhere',
    crCheck: {
      u: 'e^x cos(y)',
      v: 'e^x sin(y)',
      u_x: 'e^x cos(y)',
      u_y: '-e^x sin(y)',
      v_x: 'e^x sin(y)',
      v_y: 'e^x cos(y)',
      eq1: 'e^x cos(y) = e^x cos(y) ✓',
      eq2: '-e^x sin(y) = -e^x sin(y) ✓',
    },
  },
  {
    id: 'sin',
    name: 'Sine',
    formula: 'f(z) = sin(z)',
    fn: (z) => sin(z),
    isAnalytic: true,
    analyticWhere: 'Entire complex plane (entire function)',
    reason: 'Trigonometric functions extend analytically to ℂ',
    crCheck: {
      u: 'sin(x) cosh(y)',
      v: 'cos(x) sinh(y)',
      u_x: 'cos(x) cosh(y)',
      u_y: 'sin(x) sinh(y)',
      v_x: '-sin(x) sinh(y)',
      v_y: 'cos(x) cosh(y)',
      eq1: 'cos(x) cosh(y) = cos(x) cosh(y) ✓',
      eq2: 'sin(x) sinh(y) = -(-sin(x) sinh(y)) ✓',
    },
  },
  {
    id: '1/z',
    name: 'Reciprocal',
    formula: 'f(z) = 1/z',
    fn: (z) => {
      const denominator = z.re * z.re + z.im * z.im;
      if (denominator === 0) return { re: Infinity, im: Infinity };
      return {
        re: z.re / denominator,
        im: -z.im / denominator,
      };
    },
    isAnalytic: true,
    analyticWhere: 'ℂ \\ {0} (everywhere except the origin)',
    reason: 'Has a pole at z = 0, but analytic everywhere else',
    crCheck: {
      u: 'x/(x²+y²)',
      v: '-y/(x²+y²)',
      u_x: '(y²-x²)/(x²+y²)²',
      u_y: '-2xy/(x²+y²)²',
      v_x: '2xy/(x²+y²)²',
      v_y: '(y²-x²)/(x²+y²)²',
      eq1: '(y²-x²)/(x²+y²)² = (y²-x²)/(x²+y²)² ✓ (for z≠0)',
      eq2: '-2xy/(x²+y²)² = -2xy/(x²+y²)² ✓ (for z≠0)',
    },
  },
];

/**
 * Analyticity tester with explanations
 */
export function AnalyticityTester() {
  const [selectedId, setSelectedId] = useState<string>('z-squared');

  const selectedCase = TEST_CASES.find((tc) => tc.id === selectedId) || TEST_CASES[0];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Grid */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a function to test:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TEST_CASES.map((testCase) => (
            <button
              key={testCase.id}
              onClick={() => setSelectedId(testCase.id)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedId === testCase.id
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-950'
                  : 'border-border bg-card hover:border-purple-300'
              }`}
            >
              <div className="font-bold text-sm text-foreground">
                <MathText>{testCase.name}</MathText>
              </div>
              <div className="font-mono text-xs text-muted-foreground mt-1">
                <MathText>{testCase.formula}</MathText>
              </div>
              <div className="text-xs mt-1">
                {testCase.isAnalytic ? (
                  <span className="text-green-600 dark:text-green-400">✓ Analytic</span>
                ) : (
                  <span className="text-red-600 dark:text-red-400">✗ Not analytic</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Selected Function Details */}
      <div
        className={`mb-6 p-6 rounded-lg border-2 ${
          selectedCase.isAnalytic
            ? 'bg-green-50 dark:bg-green-950 border-green-500'
            : 'bg-red-50 dark:bg-red-950 border-red-500'
        }`}
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-2xl font-bold text-foreground mb-1">
              <MathText>{selectedCase.name}</MathText>
            </h3>
            <div className="font-mono text-lg text-foreground/80">
              <MathText>{selectedCase.formula}</MathText>
            </div>
          </div>
          <div className="text-4xl">
            {selectedCase.isAnalytic ? (
              <span className="text-green-600 dark:text-green-400">✓</span>
            ) : (
              <span className="text-red-600 dark:text-red-400">✗</span>
            )}
          </div>
        </div>

        <div className="space-y-3 text-sm text-foreground/80">
          <div>
            <strong className="text-foreground">Status:</strong>{' '}
            {selectedCase.isAnalytic ? (
              <span className="text-green-700 dark:text-green-300">Analytic</span>
            ) : (
              <span className="text-red-700 dark:text-red-300">Not Analytic</span>
            )}
          </div>
          <div>
            <strong className="text-foreground">Where:</strong>{' '}
            <MathText>{selectedCase.analyticWhere}</MathText>
          </div>
          <div>
            <strong className="text-foreground">Reason:</strong>{' '}
            <MathText>{selectedCase.reason}</MathText>
          </div>
        </div>
      </div>

      {/* Cauchy-Riemann Analysis */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Cauchy-Riemann Analysis:
        </h4>
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <div className="grid md:grid-cols-2 gap-4 text-sm font-mono">
            <div>
              <div className="text-xs text-muted-foreground mb-1">Real part:</div>
              <div className="text-foreground">u(x,y) = <MathText>{selectedCase.crCheck.u}</MathText></div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">Imaginary part:</div>
              <div className="text-foreground">v(x,y) = <MathText>{selectedCase.crCheck.v}</MathText></div>
            </div>
          </div>

          <div className="grid md:grid-cols-4 gap-3 text-sm font-mono">
            <div className="bg-card p-2 rounded">
              <div className="text-xs text-muted-foreground">∂u/∂x</div>
              <div className="text-foreground"><MathText>{selectedCase.crCheck.u_x}</MathText></div>
            </div>
            <div className="bg-card p-2 rounded">
              <div className="text-xs text-muted-foreground">∂u/∂y</div>
              <div className="text-foreground"><MathText>{selectedCase.crCheck.u_y}</MathText></div>
            </div>
            <div className="bg-card p-2 rounded">
              <div className="text-xs text-muted-foreground">∂v/∂x</div>
              <div className="text-foreground"><MathText>{selectedCase.crCheck.v_x}</MathText></div>
            </div>
            <div className="bg-card p-2 rounded">
              <div className="text-xs text-muted-foreground">∂v/∂y</div>
              <div className="text-foreground"><MathText>{selectedCase.crCheck.v_y}</MathText></div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between bg-card p-3 rounded">
              <span className="font-mono">Equation 1: ∂u/∂x = ∂v/∂y</span>
              <span className="font-mono text-xs"><MathText>{selectedCase.crCheck.eq1}</MathText></span>
            </div>
            <div className="flex items-center justify-between bg-card p-3 rounded">
              <span className="font-mono">Equation 2: ∂u/∂y = -∂v/∂x</span>
              <span className="font-mono text-xs"><MathText>{selectedCase.crCheck.eq2}</MathText></span>
            </div>
          </div>
        </div>
      </div>

      {/* Domain Coloring Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Domain Coloring Visualization:
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={selectedCase.fn}
            width={400}
            height={400}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          {selectedCase.isAnalytic
            ? 'Analytic functions produce smooth, continuous color patterns (except at poles)'
            : 'Non-analytic functions often show distortions or fail to preserve angle structure'}
        </p>
      </div>

      {/* Educational Note */}
      <div className="text-sm text-foreground/80 bg-amber-50 dark:bg-amber-950 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
        <p className="font-semibold mb-2">Key Insights:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            <strong>Polynomials</strong> (z, z², z³, etc.) are analytic everywhere (entire
            functions)
          </li>
          <li>
            <strong>Rational functions</strong> (1/z, (z²+1)/(z-1)) are analytic except at poles
          </li>
          <li>
            <strong>Transcendental functions</strong> (e<sup>z</sup>, sin(z), cos(z)) are typically entire
          </li>
          <li>
            <strong>Conjugation and real/imaginary projection</strong> destroy analyticity
          </li>
          <li>
            <strong>|z|, |z|², Re(z), Im(z)</strong> are NOT analytic (except at isolated points)
          </li>
        </ul>
      </div>
    </div>
  );
}
