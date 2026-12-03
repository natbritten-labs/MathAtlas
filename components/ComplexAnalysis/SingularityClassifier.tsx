'use client';

import React, { useState } from 'react';
import { Complex, divide, power, sin } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { MathText } from '@/components/shared/MathText';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

type ExampleType =
  | 'sin(z)/z'
  | '(z^2-1)/(z-1)'
  | '1/z'
  | '1/z^2'
  | '1/z^3'
  | 'exp(1/z)'
  | 'sin(1/z)'
  | '1/(z^2+1)';

interface SingularityExample {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  singularity: Complex;
  type: 'removable' | 'pole' | 'essential';
  order?: number;
  explanation: string;
  limitExists: boolean;
  limitValue?: Complex;
}

const EXAMPLES: Record<ExampleType, SingularityExample> = {
  'sin(z)/z': {
    name: 'sin(z)/z',
    formula: 'f(z) = sin(z)/z',
    fn: (z) => {
      if (Math.abs(z.re) < 0.0001 && Math.abs(z.im) < 0.0001) {
        // Return limit as z→0: sin(z)/z → 1
        return { re: 1, im: 0 };
      }
      return divide(sin(z), z);
    },
    singularity: { re: 0, im: 0 },
    type: 'removable',
    explanation:
      'lim(z→0) sin(z)/z = 1. We can "remove" the singularity by defining f(0) = 1.',
    limitExists: true,
    limitValue: { re: 1, im: 0 },
  },
  '(z^2-1)/(z-1)': {
    name: '(z²-1)/(z-1)',
    formula: 'f(z) = (z²-1)/(z-1)',
    fn: (z) => {
      if (Math.abs(z.re - 1) < 0.0001 && Math.abs(z.im) < 0.0001) {
        // Return limit as z→1: (z²-1)/(z-1) = (z+1)(z-1)/(z-1) → 2
        return { re: 2, im: 0 };
      }
      const numerator = { re: z.re * z.re - z.im * z.im - 1, im: 2 * z.re * z.im };
      const denominator = { re: z.re - 1, im: z.im };
      return divide(numerator, denominator);
    },
    singularity: { re: 1, im: 0 },
    type: 'removable',
    explanation: 'Factors as (z+1)(z-1)/(z-1) = z+1. Define f(1) = 2 to make it analytic.',
    limitExists: true,
    limitValue: { re: 2, im: 0 },
  },
  '1/z': {
    name: '1/z',
    formula: 'f(z) = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
    singularity: { re: 0, im: 0 },
    type: 'pole',
    order: 1,
    explanation: 'Simple pole at z=0. Laurent series: f(z) = 1/z. Residue = 1.',
    limitExists: false,
  },
  '1/z^2': {
    name: '1/z²',
    formula: 'f(z) = 1/z²',
    fn: (z) => divide({ re: 1, im: 0 }, power(z, 2)),
    singularity: { re: 0, im: 0 },
    type: 'pole',
    order: 2,
    explanation: 'Pole of order 2 at z=0. Laurent series: f(z) = 1/z². Residue = 0.',
    limitExists: false,
  },
  '1/z^3': {
    name: '1/z³',
    formula: 'f(z) = 1/z³',
    fn: (z) => divide({ re: 1, im: 0 }, power(z, 3)),
    singularity: { re: 0, im: 0 },
    type: 'pole',
    order: 3,
    explanation: 'Pole of order 3 at z=0. Laurent series: f(z) = 1/z³. Residue = 0.',
    limitExists: false,
  },
  'exp(1/z)': {
    name: 'e^(1/z)',
    formula: 'f(z) = e^(1/z)',
    fn: (z) => {
      const oneOverZ = divide({ re: 1, im: 0 }, z);
      const magnitude = Math.exp(oneOverZ.re);
      return {
        re: magnitude * Math.cos(oneOverZ.im),
        im: magnitude * Math.sin(oneOverZ.im),
      };
    },
    singularity: { re: 0, im: 0 },
    type: 'essential',
    explanation:
      'Essential singularity! Laurent series has infinitely many negative powers. By Picard\'s theorem, f gets arbitrarily close to every complex number in any neighborhood of 0.',
    limitExists: false,
  },
  'sin(1/z)': {
    name: 'sin(1/z)',
    formula: 'f(z) = sin(1/z)',
    fn: (z) => {
      const oneOverZ = divide({ re: 1, im: 0 }, z);
      return sin(oneOverZ);
    },
    singularity: { re: 0, im: 0 },
    type: 'essential',
    explanation:
      'Essential singularity! Infinitely many negative odd powers in Laurent series. Exhibits wild oscillatory behavior near z=0.',
    limitExists: false,
  },
  '1/(z^2+1)': {
    name: '1/(z²+1)',
    formula: 'f(z) = 1/(z²+1)',
    fn: (z) => {
      const z2 = power(z, 2);
      const denom = { re: z2.re + 1, im: z2.im };
      return divide({ re: 1, im: 0 }, denom);
    },
    singularity: { re: 0, im: 1 },
    type: 'pole',
    order: 1,
    explanation: 'Simple poles at z = i and z = -i. Each has residue ±1/(2i).',
    limitExists: false,
  },
};

/**
 * Singularity Classifier
 */
