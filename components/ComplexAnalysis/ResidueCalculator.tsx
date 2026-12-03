'use client';

import React, { useState } from 'react';
import { Complex, divide, power, multiply } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -3, xMax: 3, yMin: -3, yMax: 3 };

type FunctionType = '1/z' | '1/(z-i)' | '1/(z^2+1)' | 'z/(z^2-1)' | 'exp(z)/(z^2+4)' | '1/(z^2(z-1))';

interface ResidueDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  poles: Array<{
    location: Complex;
    order: number;
    residue: Complex;
    computation: string;
  }>;
  description: string;
}

const FUNCTIONS: Record<FunctionType, ResidueDef> = {
  '1/z': {
    name: 'Reciprocal',
    formula: 'f(z) = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
    poles: [
      {
        location: { re: 0, im: 0 },
        order: 1,
        residue: { re: 1, im: 0 },
        computation: 'Res(f, 0) = lim(z→0) z·(1/z) = 1',
      },
    ],
    description: 'Simple pole at origin. The prototypical example.',
  },
  '1/(z-i)': {
    name: '1/(z-i)',
    formula: 'f(z) = 1/(z-i)',
    fn: (z) => divide({ re: 1, im: 0 }, { re: z.re, im: z.im - 1 }),
    poles: [
      {
        location: { re: 0, im: 1 },
        order: 1,
        residue: { re: 1, im: 0 },
        computation: 'Res(f, i) = lim(z→i) (z-i)·[1/(z-i)] = 1',
      },
    ],
    description: 'Simple pole at z = i.',
  },
  '1/(z^2+1)': {
    name: 'Rational function',
    formula: 'f(z) = 1/(z²+1)',
    fn: (z) => {
      const z2 = power(z, 2);
      const denom = { re: z2.re + 1, im: z2.im };
      return divide({ re: 1, im: 0 }, denom);
    },
    poles: [
      {
        location: { re: 0, im: 1 },
        order: 1,
        residue: { re: 0, im: -0.5 },
        computation: 'Res(f, i) = p(i)/q\'(i) = 1/(2i) = -i/2',
      },
      {
        location: { re: 0, im: -1 },
        order: 1,
        residue: { re: 0, im: 0.5 },
        computation: 'Res(f, -i) = p(-i)/q\'(-i) = 1/(-2i) = i/2',
      },
    ],
    description: 'Two simple poles at z = ±i. Classic example for real integral evaluation.',
  },
  'z/(z^2-1)': {
    name: 'z/(z²-1)',
    formula: 'f(z) = z/(z²-1)',
    fn: (z) => {
      const z2 = power(z, 2);
      const denom = { re: z2.re - 1, im: z2.im };
      return divide(z, denom);
    },
    poles: [
      {
        location: { re: 1, im: 0 },
        order: 1,
        residue: { re: 0.5, im: 0 },
        computation: 'Res(f, 1) = lim(z→1) (z-1)·[z/(z²-1)] = 1/2',
      },
      {
        location: { re: -1, im: 0 },
        order: 1,
        residue: { re: 0.5, im: 0 },
        computation: 'Res(f, -1) = lim(z→-1) (z+1)·[z/(z²-1)] = 1/2',
      },
    ],
    description: 'Two simple poles at z = ±1. Note both residues are equal.',
  },
  'exp(z)/(z^2+4)': {
    name: 'Exponential ratio',
    formula: 'f(z) = eᶻ/(z²+4)',
    fn: (z) => {
      const expZ = {
        re: Math.exp(z.re) * Math.cos(z.im),
        im: Math.exp(z.re) * Math.sin(z.im),
      };
      const z2 = power(z, 2);
      const denom = { re: z2.re + 4, im: z2.im };
      return divide(expZ, denom);
    },
    poles: [
      {
        location: { re: 0, im: 2 },
        order: 1,
        residue: {
          re: Math.sin(2) / 4,
          im: -Math.cos(2) / 4,
        },
        computation: 'Res(f, 2i) = e²ⁱ/(4i) = (sin 2)/4 - i(cos 2)/4 ≈ 0.2273 + 0.1040i',
      },
      {
        location: { re: 0, im: -2 },
        order: 1,
        residue: {
          re: Math.sin(2) / 4,
          im: Math.cos(2) / 4,
        },
        computation: 'Res(f, -2i) = e⁻²ⁱ/(-4i) = (sin 2)/4 + i(cos 2)/4 ≈ 0.2273 - 0.1040i',
      },
    ],
    description:
      'Poles at z = ±2i. Note the two residues are complex conjugates. (Evaluating ∫cos(x)/(x²+4) dx uses eⁱᶻ/(z²+4) instead, so the arc integral vanishes.)',
  },
  '1/(z^2(z-1))': {
    name: 'Mixed orders',
    formula: 'f(z) = 1/[z²(z-1)]',
    fn: (z) => {
      const z2 = power(z, 2);
      const z1 = { re: z.re - 1, im: z.im };
      const denom = multiply(z2, z1);
      return divide({ re: 1, im: 0 }, denom);
    },
    poles: [
      {
        location: { re: 0, im: 0 },
        order: 2,
        residue: { re: -1, im: 0 },
        computation: 'Res(f, 0) = lim(z→0) d/dz[z²·f(z)] = lim(z→0) -1/(z-1)² = -1',
      },
      {
        location: { re: 1, im: 0 },
        order: 1,
        residue: { re: 1, im: 0 },
        computation: 'Res(f, 1) = lim(z→1) (z-1)·f(z) = lim 1/z² = 1',
      },
    ],
    description: 'Pole of order 2 at z=0, simple pole at z=1. Shows different order calculations.',
  },
};

