'use client';

import React, { useState } from 'react';
import {
  Complex,
  power,
  exp,
  sin,
  conjugate,
  divide,
  integrateAlongPath,
  createCircularContour,
  createRectangularContour,
  toString,
} from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { MathText } from '@/components/shared/MathText';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2.5, xMax: 2.5, yMin: -2.5, yMax: 2.5 };

type FunctionType = 'z' | 'z-squared' | 'exp' | 'sin' | 'z-conjugate' | '1/z' | '1/z-squared';
type ContourType = 'circle-origin' | 'circle-offset' | 'rectangle' | 'large-circle';

interface FunctionDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  isAnalytic: boolean;
  analyticWhere: string;
}

const FUNCTIONS: Record<FunctionType, FunctionDef> = {
  z: {
    name: 'Identity',
    formula: 'f(z) = z',
    fn: (z) => z,
    isAnalytic: true,
    analyticWhere: 'Everywhere (entire function)',
  },
  'z-squared': {
    name: 'Square',
    formula: 'f(z) = z²',
    fn: (z) => power(z, 2),
    isAnalytic: true,
    analyticWhere: 'Everywhere (entire function)',
  },
  exp: {
    name: 'Exponential',
    formula: 'f(z) = e^z',
    fn: (z) => exp(z),
    isAnalytic: true,
    analyticWhere: 'Everywhere (entire function)',
  },
  sin: {
    name: 'Sine',
    formula: 'f(z) = sin(z)',
    fn: (z) => sin(z),
    isAnalytic: true,
    analyticWhere: 'Everywhere (entire function)',
  },
  'z-conjugate': {
    name: 'Conjugate',
    formula: 'f(z) = z̄',
    fn: (z) => conjugate(z),
    isAnalytic: false,
    analyticWhere: 'Nowhere (not analytic)',
  },
  '1/z': {
    name: 'Reciprocal',
    formula: 'f(z) = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
    isAnalytic: false,
    analyticWhere: 'Analytic except at z=0 (has pole at origin)',
  },
  '1/z-squared': {
    name: '1/z²',
    formula: 'f(z) = 1/z²',
    fn: (z) => divide({ re: 1, im: 0 }, power(z, 2)),
    isAnalytic: false,
    analyticWhere: 'Analytic except at z=0 (has pole of order 2)',
  },
};

/**
 * Demonstration of Cauchy's Integral Theorem
 */
