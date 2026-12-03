'use client';

import React, { useState } from 'react';

interface JonesPolynomialData {
  id: string;
  notation: string;
  name: string;
  polynomial: string;
  latexPolynomial: string;
  evaluatedPoints: { t: string; value: string }[];
  description: string;
  properties: string[];
}

const JONES_POLYNOMIAL_DATA: JonesPolynomialData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    polynomial: '1',
    latexPolynomial: 'V(t) = 1',
    evaluatedPoints: [
      { t: '1', value: '1' },
      { t: '-1', value: '1' },
    ],
    description: 'The unknot has the simplest Jones polynomial: just 1.',
    properties: ['Trivial knot', 'Unique invariant'],
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    polynomial: 't + t³ - t⁴',
    latexPolynomial: 'V(t) = t + t³ - t⁴',
    evaluatedPoints: [
      { t: '1', value: '1' },
      { t: '-1', value: '-3' },
    ],
    description: 'The trefoil has a non-trivial Jones polynomial, proving it is knotted!',
    properties: ['Chiral', 'Torus knot'],
  },
  {
    id: 'trefoilMirror',
    notation: '3₁*',
    name: 'Trefoil (Mirror)',
    polynomial: 't⁻¹ + t⁻³ - t⁻⁴',
    latexPolynomial: 'V(t) = t⁻¹ + t⁻³ - t⁻⁴',
    evaluatedPoints: [
      { t: '1', value: '1' },
      { t: '-1', value: '-3' },
    ],
    description: 'The mirror trefoil has the inverse polynomial, showing chirality.',
    properties: ['Chiral', 'Mirror image'],
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    polynomial: 't² - t + 1 - t⁻¹ + t⁻²',
    latexPolynomial: 'V(t) = t² - t + 1 - t⁻¹ + t⁻²',
    evaluatedPoints: [
      { t: '1', value: '1' },
      { t: '-1', value: '5' },
    ],
    description: 'The figure-eight has a symmetric polynomial (achiral knot).',
    properties: ['Achiral', 'Hyperbolic'],
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    polynomial: 't² + t⁴ - t⁵ + t⁶ - t⁷',
    latexPolynomial: 'V(t) = t² + t⁴ - t⁵ + t⁶ - t⁷',
    evaluatedPoints: [
      { t: '1', value: '1' },
      { t: '-1', value: '5' },
    ],
    description: 'A more complex polynomial for the 5-crossing torus knot.',
    properties: ['Chiral', 'Torus knot'],
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    polynomial: 't - t² + 2t³ - t⁴ + t⁵ - t⁶',
    latexPolynomial: 'V(t) = t - t² + 2t³ - t⁴ + t⁵ - t⁶',
    evaluatedPoints: [
      { t: '1', value: '1' },
      { t: '-1', value: '-7' },
    ],
    description: 'Different from 5₁, showing Jones polynomial can distinguish 5-crossing knots.',
    properties: ['Chiral', 'Twist knot'],
  },
];

/**
 * Demo 1: Jones Polynomial Calculator
 * Explore the Jones polynomial invariant for different knots
 */
export function JonesPolynomialCalculator() {
  const [selectedKnot, setSelectedKnot] = useState<JonesPolynomialData>(JONES_POLYNOMIAL_DATA[1]); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {JONES_POLYNOMIAL_DATA.map((knot) => (
            <button
              key={knot.id}
              onClick={() => setSelectedKnot(knot)}
              className={`p-3 rounded-lg border-2 transition-all ${
                selectedKnot.id === knot.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-sm font-semibold text-foreground mb-1">
                {knot.notation}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {knot.name}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Jones Polynomial Display */}
      <div className="mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border-2 border-primary/30">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-module mb-2">
            Jones Polynomial
          </div>
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2 font-mono">
            {selectedKnot.latexPolynomial}
          </div>
          <div className="text-lg font-semibold text-purple-800 dark:text-purple-200 mb-4">
            {selectedKnot.name} ({selectedKnot.notation})
          </div>
          <div className="text-sm text-purple-800 dark:text-purple-300">
            {selectedKnot.description}
          </div>
        </div>
      </div>

      {/* Properties */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-foreground/80 mb-3">
          Knot Properties
        </h4>
        <div className="flex flex-wrap gap-2">
          {selectedKnot.properties.map((property, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-primary/10 text-purple-800 dark:text-purple-200 rounded-full text-sm font-medium"
            >
              {property}
            </span>
          ))}
        </div>
      </div>

      {/* Polynomial Evaluation */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-4">
          Polynomial Evaluation
        </h4>
        <div className="grid md:grid-cols-2 gap-4">
          {selectedKnot.evaluatedPoints.map((point, index) => (
            <div
              key={index}
              className="p-4 bg-card rounded-lg border border-blue-300 dark:border-blue-700"
            >
              <div className="text-sm text-blue-700 dark:text-blue-300 mb-1">
                When t = {point.t}
              </div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-200">
                V({point.t}) = {point.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Jones Polynomial Table */}
      <div className="mb-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Knot
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Jones Polynomial V(t)
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                V(1)
              </th>
            </tr>
          </thead>
          <tbody>
            {JONES_POLYNOMIAL_DATA.map((knot, index) => (
              <tr
                key={knot.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {knot.name} ({knot.notation})
                </td>
                <td className="px-4 py-3 font-mono text-sm text-foreground/80">
                  {knot.polynomial}
                </td>
                <td className="px-4 py-3 font-mono font-bold text-foreground">
                  {knot.evaluatedPoints[0].value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mirror Image Property */}
      <div className="mb-6 p-4 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-950 dark:to-purple-950 rounded-lg border border-pink-200 dark:border-pink-800">
        <h4 className="font-semibold text-pink-900 dark:text-pink-200 mb-3">
          Chirality Detection
        </h4>
        <p className="text-sm text-pink-800 dark:text-pink-300 mb-3">
          If a knot K has Jones polynomial V<sub>K</sub>(t), then its mirror image K* has
          polynomial V<sub>K*</sub>(t) = V<sub>K</sub>(t⁻¹).
        </p>
        <div className="flex items-center justify-center gap-8 p-4 bg-card rounded-lg">
          <div className="text-center">
            <div className="text-2xl font-bold text-pink-600 dark:text-pink-400 mb-1">3₁</div>
            <div className="text-sm text-muted-foreground mb-2">Right Trefoil</div>
            <div className="text-sm font-mono text-foreground">
              t + t³ - t⁴
            </div>
          </div>
          <div className="text-2xl text-gray-400">↔</div>
          <div className="text-center">
            <div className="text-2xl font-bold text-pink-600 dark:text-pink-400 mb-1">3₁*</div>
            <div className="text-sm text-muted-foreground mb-2">Left Trefoil</div>
            <div className="text-sm font-mono text-foreground">
              t⁻¹ + t⁻³ - t⁻⁴
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
