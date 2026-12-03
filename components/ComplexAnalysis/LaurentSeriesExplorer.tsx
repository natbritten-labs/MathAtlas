'use client';

import React, { useState } from 'react';
import { Complex, power, multiply, divide } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { MathText } from '@/components/shared/MathText';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

type FunctionType = '1/z' | '1/z^2' | 'exp(1/z)' | 'sin(1/z)' | '1/(z(z-1))';

interface LaurentDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  singularity: Complex;
  singularityType: string;
  residue: Complex;
  principalPart: string;
  regularPart: string;
  description: string;
}

const LAURENT_FUNCTIONS: Record<FunctionType, LaurentDef> = {
  '1/z': {
    name: 'Reciprocal',
    formula: 'f(z) = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
    singularity: { re: 0, im: 0 },
    singularityType: 'Simple pole',
    residue: { re: 1, im: 0 },
    principalPart: '1/z',
    regularPart: '0',
    description: 'Simplest pole. Residue = 1.',
  },
  '1/z^2': {
    name: '1/z²',
    formula: 'f(z) = 1/z²',
    fn: (z) => divide({ re: 1, im: 0 }, power(z, 2)),
    singularity: { re: 0, im: 0 },
    singularityType: 'Pole of order 2',
    residue: { re: 0, im: 0 },
    principalPart: '1/z²',
    regularPart: '0',
    description: 'Pole of order 2. Residue = 0 (no 1/z term).',
  },
  'exp(1/z)': {
    name: 'Exponential',
    formula: 'f(z) = e^(1/z)',
    fn: (z) => {
      const oneOverZ = divide({ re: 1, im: 0 }, z);
      // e^w for w = 1/z
      const magnitude = Math.exp(oneOverZ.re);
      return {
        re: magnitude * Math.cos(oneOverZ.im),
        im: magnitude * Math.sin(oneOverZ.im),
      };
    },
    singularity: { re: 0, im: 0 },
    singularityType: 'Essential singularity',
    residue: { re: 1, im: 0 },
    principalPart: '1/z + 1/(2!z²) + 1/(3!z³) + ...',
    regularPart: '1',
    description: 'Essential singularity. Infinitely many negative powers!',
  },
  'sin(1/z)': {
    name: 'Sine',
    formula: 'f(z) = sin(1/z)',
    fn: (z) => {
      const oneOverZ = divide({ re: 1, im: 0 }, z);
      // sin(w) for w = 1/z
      const iz = { re: -oneOverZ.im, im: oneOverZ.re };
      const minusIz = { re: oneOverZ.im, im: -oneOverZ.re };

      const eiz = {
        re: Math.exp(iz.re) * Math.cos(iz.im),
        im: Math.exp(iz.re) * Math.sin(iz.im),
      };
      const eminusIz = {
        re: Math.exp(minusIz.re) * Math.cos(minusIz.im),
        im: Math.exp(minusIz.re) * Math.sin(minusIz.im),
      };

      const diff = { re: eiz.re - eminusIz.re, im: eiz.im - eminusIz.im };
      return { re: diff.im / 2, im: -diff.re / 2 };
    },
    singularity: { re: 0, im: 0 },
    singularityType: 'Essential singularity',
    residue: { re: 1, im: 0 },
    principalPart: '1/z - 1/(3!z³) + 1/(5!z⁵) - ...',
    regularPart: '0',
    description: 'Essential singularity. Only odd negative powers.',
  },
  '1/(z(z-1))': {
    name: 'Two Poles',
    formula: 'f(z) = 1/(z(z-1))',
    fn: (z) => {
      const z1 = { re: z.re - 1, im: z.im };
      const product = multiply(z, z1);
      return divide({ re: 1, im: 0 }, product);
    },
    singularity: { re: 0, im: 0 },
    singularityType: 'Simple pole (at z=0 and z=1)',
    residue: { re: -1, im: 0 },
    principalPart: '-1/z',
    regularPart: '-1 - z - z² - ... (|z| < 1)',
    description: 'Two simple poles. Residue at z=0 is -1.',
  },
};

/**
 * Laurent Series Explorer
 */
