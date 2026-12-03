'use client';

import React, { useState } from 'react';
import {
  Complex,
  power,
  exp,
  sin,
  divide,
  subtract,
  integrateAlongPath,
  createCircularContour,
  isPointInsideContour,
  toString,
} from '@/lib/complex';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type FunctionType = 'z' | 'z-squared' | 'z-cubed' | 'exp' | 'sin' | 'cos';

interface FunctionDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
}

const FUNCTIONS: Record<FunctionType, FunctionDef> = {
  z: {
    name: 'Identity',
    formula: 'f(z) = z',
    fn: (z) => z,
  },
  'z-squared': {
    name: 'Square',
    formula: 'f(z) = z²',
    fn: (z) => power(z, 2),
  },
  'z-cubed': {
    name: 'Cube',
    formula: 'f(z) = z³',
    fn: (z) => power(z, 3),
  },
  exp: {
    name: 'Exponential',
    formula: 'f(z) = e^z',
    fn: (z) => exp(z),
  },
  sin: {
    name: 'Sine',
    formula: 'f(z) = sin(z)',
    fn: (z) => sin(z),
  },
  cos: {
    name: 'Cosine',
    formula: 'f(z) = cos(z)',
    fn: (z) => {
      // cos(z) = (e^(iz) + e^(-iz)) / 2
      const iz = { re: -z.im, im: z.re };
      const minusIz = { re: z.im, im: -z.re };
      const e1 = exp(iz);
      const e2 = exp(minusIz);
      return divide({ re: e1.re + e2.re, im: e1.im + e2.im }, { re: 2, im: 0 });
    },
  },
};

/**
 * Demonstration of Cauchy's Integral Formula
 */
