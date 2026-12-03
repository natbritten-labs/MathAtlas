'use client';

import React, { useState } from 'react';
import { Complex, exp, sin, cos, power, divide, add, log, sqrt } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { RangeInput } from '@/components/shared/DemoControls';

type FunctionType =
  | 'identity'
  | 'square'
  | 'cube'
  | 'power'
  | 'reciprocal'
  | 'exp'
  | 'sin'
  | 'cos'
  | 'log'
  | 'sqrt'
  | 'custom';

interface FunctionDef {
  name: string;
  description: string;
  fn: (z: Complex, params?: number[]) => Complex;
  hasParams?: boolean;
  paramLabels?: string[];
}

const FUNCTIONS: Record<FunctionType, FunctionDef> = {
  identity: {
    name: 'f(z) = z',
    description: 'The identity function',
    fn: (z) => z,
  },
  square: {
    name: 'f(z) = z²',
    description: 'Squaring doubles angles and squares magnitudes',
    fn: (z) => power(z, 2),
  },
  cube: {
    name: 'f(z) = z³',
    description: 'Cubing triples angles and cubes magnitudes',
    fn: (z) => power(z, 3),
  },
  power: {
    name: 'f(z) = zⁿ',
    description: 'General power function',
    fn: (z, params = [4]) => power(z, params[0]),
    hasParams: true,
    paramLabels: ['n'],
  },
  reciprocal: {
    name: 'f(z) = 1/z',
    description: 'Reciprocal inverts and conjugates',
    fn: (z) => divide({ re: 1, im: 0 }, z),
  },
  exp: {
    name: 'f(z) = eᶻ',
    description: 'Exponential function',
    fn: (z) => exp(z),
  },
  sin: {
    name: 'f(z) = sin(z)',
    description: 'Complex sine function',
    fn: (z) => sin(z),
  },
  cos: {
    name: 'f(z) = cos(z)',
    description: 'Complex cosine function',
    fn: (z) => cos(z),
  },
  log: {
    name: 'f(z) = log(z)',
    description: 'Natural logarithm (principal branch)',
    fn: (z) => log(z),
  },
  sqrt: {
    name: 'f(z) = √z',
    description: 'Square root (principal branch)',
    fn: (z) => sqrt(z),
  },
  custom: {
    name: 'f(z) = (z² + 1) / (z² - 1)',
    description: 'Rational function with poles',
    fn: (z) => {
      const numerator = add(power(z, 2), { re: 1, im: 0 });
      const denominator = add(power(z, 2), { re: -1, im: 0 });
      return divide(numerator, denominator);
    },
  },
};

/**
 * Interactive function explorer with domain coloring
 */
export function FunctionExplorer() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('square');
  const [params, setParams] = useState<number[]>([4]);
  const [zoom, setZoom] = useState(2);

  const currentFn = FUNCTIONS[selectedFunction];
  const fn = (z: Complex) => currentFn.fn(z, params);

  const bounds = {
    xMin: -zoom,
    xMax: zoom,
    yMin: -zoom,
    yMax: zoom,
  };

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function:
        </label>
        <select
          value={selectedFunction}
          onChange={(e) => setSelectedFunction(e.target.value as FunctionType)}
          className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
        >
          <optgroup label="Polynomial">
            <option value="identity">f(z) = z (Identity)</option>
            <option value="square">f(z) = z² (Square)</option>
            <option value="cube">f(z) = z³ (Cube)</option>
            <option value="power">f(z) = zⁿ (General Power)</option>
          </optgroup>
          <optgroup label="Rational">
            <option value="reciprocal">f(z) = 1/z (Reciprocal)</option>
            <option value="custom">f(z) = (z²+1)/(z²-1) (Rational)</option>
          </optgroup>
          <optgroup label="Transcendental">
            <option value="exp">f(z) = eᶻ (Exponential)</option>
            <option value="sin">f(z) = sin(z) (Sine)</option>
            <option value="cos">f(z) = cos(z) (Cosine)</option>
            <option value="log">f(z) = log(z) (Logarithm)</option>
            <option value="sqrt">f(z) = √z (Square Root)</option>
          </optgroup>
        </select>
      </div>

      {/* Function Info */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="text-lg font-bold text-blue-900 dark:text-blue-100 mb-1">
          {currentFn.name}
        </div>
        <div className="text-sm text-foreground/80">{currentFn.description}</div>
      </div>

      {/* Parameters (if applicable) */}
      {currentFn.hasParams && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            {currentFn.paramLabels?.[0]} = {params[0]}
          </label>
          <RangeInput
            min={1}
            max={8}
            step={1}
            value={params[0]}
            onChange={(e) => setParams([parseInt(e.target.value)])}
            className="w-full"
          />
        </div>
      )}

      {/* Zoom Control */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Zoom: {zoom.toFixed(1)}
        </label>
        <RangeInput
          min={0.5}
          max={5}
          step={0.5}
          value={zoom}
          onChange={(e) => setZoom(parseFloat(e.target.value))}
          className="w-full"
        />
      </div>

      {/* Domain Coloring Plot */}
      <div className="mb-4">
        <DomainColoringPlot fn={fn} width={500} height={500} bounds={bounds} showAxes={true} />
      </div>

      {/* Color Legend */}
      <div className="mb-4">
        <div className="text-sm font-semibold text-foreground mb-2">
          Color Guide:
        </div>
        <div className="flex items-center gap-4 text-xs text-foreground/80">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-black border border-gray-400"></div>
            <span>Zeros (|f(z)| = 0)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-white border border-gray-400"></div>
            <span>Poles (|f(z)| → ∞)</span>
          </div>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          Hue (color) = arg(f(z)) • Brightness = log(1 + |f(z)|)
        </div>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 space-y-2 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold">How to Read Domain Coloring:</p>
        <p>
          Each point in the plot represents an input value z. The color at that point shows the
          output f(z):
        </p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            <strong>Color hue</strong> (red, yellow, green, etc.) shows the{' '}
            <strong>phase/argument</strong> of f(z)
          </li>
          <li>
            <strong>Brightness</strong> (light vs dark) shows the <strong>magnitude</strong> of
            f(z)
          </li>
          <li>
            <strong>Black regions</strong> are zeros where f(z) = 0
          </li>
          <li>
            <strong>White regions</strong> are poles where f(z) → ∞
          </li>
        </ul>
        <p className="italic">
          Notice how colors cycle around zeros and poles, revealing the function&apos;s structure!
        </p>
      </div>
    </div>
  );
}