export function LaurentSeriesExplorer() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('1/z');

  const laurent = LAURENT_FUNCTIONS[selectedFunction];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function with singularity:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(LAURENT_FUNCTIONS) as FunctionType[]).map((key) => {
            const l = LAURENT_FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedFunction === key
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-950'
                    : 'border-border bg-card hover:border-purple-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{l.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{l.formula}</MathText>
                </div>
                <div className="text-xs mt-1 text-purple-600 dark:text-purple-400">
                  <MathText>{l.singularityType}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Function Info */}
      <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border border-purple-200 dark:border-purple-800">
        <div className="text-lg font-bold text-purple-900 dark:text-purple-100 mb-2">
          <MathText>{laurent.name}</MathText>: <MathText>{laurent.formula}</MathText>
        </div>
        <div className="text-sm text-foreground/80 mb-2">
          <strong>Singularity Type:</strong> <MathText>{laurent.singularityType}</MathText> at z ={' '}
          {laurent.singularity.re}
          {laurent.singularity.im >= 0 ? '+' : ''}
          {laurent.singularity.im}i
        </div>
        <div className="text-sm text-foreground/80"><MathText>{laurent.description}</MathText></div>
      </div>

      {/* Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Domain Coloring Visualization:
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={laurent.fn}
            width={400}
            height={400}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          White regions indicate singularities (poles). Essential singularities show wild color
          oscillations.
        </p>
      </div>

      {/* Laurent Series Decomposition */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Laurent Series Decomposition:
        </h4>
        <div className="bg-muted/50 rounded-lg p-4">
          <div className="mb-4">
            <div className="text-sm font-semibold text-purple-700 dark:text-purple-300 mb-2">
              Principal Part (Negative Powers):
            </div>
            <div className="font-mono text-sm text-foreground bg-card p-3 rounded border border-purple-300 dark:border-purple-700">
              <MathText>{laurent.principalPart}</MathText>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              This part captures the singular behavior
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-2">
              Regular Part (Non-negative Powers):
            </div>
            <div className="font-mono text-sm text-foreground bg-card p-3 rounded border border-blue-300 dark:border-blue-700">
              <MathText>{laurent.regularPart}</MathText>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              This is just a Taylor series (analytic part)
            </div>
          </div>
        </div>
      </div>

      {/* Residue Display */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Residue (a₋₁ coefficient):
        </h4>
        <div className="p-6 bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-950 dark:to-amber-950 rounded-lg border-2 border-yellow-500">
          <div className="text-center">
            <div className="text-sm text-foreground/80 mb-2">
              Res(f, {laurent.singularity.re}
              {laurent.singularity.im >= 0 ? '+' : ''}
              {laurent.singularity.im}i) =
            </div>
            <div className="text-3xl font-bold text-yellow-900 dark:text-yellow-100 font-mono">
              <MathText>{laurent.residue.re.toFixed(2)}</MathText>
              {laurent.residue.im >= 0 ? ' + ' : ' - '}
              <MathText>{Math.abs(laurent.residue.im).toFixed(2)}</MathText>i
            </div>
            <div className="text-xs text-muted-foreground mt-3">
              The residue is the coefficient of the 1/z term in the Laurent expansion
            </div>
          </div>
        </div>
      </div>

      {/* Key Insights */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-300 dark:border-green-700">
          <div className="font-bold text-green-900 dark:text-green-100 mb-2 text-sm">
            Simple Pole
          </div>
          <div className="text-xs text-foreground/80">
            Laurent series: a₋₁/z + a₀ + a₁z + ...
            <br />
            Only one negative power.
          </div>
        </div>

        <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
          <div className="font-bold text-orange-900 dark:text-orange-100 mb-2 text-sm">
            Pole of Order n
          </div>
          <div className="text-xs text-foreground/80">
            Laurent series: a₋ₙ/zⁿ + ... + a₋₁/z + a₀ + ...
            <br />
            Finitely many negative powers.
          </div>
        </div>

        <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg border border-red-300 dark:border-red-700">
          <div className="font-bold text-red-900 dark:text-red-100 mb-2 text-sm">
            Essential Singularity
          </div>
          <div className="text-xs text-foreground/80">
            Laurent series: ... + a₋₃/z³ + a₋₂/z² + a₋₁/z + ...
            <br />
            Infinitely many negative powers!
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Laurent Series Key Points:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            Laurent series = Taylor series + principal part (negative powers)
          </li>
          <li>
            Valid in an <strong>annulus</strong> around the singularity (between two circles)
          </li>
          <li>
            The <strong>residue</strong> (a₋₁) is the key to contour integrals: ∮ f(z) dz = 2πi ·
            Res(f, z₀)
          </li>
          <li>
            Essential singularities have infinitely many negative terms - extremely wild behavior!
          </li>
          <li>
            For poles of order n, residue can be computed using: Res = lim (1/(n-1)!) d<sup>n-1</sup>/dz<sup>n-1</sup>{' '}
            [(z-z₀)ⁿ f(z)]
          </li>
        </ul>
      </div>
    </div>
  );
}