/**
 * Residue Calculator
 */
export function ResidueCalculator() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('1/z');

  const func = FUNCTIONS[selectedFunction];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(FUNCTIONS) as FunctionType[]).map((key) => {
            const f = FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedFunction === key
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950'
                    : 'border-border bg-card hover:border-amber-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground">{f.name}</div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  {f.formula}
                </div>
                <div className="text-xs mt-1 text-amber-600 dark:text-amber-400">
                  {func.poles.length} pole{func.poles.length > 1 ? 's' : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Function Info */}
      <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
        <div className="text-lg font-bold text-amber-900 dark:text-amber-100 mb-2">
          {func.name}: {func.formula}
        </div>
        <div className="text-sm text-foreground/80">{func.description}</div>
      </div>

      {/* Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Domain Coloring Visualization:
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={func.fn}
            width={400}
            height={400}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Poles appear as bright white points with radial color patterns
        </p>
      </div>

      {/* Poles and Residues */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Poles and Residues:
        </h4>
        <div className="space-y-4">
          {func.poles.map((pole, idx) => (
            <div
              key={idx}
              className="p-4 bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-950 dark:to-amber-950 rounded-lg border-2 border-yellow-500"
            >
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs font-semibold text-muted-foreground mb-1">
                    Pole Location
                  </div>
                  <div className="font-mono text-lg text-foreground">
                    z = {pole.location.re.toFixed(2)}
                    {pole.location.im >= 0 ? ' + ' : ' - '}
                    {Math.abs(pole.location.im).toFixed(2)}i
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-muted-foreground mb-1">
                    Order
                  </div>
                  <div className="text-lg text-foreground">
                    {pole.order === 1 ? 'Simple pole' : `Pole of order ${pole.order}`}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-muted-foreground mb-1">
                    Residue
                  </div>
                  <div className="font-mono text-lg font-bold text-amber-900 dark:text-amber-100">
                    {pole.residue.re.toFixed(4)}
                    {pole.residue.im >= 0 ? ' + ' : ' - '}
                    {Math.abs(pole.residue.im).toFixed(4)}i
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-yellow-400 dark:border-yellow-600">
                <div className="text-xs font-semibold text-muted-foreground mb-1">
                  Computation:
                </div>
                <div className="font-mono text-sm text-foreground bg-card p-2 rounded">
                  {pole.computation}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Residue Theorem Application */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-300 dark:border-blue-700">
        <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
          Residue Theorem Application:
        </h4>
        <div className="text-sm text-foreground/80 mb-2">
          If C is a simple closed contour enclosing all {func.poles.length} pole
          {func.poles.length > 1 ? 's' : ''}:
        </div>
        <div className="bg-card rounded-lg p-3 font-mono text-center">
          <div className="text-foreground mb-2">
            ∮<sub>C</sub> {func.formula.split('=')[1]} dz = 2πi · Σ Res
          </div>
          <div className="text-lg font-bold text-blue-900 dark:text-blue-100">
            = 2πi · (
            {func.poles
              .map((p) => {
                const re = p.residue.re.toFixed(4);
                const im = p.residue.im.toFixed(4);
                return `${re}${p.residue.im >= 0 ? '+' : ''}${im}i`;
              })
              .join(' + ')}
            )
          </div>
          <div className="text-lg font-bold text-blue-900 dark:text-blue-100 mt-2">
            = (
            {(
              func.poles.reduce((sum, p) => sum + p.residue.im, 0) * -2 * Math.PI
            ).toFixed(4)}
            ) + (
            {(
              func.poles.reduce((sum, p) => sum + p.residue.re, 0) * 2 * Math.PI
            ).toFixed(4)}
            )i
          </div>
        </div>
      </div>

      {/* Computational Methods */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Residue Computation Methods:</p>
        <div className="space-y-3">
          <div>
            <strong className="text-green-700 dark:text-green-300">Method 1 - Simple Pole:</strong>
            <div className="ml-4 mt-1 font-mono text-xs">
              Res(f, z₀) = lim<sub>z→z₀</sub> (z-z₀)·f(z)
            </div>
          </div>
          <div>
            <strong className="text-blue-700 dark:text-blue-300">
              Method 2 - Rational Functions:
            </strong>
            <div className="ml-4 mt-1 font-mono text-xs">
              If f(z) = p(z)/q(z) with simple pole at z₀: Res(f, z₀) = p(z₀)/q&apos;(z₀)
            </div>
          </div>
          <div>
            <strong className="text-module">
              Method 3 - Pole of Order n:
            </strong>
            <div className="ml-4 mt-1 font-mono text-xs">
              Res(f, z₀) = lim<sub>z→z₀</sub> (1/(n-1)!) · d<sup>n-1</sup>/dz<sup>n-1</sup> [(z-z₀)
              <sup>n</sup>·f(z)]
            </div>
          </div>
          <div>
            <strong className="text-purple-700 dark:text-purple-300">
              Method 4 - Laurent Series:
            </strong>
            <div className="ml-4 mt-1 font-mono text-xs">
              Expand f(z) in Laurent series and read off the a₋₁ coefficient
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
