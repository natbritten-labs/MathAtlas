'use client';

import React, { useState } from 'react';
import { Complex } from '@/lib/complex';
import { MathText } from '@/components/shared/MathText';

type IntegralType =
  | '1/(1+x^2)'
  | 'x^2/(1+x^4)'
  | 'cos(x)/(1+x^2)'
  | 'sin(x)/x'
  | '1/(1+x^2)^2'
  | 'x*sin(x)/(1+x^2)';

interface IntegralExample {
  name: string;
  realIntegral: string;
  complexFunction: string;
  result: number;
  poles: Array<{ location: Complex; residue: Complex; inside: boolean }>;
  steps: string[];
  visualization: string;
}

const INTEGRALS: Record<IntegralType, IntegralExample> = {
  '1/(1+x^2)': {
    name: 'Arctangent integral',
    realIntegral: '∫₋∞^∞ 1/(1+x²) dx',
    complexFunction: 'f(z) = 1/(1+z²) = 1/[(z-i)(z+i)]',
    result: Math.PI,
    poles: [
      { location: { re: 0, im: 1 }, residue: { re: 0, im: -0.5 }, inside: true },
      { location: { re: 0, im: -1 }, residue: { re: 0, im: 0.5 }, inside: false },
    ],
    steps: [
      '1. Extend to f(z) = 1/(z²+1) with poles at z = ±i',
      '2. Use semicircular contour in upper half-plane (encloses z = i)',
      '3. Only pole at z = i contributes: Res(f, i) = 1/(2i) = -i/2',
      '4. Residue Theorem: ∮ f(z) dz = 2πi · (-i/2) = π',
      '5. Arc vanishes as R → ∞, so ∫₋∞^∞ = π',
    ],
    visualization: 'Semicircle in upper half-plane enclosing pole at z = i',
  },
  'x^2/(1+x^4)': {
    name: 'Quartic denominator',
    realIntegral: '∫₋∞^∞ x²/(1+x⁴) dx',
    complexFunction: 'f(z) = z²/(1+z⁴)',
    result: Math.PI / Math.sqrt(2),
    poles: [
      { location: { re: Math.sqrt(2) / 2, im: Math.sqrt(2) / 2 }, residue: { re: 0, im: 0 }, inside: true },
      { location: { re: -Math.sqrt(2) / 2, im: Math.sqrt(2) / 2 }, residue: { re: 0, im: 0 }, inside: true },
      { location: { re: Math.sqrt(2) / 2, im: -Math.sqrt(2) / 2 }, residue: { re: 0, im: 0 }, inside: false },
      { location: { re: -Math.sqrt(2) / 2, im: -Math.sqrt(2) / 2 }, residue: { re: 0, im: 0 }, inside: false },
    ],
    steps: [
      '1. Poles at z⁴ = -1: z = e^(iπ/4), e^(i3π/4), e^(i5π/4), e^(i7π/4)',
      '2. Upper half-plane poles: e^(iπ/4) and e^(i3π/4)',
      '3. Compute residues at both poles',
      '4. Sum residues and multiply by 2πi',
      '5. Result: π/√2',
    ],
    visualization: 'Two poles in upper half-plane',
  },
  'cos(x)/(1+x^2)': {
    name: 'Cosine with quadratic',
    realIntegral: '∫₋∞^∞ cos(x)/(1+x²) dx',
    complexFunction: 'f(z) = eⁱᶻ/(1+z²)',
    result: Math.PI / Math.E,
    poles: [
      { location: { re: 0, im: 1 }, residue: { re: 0, im: 0 }, inside: true },
      { location: { re: 0, im: -1 }, residue: { re: 0, im: 0 }, inside: false },
    ],
    steps: [
      '1. Use eⁱᶻ = cos(z) + i·sin(z), then take real part at end',
      '2. f(z) = eⁱᶻ/(z²+1) has poles at ±i',
      '3. Residue at i: Res = eⁱⁱ/(2i) = e⁻¹/(2i)',
      '4. Integral = 2πi · e⁻¹/(2i) = πe⁻¹',
      '5. Result: π/e ≈ 1.1557',
    ],
    visualization: 'Exponential decay from pole at z = i',
  },
  'sin(x)/x': {
    name: 'Sinc function',
    realIntegral: '∫₋∞^∞ sin(x)/x dx',
    complexFunction: 'f(z) = eⁱᶻ/z',
    result: Math.PI,
    poles: [{ location: { re: 0, im: 0 }, residue: { re: 1, im: 0 }, inside: true }],
    steps: [
      '1. Use f(z) = eⁱᶻ/z and take imaginary part',
      '2. Simple pole at z = 0',
      '3. Must indent contour around origin (small semicircle)',
      '4. Residue at 0: Res = 1',
      '5. Result: π (from half the residue due to indentation)',
    ],
    visualization: 'Indented contour around origin',
  },
  '1/(1+x^2)^2': {
    name: 'Repeated quadratic',
    realIntegral: '∫₋∞^∞ 1/(1+x²)² dx',
    complexFunction: 'f(z) = 1/(1+z²)²',
    result: Math.PI / 2,
    poles: [
      { location: { re: 0, im: 1 }, residue: { re: 0, im: -0.25 }, inside: true },
      { location: { re: 0, im: -1 }, residue: { re: 0, im: 0.25 }, inside: false },
    ],
    steps: [
      '1. Poles of order 2 at z = ±i',
      '2. For pole of order 2: Res = lim d/dz[(z-i)²f(z)]',
      '3. Res(f, i) = d/dz[1/(z+i)²] |z=i = -2/(z+i)³ |z=i = -i/4',
      '4. Residue Theorem: 2πi · (-i/4) = π/2',
      '5. Result: π/2',
    ],
    visualization: 'Order-2 pole at z = i',
  },
  'x*sin(x)/(1+x^2)': {
    name: 'Product integral',
    realIntegral: '∫₋∞^∞ x·sin(x)/(1+x²) dx',
    complexFunction: 'f(z) = z·eⁱᶻ/(1+z²)',
    result: Math.PI / Math.E,
    poles: [
      { location: { re: 0, im: 1 }, residue: { re: 0, im: 0 }, inside: true },
      { location: { re: 0, im: -1 }, residue: { re: 0, im: 0 }, inside: false },
    ],
    steps: [
      '1. Use z·eⁱᶻ/(z²+1) and take imaginary part',
      '2. Pole at i: Res = i·eⁱⁱ/(2i) = e⁻¹/2',
      '3. Integral of z·eⁱᶻ/(z²+1) = 2πi · e⁻¹/2 = πi·e⁻¹',
      '4. Take imaginary part: π/e',
      '5. Result: π/e ≈ 1.1557',
    ],
    visualization: 'Linear term modifies residue',
  },
};