export function SingularityClassifier() {
  const [selectedExample, setSelectedExample] = useState<ExampleType>('sin(z)/z');

  const example = EXAMPLES[selectedExample];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Example Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function to classify:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {(Object.keys(EXAMPLES) as ExampleType[]).map((key) => {
            const ex = EXAMPLES[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedExample(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedExample === key
                    ? 'border-pink-500 bg-pink-50 dark:bg-pink-950'
                    : 'border-border bg-card hover:border-pink-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{ex.name}</MathText></div>
                <div className="text-xs mt-1">
                  {ex.type === 'removable' && (
                    <span className="text-green-600 dark:text-green-400">Removable</span>
                  )}
                  {ex.type === 'pole' && (
                    <span className="text-module">
                      Pole (order {ex.order})
                    </span>
                  )}
                  {ex.type === 'essential' && (
                    <span className="text-red-600 dark:text-red-400">Essential</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Function Info */}
      <div
        className={`mb-6 p-4 rounded-lg border-2 ${
          example.type === 'removable'
            ? 'bg-green-50 dark:bg-green-950 border-green-500'
            : example.type === 'pole'
              ? 'bg-primary/10 border-orange-500'
              : 'bg-red-50 dark:bg-red-950 border-red-500'
        }`}
      >
        <div className="text-lg font-bold mb-2">
          <MathText>{example.formula}</MathText> at z = {example.singularity.re}
          {example.singularity.im >= 0 ? '+' : ''}
          {example.singularity.im}i
        </div>
        <div className="text-sm"><MathText>{example.explanation}</MathText></div>
      </div>

      {/* Classification Result */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Singularity Classification:
        </h4>
        <div className="grid md:grid-cols-3 gap-4">
          <div
            className={`p-4 rounded-lg border-2 ${
              example.type === 'removable'
                ? 'bg-green-100 dark:bg-green-900 border-green-500'
                : 'bg-secondary border-border opacity-50'
            }`}
          >
            <div className="text-center">
              <div className="text-2xl mb-2">
                {example.type === 'removable' ? '✓' : '○'}
              </div>
              <div className="font-bold text-sm text-foreground">Removable</div>
              <div className="text-xs text-muted-foreground mt-1">
                Limit exists
              </div>
            </div>
          </div>

          <div
            className={`p-4 rounded-lg border-2 ${
              example.type === 'pole'
                ? 'bg-primary/10 border-orange-500'
                : 'bg-secondary border-border opacity-50'
            }`}
          >
            <div className="text-center">
              <div className="text-2xl mb-2">
                {example.type === 'pole' ? '✓' : '○'}
              </div>
              <div className="font-bold text-sm text-foreground">
                Pole {example.type === 'pole' && `(Order ${example.order})`}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Finite neg. powers
              </div>
            </div>
          </div>

          <div
            className={`p-4 rounded-lg border-2 ${
              example.type === 'essential'
                ? 'bg-red-100 dark:bg-red-900 border-red-500'
                : 'bg-secondary border-border opacity-50'
            }`}
          >
            <div className="text-center">
              <div className="text-2xl mb-2">
                {example.type === 'essential' ? '✓' : '○'}
              </div>
              <div className="font-bold text-sm text-foreground">Essential</div>
              <div className="text-xs text-muted-foreground mt-1">
                Infinite neg. powers
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Limit Information */}
      {example.limitExists && example.limitValue && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-300 dark:border-blue-700">
          <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
            Limit as z → {example.singularity.re}
            {example.singularity.im >= 0 ? '+' : ''}
            {example.singularity.im}i:
          </h4>
          <div className="font-mono text-lg text-blue-900 dark:text-blue-100">
            lim f(z) = <MathText>{example.limitValue.re.toFixed(4)}</MathText>
            {example.limitValue.im >= 0 ? ' + ' : ' - '}
            <MathText>{Math.abs(example.limitValue.im).toFixed(4)}</MathText>i
          </div>
          <div className="text-xs text-blue-800 dark:text-blue-200 mt-2">
            Since the limit exists and is finite, we can define f at the singularity to make the
            function analytic everywhere!
          </div>
        </div>
      )}

      {/* Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Domain Coloring Visualization:
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={example.fn}
            width={400}
            height={400}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          {example.type === 'removable' &&
            'Removable singularities appear as smooth color transitions.'}
          {example.type === 'pole' && 'Poles appear as bright white points with radial patterns.'}
          {example.type === 'essential' &&
            'Essential singularities show wildly oscillating colors near the singularity!'}
        </p>
      </div>

      {/* Classification Guide */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">How to Classify Singularities:</p>
        <div className="space-y-3">
          <div>
            <strong className="text-green-700 dark:text-green-300">Removable:</strong>
            <ul className="list-disc list-inside ml-2 mt-1">
              <li>lim(z→z₀) f(z) exists and is finite</li>
              <li>Laurent series has no negative powers</li>
              <li>Can be &quot;fixed&quot; by defining f(z₀) = lim value</li>
            </ul>
          </div>
          <div>
            <strong className="text-module">Pole of order n:</strong>
            <ul className="list-disc list-inside ml-2 mt-1">
              <li>lim(z→z₀) |f(z)| = ∞</li>
              <li>Laurent series: aₙ/zⁿ + ... + a₋₁/z + (regular part)</li>
              <li>Test: (z-z₀)ⁿ·f(z) has removable singularity at z₀</li>
            </ul>
          </div>
          <div>
            <strong className="text-red-700 dark:text-red-300">Essential:</strong>
            <ul className="list-disc list-inside ml-2 mt-1">
              <li>lim(z→z₀) f(z) does not exist (not even ∞)</li>
              <li>Laurent series has infinitely many negative powers</li>
              <li>Picard&apos;s theorem: f gets arbitrarily close to every value near z₀</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
