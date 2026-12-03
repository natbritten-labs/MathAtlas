'use client';

import React, { useState } from 'react';

interface AlexanderPolynomialData {
  id: string;
  notation: string;
  name: string;
  polynomial: string;
  latexPolynomial: string;
  determinant: number;
  description: string;
  historicalNote: string;
}

const ALEXANDER_POLYNOMIAL_DATA: AlexanderPolynomialData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    polynomial: '1',
    latexPolynomial: 'Δ(t) = 1',
    determinant: 1,
    description: 'The unknot has Alexander polynomial equal to 1.',
    historicalNote: 'The defining property of the trivial knot.',
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    polynomial: 't - 1 + t⁻¹',
    latexPolynomial: 'Δ(t) = t - 1 + t⁻¹',
    determinant: 3,
    description: 'The trefoil has a symmetric Alexander polynomial.',
    historicalNote: 'One of the first non-trivial knots analyzed by Alexander in 1928.',
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    polynomial: '-t + 3 - t⁻¹',
    latexPolynomial: 'Δ(t) = -t + 3 - t⁻¹',
    determinant: 5,
    description: 'The figure-eight has a symmetric Alexander polynomial, like every knot.',
    historicalNote: 'Shows that Alexander polynomial can detect some properties.',
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    polynomial: 't² - t + 1 - t⁻¹ + t⁻²',
    latexPolynomial: 'Δ(t) = t² - t + 1 - t⁻¹ + t⁻²',
    determinant: 5,
    description: 'A symmetric polynomial for this 5-crossing torus knot.',
    historicalNote: 'Same determinant as figure-eight but different polynomial.',
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    polynomial: '2t - 3 + 2t⁻¹',
    latexPolynomial: 'Δ(t) = 2t - 3 + 2t⁻¹',
    determinant: 7,
    description: 'Different from 5₁, with a different determinant.',
    historicalNote: 'Alexander polynomial can distinguish these 5-crossing knots.',
  },
  {
    id: 'stevedore',
    notation: '6₁',
    name: 'Stevedore',
    polynomial: '2t - 5 + 2t⁻¹',
    latexPolynomial: 'Δ(t) = 2t - 5 + 2t⁻¹',
    determinant: 9,
    description: 'A slice knot — its determinant 9 is a perfect square.',
    historicalNote:
      'Its polynomial factors as ±f(t)·f(t⁻¹) with f(t) = 2t - 1, illustrating the Fox-Milnor condition for slice knots.',
  },
];

/**
 * Demo 2: Alexander Polynomial Calculator
 * Explore the classical Alexander polynomial invariant
 */
export function AlexanderPolynomialCalculator() {
  const [selectedKnot, setSelectedKnot] = useState<AlexanderPolynomialData>(
    ALEXANDER_POLYNOMIAL_DATA[1]
  ); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {ALEXANDER_POLYNOMIAL_DATA.map((knot) => (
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

      {/* Alexander Polynomial Display */}
      <div className="mb-6 p-6 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950 dark:to-cyan-950 rounded-lg border-2 border-blue-200 dark:border-blue-800">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
            Alexander Polynomial
          </div>
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-2 font-mono">
            {selectedKnot.latexPolynomial}
          </div>
          <div className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-4">
            {selectedKnot.name} ({selectedKnot.notation})
          </div>
          <div className="text-sm text-blue-800 dark:text-blue-300">
            {selectedKnot.description}
          </div>
        </div>
      </div>

      {/* Determinant */}
      <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
        <h4 className="font-semibold text-green-900 dark:text-green-200 mb-3">
          Knot Determinant
        </h4>
        <p className="text-sm text-green-800 dark:text-green-300 mb-3">
          The <strong>determinant</strong> of a knot is |Δ(-1)|, the absolute value of the
          Alexander polynomial evaluated at t = -1.
        </p>
        <div className="text-center p-4 bg-card rounded-lg">
          <div className="text-sm text-green-700 dark:text-green-300 mb-1">
            Determinant of {selectedKnot.name}
          </div>
          <div className="text-4xl font-bold text-green-900 dark:text-green-200">
            {selectedKnot.determinant}
          </div>
        </div>
      </div>

      {/* Historical Note */}
      <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/30">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          Historical Note
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-300">
          {selectedKnot.historicalNote}
        </p>
      </div>

      {/* Alexander Polynomial Table */}
      <div className="mb-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-blue-100 dark:bg-blue-900/30">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-blue-900 dark:text-blue-200">
                Knot
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-blue-900 dark:text-blue-200">
                Alexander Polynomial Δ(t)
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-blue-900 dark:text-blue-200">
                Det
              </th>
            </tr>
          </thead>
          <tbody>
            {ALEXANDER_POLYNOMIAL_DATA.map((knot, index) => (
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
                <td className="px-4 py-3 text-center font-bold text-foreground">
                  {knot.determinant}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Same Polynomial Example */}
      <div className="mb-6 p-4 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950 rounded-lg border border-orange-200 dark:border-orange-800">
        <h4 className="font-semibold text-orange-900 dark:text-orange-200 mb-3">
          Limitation: Same Polynomial, Different Knots
        </h4>
        <p className="text-sm text-orange-800 dark:text-orange-300 mb-3">
          The Alexander polynomial cannot distinguish all knots. For example, 6₁ and 9₄₆ have the
          same polynomial:
        </p>
        <div className="flex items-center justify-center gap-8 p-4 bg-card rounded-lg">
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mb-1">6₁</div>
            <div className="text-sm text-muted-foreground mb-2">Stevedore</div>
            <div className="text-sm font-mono text-foreground">
              2t - 5 + 2t⁻¹
            </div>
          </div>
          <div className="text-2xl text-gray-400">=</div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mb-1">9₄₆</div>
            <div className="text-sm text-muted-foreground mb-2">9-Crossing Slice Knot</div>
            <div className="text-sm font-mono text-foreground">
              2t - 5 + 2t⁻¹
            </div>
          </div>
        </div>
        <p className="text-sm text-orange-800 dark:text-orange-300 mt-3">
          This is where the Jones polynomial excels - it CAN distinguish these knots!
        </p>
      </div>

    </>
  );
}