export function CauchyFormulaDemo() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('z-squared');
  const [testPoint, setTestPoint] = useState<Complex>({ re: 0.5, im: 0.3 });
  const [radius, setRadius] = useState(1.5);

  const currentFn = FUNCTIONS[selectedFunction];

  // Create circular contour around origin
  const contour = createCircularContour({ re: 0, im: 0 }, radius, 100);

  // Check if test point is inside contour
  const isInside = isPointInsideContour(testPoint, contour);

  // Compute f(a) directly
  const directValue = currentFn.fn(testPoint);

  // Compute using Cauchy's formula: f(a) = (1/2πi) ∮ f(z)/(z-a) dz
  const integrand = (z: Complex): Complex => {
    const fz = currentFn.fn(z);
    const denominator = subtract(z, testPoint);
    return divide(fz, denominator);
  };

  const integral = integrateAlongPath(integrand, contour, 1000);

  // Multiply by 1/(2πi) = -i/(2π)
  const twoPiI = { re: 0, im: 2 * Math.PI };
  const formulaValue = divide(integral, twoPiI);

  // Compute error
  const error = subtract(formulaValue, directValue);
  const errorMagnitude = Math.sqrt(error.re ** 2 + error.im ** 2);
  const directMagnitude = Math.sqrt(directValue.re ** 2 + directValue.im ** 2);
  const relativeError = directMagnitude > 0 ? (errorMagnitude / directMagnitude) * 100 : 0;

  const isAccurate = relativeError < 1; // Less than 1% error

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose an analytic function:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(FUNCTIONS) as FunctionType[]).map((key) => {
            const func = FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all ${
                  selectedFunction === key
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950'
                    : 'border-border bg-card hover:border-cyan-300'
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

      {/* Test Point Controls */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Test Point: a = <MathText>{testPoint.re.toFixed(2)}</MathText> + <MathText>{testPoint.im.toFixed(2)}</MathText>i
        </h4>
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">
              Real part: <MathText>{testPoint.re.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={-1.4}
              max={1.4}
              step={0.1}
              value={testPoint.re}
              onChange={(e) =>
                setTestPoint({ ...testPoint, re: parseFloat(e.target.value) })
              }
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">
              Imaginary part: <MathText>{testPoint.im.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={-1.4}
              max={1.4}
              step={0.1}
              value={testPoint.im}
              onChange={(e) =>
                setTestPoint({ ...testPoint, im: parseFloat(e.target.value) })
              }
              className="w-full"
            />
          </div>
        </div>
        <div className="mt-3 text-xs">
          {isInside ? (
            <span className="text-green-600 dark:text-green-400">
              ✓ Point is inside the contour (formula applies)
            </span>
          ) : (
            <span className="text-red-600 dark:text-red-400">
              ✗ Point is outside the contour (formula does not apply)
            </span>
          )}
        </div>
      </div>

      {/* Contour Radius Control */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Contour Radius: <MathText>{radius.toFixed(1)}</MathText>
        </label>
        <RangeInput
          min={0.5}
          max={2}
          step={0.1}
          value={radius}
          onChange={(e) => setRadius(parseFloat(e.target.value))}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Circular contour centered at origin with radius <MathText>{radius.toFixed(1)}</MathText>
        </p>
      </div>

      {/* Results Comparison */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Verification of Cauchy&apos;s Integral Formula:
        </h4>
        <div className="grid md:grid-cols-2 gap-4">
          {/* Direct Evaluation */}
          <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border-2 border-blue-500">
            <div className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
              Direct Evaluation
            </div>
            <div className="font-mono text-sm text-foreground/80 mb-1">
              f(a) = <MathText>{currentFn.formula.replace('f(z)', `f(${testPoint.re.toFixed(2)}+${testPoint.im.toFixed(2)}i)`)}</MathText>
            </div>
            <div className="font-mono text-xl font-bold text-blue-900 dark:text-blue-100">
              <MathText>{toString(directValue, 4)}</MathText>
            </div>
          </div>

          {/* Formula Evaluation */}
          <div className="p-4 bg-cyan-50 dark:bg-cyan-950 rounded-lg border-2 border-cyan-500">
            <div className="font-semibold text-cyan-900 dark:text-cyan-100 mb-2">
              Cauchy&apos;s Formula
            </div>
            <div className="font-mono text-sm text-foreground/80 mb-1">
              (1/2πi) ∮ f(z)/(z-a) dz
            </div>
            <div className="font-mono text-xl font-bold text-cyan-900 dark:text-cyan-100">
              <MathText>{toString(formulaValue, 4)}</MathText>
            </div>
          </div>
        </div>

        {/* Error Analysis */}
        {isInside && (
          <div
            className={`mt-4 p-4 rounded-lg border-2 ${
              isAccurate
                ? 'bg-green-50 dark:bg-green-950 border-green-500'
                : 'bg-yellow-50 dark:bg-yellow-950 border-yellow-500'
            }`}
          >
            <div className="text-center">
              <div className="font-semibold text-foreground mb-2">
                {isAccurate ? '✓ Formula Verified!' : '⚠ Numerical Error'}
              </div>
              <div className="text-sm text-foreground/80">
                <div>
                  Absolute Error: <MathText>{toString(error, 6)}</MathText>
                </div>
                <div>Error Magnitude: <MathText>{errorMagnitude.toFixed(6)}</MathText></div>
                <div>Relative Error: <MathText>{relativeError.toFixed(2)}</MathText>%</div>
              </div>
              {isAccurate && (
                <div className="text-xs text-green-700 dark:text-green-300 mt-2">
                  The formula accurately recovers f(a) from the contour integral!
                </div>
              )}
            </div>
          </div>
        )}

        {!isInside && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-950 rounded-lg border-2 border-red-500">
            <div className="text-center">
              <div className="font-semibold text-red-900 dark:text-red-100 mb-2">
                ✗ Point Outside Contour
              </div>
              <div className="text-sm text-red-700 dark:text-red-300">
                Cauchy&apos;s formula requires the point a to be <strong>inside</strong> the
                contour. Adjust the test point or increase the radius to see the formula in action.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Cauchy&apos;s Integral Formula Explained:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            This formula is remarkable: it says the value of f at <strong>any interior point</strong>{' '}
            is completely determined by its values on the <strong>boundary</strong>
          </li>
          <li>
            No such result exists in real analysis! This is unique to complex analytic functions.
          </li>
          <li>
            The formula implies that analytic functions are <strong>infinitely differentiable</strong>{' '}
            (you can differentiate under the integral)
          </li>
          <li>
            Generalized form: f<sup>(n)</sup>(a) = (n!/2πi) ∮ f(z)/(z-a)<sup>n+1</sup> dz gives all
            derivatives!
          </li>
          <li>
            This leads to power series representations (Taylor series) for all analytic functions
          </li>
        </ul>
      </div>
    </div>
  );
}