/**
 * Real Integral Solver using Residue Theorem
 */
export function RealIntegralSolver() {
  const [selectedIntegral, setSelectedIntegral] = useState<IntegralType>('1/(1+x^2)');

  const integral = INTEGRALS[selectedIntegral];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Integral Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a real integral to solve:
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(Object.keys(INTEGRALS) as IntegralType[]).map((key) => {
            const integ = INTEGRALS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedIntegral(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedIntegral === key
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                    : 'border-border bg-card hover:border-blue-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{integ.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{integ.realIntegral}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Problem Statement */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="text-lg font-bold text-blue-900 dark:text-blue-100 mb-2">Problem:</div>
        <div className="font-mono text-xl text-center text-foreground mb-3">
          <MathText>{integral.realIntegral}</MathText>
        </div>
        <div className="text-sm text-foreground/80">
          <strong>Strategy:</strong> Extend to complex function and use semicircular contour
        </div>
      </div>

      {/* Solution Steps */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Step-by-Step Solution:
        </h4>
        <div className="space-y-3">
          {integral.steps.map((step, idx) => (
            <div
              key={idx}
              className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 rounded-lg border border-green-300 dark:border-green-700"
            >
              <div className="flex items-start">
                <div className="flex-shrink-0 w-8 h-8 bg-green-600 dark:bg-green-700 rounded-full flex items-center justify-center text-white font-bold text-sm mr-3">
                  {idx + 1}
                </div>
                <div className="flex-1 text-sm text-foreground pt-1"><MathText>{step}</MathText></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Complex Function */}
      <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border border-purple-300 dark:border-purple-700">
        <div className="text-sm font-semibold text-purple-900 dark:text-purple-100 mb-2">
          Complex Extension:
        </div>
        <div className="font-mono text-lg text-foreground text-center">
          <MathText>{integral.complexFunction}</MathText>
        </div>
      </div>

      {/* Poles in Contour */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Poles Analysis:
        </h4>
        <div className="grid md:grid-cols-2 gap-3">
          {integral.poles.map((pole, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-lg border-2 ${
                pole.inside
                  ? 'bg-green-50 dark:bg-green-950 border-green-500'
                  : 'bg-secondary border-gray-400 dark:border-gray-600 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="font-mono text-sm text-foreground">
                  z = <MathText>{pole.location.re.toFixed(3)}</MathText>
                  {pole.location.im >= 0 ? ' + ' : ' - '}
                  <MathText>{Math.abs(pole.location.im).toFixed(3)}</MathText>i
                </div>
                <div
                  className={`px-2 py-1 rounded text-xs font-bold ${
                    pole.inside
                      ? 'bg-green-600 dark:bg-green-700 text-white'
                      : 'bg-gray-400 dark:bg-gray-600 text-white'
                  }`}
                >
                  {pole.inside ? 'INSIDE' : 'OUTSIDE'}
                </div>
              </div>
              {pole.inside && (
                <div className="text-xs text-foreground/80 mt-2">
                  <strong>Residue:</strong>{' '}
                  <span className="font-mono">
                    <MathText>{pole.residue.re.toFixed(4)}</MathText>
                    {pole.residue.im >= 0 ? '+' : ''}
                    <MathText>{pole.residue.im.toFixed(4)}</MathText>i
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Contour Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Contour Diagram:
        </h4>
        <div className="relative bg-muted/50 rounded-lg p-6 border border-border">
          {/* Complex plane visualization */}
          <svg viewBox="-150 -120 300 150" className="w-full h-48">
            {/* Axes */}
            <line
              x1="-150"
              y1="0"
              x2="150"
              y2="0"
              stroke="currentColor"
              strokeWidth="1"
              className="text-gray-400"
            />
            <line
              x1="0"
              y1="-120"
              x2="0"
              y2="30"
              stroke="currentColor"
              strokeWidth="1"
              className="text-gray-400"
            />

            {/* Semicircular contour */}
            <path
              d="M -100 0 L 100 0 A 100 100 0 0 0 -100 0 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-blue-600 dark:text-blue-400"
              markerEnd="url(#arrowhead)"
            />

            {/* Arrow marker */}
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="10"
                refX="5"
                refY="3"
                orient="auto"
              >
                <polygon
                  points="0 0, 10 3, 0 6"
                  fill="currentColor"
                  className="text-blue-600 dark:text-blue-400"
                />
              </marker>
            </defs>

            {/* Poles */}
            {integral.poles
              .filter((p) => p.inside)
              .map((pole, idx) => (
                <g key={idx}>
                  <circle
                    cx={pole.location.re * 50}
                    cy={-pole.location.im * 50}
                    r="5"
                    fill="currentColor"
                    className="text-red-600 dark:text-red-400"
                  />
                  <text
                    x={pole.location.re * 50 + 10}
                    y={-pole.location.im * 50 - 10}
                    fontSize="12"
                    fill="currentColor"
                    className="text-foreground"
                  >
                    pole
                  </text>
                </g>
              ))}

            {/* Labels */}
            <text x="140" y="15" fontSize="12" fill="currentColor" className="text-muted-foreground">
              Re
            </text>
            <text x="10" y="-110" fontSize="12" fill="currentColor" className="text-muted-foreground">
              Im
            </text>
          </svg>
          <p className="text-xs text-muted-foreground mt-3 text-center">
            <MathText>{integral.visualization}</MathText>
          </p>
        </div>
      </div>

      {/* Final Answer */}
      <div className="p-6 bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-950 dark:to-amber-950 rounded-lg border-2 border-yellow-500">
        <div className="text-center">
          <div className="text-sm text-foreground/80 mb-2">Final Answer:</div>
          <div className="font-mono text-4xl font-bold text-amber-900 dark:text-amber-100">
            <MathText>{integral.result.toFixed(6)}</MathText>
          </div>
          <div className="text-sm text-muted-foreground mt-2">
            {integral.result === Math.PI && '= π'}
            {integral.result === Math.PI / 2 && '= π/2'}
            {integral.result === Math.PI / Math.E && '= π/e'}
            {integral.result === Math.PI / Math.sqrt(2) && '= π/√2'}
          </div>
        </div>
      </div>

      {/* Key Insight */}
      <div className="mt-6 text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Key Insight:</p>
        <p>
          This real integral from -∞ to ∞ would be extremely difficult (or impossible) to evaluate
          with real analysis techniques. By extending to the complex plane and using the Residue
          Theorem, we reduce it to a simple residue calculation! This demonstrates the incredible
          power of complex analysis.
        </p>
      </div>
    </div>
  );
}