export function CauchyTheoremDemo() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('z-squared');
  const [contourType, setContourType] = useState<ContourType>('circle-origin');

  const currentFn = FUNCTIONS[selectedFunction];

  // Get contour based on type
  const getContour = (): Complex[] => {
    switch (contourType) {
      case 'circle-origin':
        return createCircularContour({ re: 0, im: 0 }, 1.5, 100);
      case 'circle-offset':
        return createCircularContour({ re: 1, im: 0.5 }, 1, 100);
      case 'rectangle':
        return createRectangularContour(-1.5, 1.5, -1, 1, 25);
      case 'large-circle':
        return createCircularContour({ re: 0, im: 0 }, 2, 100);
      default:
        return createCircularContour({ re: 0, im: 0 }, 1.5, 100);
    }
  };

  const contour = getContour();
  const integralResult = integrateAlongPath(currentFn.fn, contour, 1000);
  const magnitude = Math.sqrt(integralResult.re ** 2 + integralResult.im ** 2);

  // Determine if result is "close to zero"
  const isCloseToZero = magnitude < 0.01;

  // Determine expected result based on function and contour
  const getExpectedResult = (): string => {
    if (currentFn.isAnalytic) {
      return '0 (Cauchy\'s Theorem applies)';
    } else if (selectedFunction === 'z-conjugate') {
      return 'Non-zero (not analytic)';
    } else if (selectedFunction === '1/z' && (contourType === 'circle-origin' || contourType === 'large-circle')) {
      return '2πi ≈ 6.283i (pole at origin inside contour)';
    } else if (selectedFunction === '1/z-squared' && (contourType === 'circle-origin' || contourType === 'large-circle')) {
      return '0 (residue is 0 for this pole)';
    } else if ((selectedFunction === '1/z' || selectedFunction === '1/z-squared') && contourType === 'circle-offset') {
      return '0 (pole at origin outside contour)';
    } else if (selectedFunction === '1/z' && contourType === 'rectangle') {
      return '2πi ≈ 6.283i (pole at origin inside contour)';
    } else if (selectedFunction === '1/z-squared' && contourType === 'rectangle') {
      return '0 (residue is 0 for this pole)';
    } else {
      return 'Variable';
    }
  };

  const expectedResult = getExpectedResult();

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {(Object.keys(FUNCTIONS) as FunctionType[]).map((key) => {
            const func = FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedFunction === key
                    ? 'border-teal-500 bg-teal-50 dark:bg-teal-950'
                    : 'border-border bg-card hover:border-teal-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{func.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{func.formula}</MathText>
                </div>
                <div className="text-xs mt-1">
                  {func.isAnalytic ? (
                    <span className="text-green-600 dark:text-green-400">✓ Analytic</span>
                  ) : (
                    <span className="text-module">⚠ Has singularities</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Function Info */}
      <div className="mb-6 p-4 bg-teal-50 dark:bg-teal-950 rounded-lg border border-teal-200 dark:border-teal-800">
        <div className="text-lg font-bold text-teal-900 dark:text-teal-100 mb-1">
          <MathText>{currentFn.name}</MathText>: <MathText>{currentFn.formula}</MathText>
        </div>
        <div className="text-sm text-foreground/80">
          <strong>Analyticity:</strong> <MathText>{currentFn.analyticWhere}</MathText>
        </div>
      </div>

      {/* Contour Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a closed contour:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            onClick={() => setContourType('circle-origin')}
            className={`p-3 rounded-lg border-2 transition-all ${
              contourType === 'circle-origin'
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-950'
                : 'border-border bg-card hover:border-teal-300'
            }`}
          >
            <div className="font-bold text-sm text-foreground">Circle</div>
            <div className="text-xs text-muted-foreground">Center: origin, r=1.5</div>
          </button>
          <button
            onClick={() => setContourType('circle-offset')}
            className={`p-3 rounded-lg border-2 transition-all ${
              contourType === 'circle-offset'
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-950'
                : 'border-border bg-card hover:border-teal-300'
            }`}
          >
            <div className="font-bold text-sm text-foreground">Offset Circle</div>
            <div className="text-xs text-muted-foreground">Center: 1+0.5i, r=1</div>
          </button>
          <button
            onClick={() => setContourType('rectangle')}
            className={`p-3 rounded-lg border-2 transition-all ${
              contourType === 'rectangle'
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-950'
                : 'border-border bg-card hover:border-teal-300'
            }`}
          >
            <div className="font-bold text-sm text-foreground">Rectangle</div>
            <div className="text-xs text-muted-foreground">[-1.5,1.5] × [-1,1]</div>
          </button>
          <button
            onClick={() => setContourType('large-circle')}
            className={`p-3 rounded-lg border-2 transition-all ${
              contourType === 'large-circle'
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-950'
                : 'border-border bg-card hover:border-teal-300'
            }`}
          >
            <div className="font-bold text-sm text-foreground">Large Circle</div>
            <div className="text-xs text-muted-foreground">Center: origin, r=2</div>
          </button>
        </div>
      </div>

      {/* Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Domain Coloring Visualization:
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={currentFn.fn}
            width={400}
            height={400}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          The selected contour encloses the plotted region. Zeros appear black, poles appear white.
        </p>
      </div>

      {/* Integral Result */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Contour Integral Result:
        </h4>
        <div
          className={`p-6 rounded-lg border-2 ${
            isCloseToZero
              ? 'bg-green-50 dark:bg-green-950 border-green-500'
              : 'bg-primary/10 border-orange-500'
          }`}
        >
          <div className="text-center mb-4">
            <div className="font-mono text-sm text-foreground/80 mb-2">
              ∮<sub>γ</sub> <MathText>{currentFn.formula.replace('f(z) = ', '')}</MathText> dz =
            </div>
            <div
              className={`font-mono text-2xl font-bold ${
                isCloseToZero
                  ? 'text-green-900 dark:text-green-100'
                  : 'text-orange-900 dark:text-orange-100'
              }`}
            >
              <MathText>{toString(integralResult, 4)}</MathText>
            </div>
            <div className="mt-2 text-sm text-muted-foreground">
              Magnitude: <MathText>{magnitude.toFixed(4)}</MathText>
            </div>
          </div>

          <div className="border-t pt-4 text-sm">
            <div className="font-semibold text-foreground mb-2">
              Expected Result:
            </div>
            <div className="text-foreground/80"><MathText>{expectedResult}</MathText></div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Cauchy&apos;s Integral Theorem Explained:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            If f is <strong>analytic everywhere inside and on</strong> a closed contour γ, then ∮
            <sub>γ</sub> f(z) dz = 0
          </li>
          <li>
            This is why z, z², e<sup>z</sup>, and sin(z) all give 0 - they&apos;re analytic everywhere (entire
            functions)
          </li>
          <li>
            f(z) = 1/z is NOT analytic at z = 0. If the contour encloses the origin, the integral
            is 2πi (non-zero!)
          </li>
          <li>
            If the pole is <strong>outside</strong> the contour, the function is analytic inside,
            so the integral is 0
          </li>
          <li>
            Non-analytic functions like z̄ violate Cauchy&apos;s theorem - integrals are generally
            non-zero
          </li>
        </ul>
      </div>
    </div>
  );
}
