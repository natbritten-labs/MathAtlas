'use client';

import React, { useState } from 'react';

interface KnotPolynomialData {
  id: string;
  notation: string;
  name: string;
  jonesPolynomial: string;
  alexanderPolynomial: string;
  homflyPolynomial: string;
  distinguishableBy: string[];
  interestingFact: string;
}

const POLYNOMIAL_COMPARISON_DATA: KnotPolynomialData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    jonesPolynomial: '1',
    alexanderPolynomial: '1',
    homflyPolynomial: '1',
    distinguishableBy: ['All polynomials'],
    interestingFact: 'All polynomial invariants equal 1 for the unknot.',
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    jonesPolynomial: 't + t³ - t⁴',
    alexanderPolynomial: 't - 1 + t⁻¹',
    homflyPolynomial: '2a² - a⁴ + a²z²',
    distinguishableBy: ['Jones', 'Alexander', 'HOMFLY'],
    interestingFact: 'First non-trivial knot - distinguished by all polynomials.',
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    jonesPolynomial: 't² - t + 1 - t⁻¹ + t⁻²',
    alexanderPolynomial: '-t + 3 - t⁻¹',
    homflyPolynomial: 'a² - 1 + a⁻² - z²',
    distinguishableBy: ['Jones', 'Alexander', 'HOMFLY'],
    interestingFact: 'Achiral knot with symmetric Jones polynomial.',
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    jonesPolynomial: 't - t² + 2t³ - t⁴ + t⁵ - t⁶',
    alexanderPolynomial: '2t - 3 + 2t⁻¹',
    homflyPolynomial: 'a² + a⁴ - a⁶ + (a² + a⁴)z²',
    distinguishableBy: ['Jones', 'Alexander', 'HOMFLY'],
    interestingFact: 'First knot in the tables whose Alexander polynomial is not monic - so it cannot be fibered.',
  },
  {
    id: 'stevedore',
    notation: '6₁',
    name: 'Stevedore',
    jonesPolynomial: 't⁴ - t³ + t² - 2t + 2 - t⁻¹ + t⁻²',
    alexanderPolynomial: '2t - 5 + 2t⁻¹',
    homflyPolynomial: 'a⁴ - a² + a⁻² - (a² + 1)z²',
    distinguishableBy: ['Jones', 'Alexander', 'HOMFLY'],
    interestingFact: 'Shares its Alexander polynomial with the 9₄₆ knot - but the Jones polynomial tells them apart.',
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    jonesPolynomial: 't² + t⁴ - t⁵ + t⁶ - t⁷',
    alexanderPolynomial: 't² - t + 1 - t⁻¹ + t⁻²',
    homflyPolynomial: '3a⁴ - 2a⁶ + (4a⁴ - a⁶)z² + a⁴z⁴',
    distinguishableBy: ['Jones', 'Alexander', 'HOMFLY'],
    interestingFact: 'Torus knot with complex polynomial structure.',
  },
];

/**
 * Demo 3: Polynomial Comparison
 * Compare different polynomial invariants side-by-side
 */
export function PolynomialComparison() {
  const [selectedKnot, setSelectedKnot] = useState<KnotPolynomialData>(
    POLYNOMIAL_COMPARISON_DATA[1]
  ); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {POLYNOMIAL_COMPARISON_DATA.map((knot) => (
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

      {/* Knot Title */}
      <div className="mb-6 text-center p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border border-primary/30">
        <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2">
          {selectedKnot.name}
        </div>
        <div className="text-lg text-module">
          Notation: {selectedKnot.notation}
        </div>
      </div>

      {/* Polynomial Cards Grid */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {/* Jones Polynomial */}
        <div className="p-5 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 rounded-lg border-2 border-blue-300 dark:border-blue-700">
          <div className="text-center mb-3">
            <div className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-2">
              Jones Polynomial
            </div>
            <div className="text-xs text-blue-700 dark:text-blue-400 mb-3">V(t)</div>
          </div>
          <div className="p-3 bg-card rounded-lg min-h-[80px] flex items-center justify-center">
            <div className="font-mono text-sm text-foreground text-center break-words">
              {selectedKnot.jonesPolynomial}
            </div>
          </div>
          <div className="mt-3 text-center">
            <span
              className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                selectedKnot.distinguishableBy.includes('Jones')
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                  : 'bg-secondary text-muted-foreground'
              }`}
            >
              {selectedKnot.distinguishableBy.includes('Jones')
                ? '✓ Distinguishes'
                : '○ Non-trivial'}
            </span>
          </div>
        </div>

        {/* Alexander Polynomial */}
        <div className="p-5 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 rounded-lg border-2 border-green-300 dark:border-green-700">
          <div className="text-center mb-3">
            <div className="text-sm font-semibold text-green-800 dark:text-green-300 mb-2">
              Alexander Polynomial
            </div>
            <div className="text-xs text-green-700 dark:text-green-400 mb-3">Δ(t)</div>
          </div>
          <div className="p-3 bg-card rounded-lg min-h-[80px] flex items-center justify-center">
            <div className="font-mono text-sm text-foreground text-center break-words">
              {selectedKnot.alexanderPolynomial}
            </div>
          </div>
          <div className="mt-3 text-center">
            <span
              className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                selectedKnot.distinguishableBy.includes('Alexander')
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                  : 'bg-secondary text-muted-foreground'
              }`}
            >
              {selectedKnot.distinguishableBy.includes('Alexander')
                ? '✓ Distinguishes'
                : '○ Non-trivial'}
            </span>
          </div>
        </div>

        {/* HOMFLY Polynomial */}
        <div className="p-5 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-950 dark:to-pink-900 rounded-lg border-2 border-pink-300 dark:border-pink-700">
          <div className="text-center mb-3">
            <div className="text-sm font-semibold text-pink-800 dark:text-pink-300 mb-2">
              HOMFLY Polynomial
            </div>
            <div className="text-xs text-pink-700 dark:text-pink-400 mb-3">P(a,z)</div>
          </div>
          <div className="p-3 bg-card rounded-lg min-h-[80px] flex items-center justify-center">
            <div className="font-mono text-sm text-foreground text-center break-words">
              {selectedKnot.homflyPolynomial}
            </div>
          </div>
          <div className="mt-3 text-center">
            <span
              className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                selectedKnot.distinguishableBy.includes('HOMFLY')
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                  : 'bg-secondary text-muted-foreground'
              }`}
            >
              {selectedKnot.distinguishableBy.includes('HOMFLY')
                ? '✓ Distinguishes'
                : '○ Non-trivial'}
            </span>
          </div>
        </div>
      </div>

      {/* Interesting Fact */}
      <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/30">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          Interesting Fact
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-300">{selectedKnot.interestingFact}</p>
      </div>

      {/* Full Comparison Table */}
      <div className="mb-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Knot
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Jones V(t)
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Alexander Δ(t)
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                HOMFLY P(a,z)
              </th>
            </tr>
          </thead>
          <tbody>
            {POLYNOMIAL_COMPARISON_DATA.map((knot, index) => (
              <tr
                key={knot.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                  {knot.notation}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-foreground/80">
                  {knot.jonesPolynomial}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-foreground/80">
                  {knot.alexanderPolynomial}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-foreground/80">
                  {knot.homflyPolynomial}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Comparison Highlights */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
          <h4 className="font-semibold text-orange-900 dark:text-orange-200 mb-2">
            Same Alexander, Different Jones
          </h4>
          <p className="text-sm text-orange-800 dark:text-orange-300 mb-2">
            Knots 6₁ and 9₄₆ have the same Alexander polynomial but different Jones polynomials:
          </p>
          <div className="text-xs font-mono bg-card p-2 rounded text-foreground">
            <div>6₁: Δ(t) = 2t - 5 + 2t⁻¹</div>
            <div>9₄₆: Δ(t) = 2t - 5 + 2t⁻¹</div>
          </div>
          <p className="text-sm text-orange-800 dark:text-orange-300 mt-2">
            Jones polynomial can distinguish them!
          </p>
        </div>

        <div className="p-4 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg border border-cyan-200 dark:border-cyan-800">
          <h4 className="font-semibold text-cyan-900 dark:text-cyan-200 mb-2">
            HOMFLY Generalizes Both
          </h4>
          <p className="text-sm text-cyan-800 dark:text-cyan-300 mb-2">
            The HOMFLY polynomial is a 2-variable generalization that contains both Jones and
            Alexander:
          </p>
          <ul className="text-xs text-cyan-800 dark:text-cyan-300 list-disc list-inside space-y-1">
            <li>Set a = t, z = √t - 1/√t → Jones polynomial</li>
            <li>Set a = 1 → Alexander polynomial</li>
          </ul>
          <p className="text-sm text-cyan-800 dark:text-cyan-300 mt-2">
            It&apos;s the most powerful of the three!
          </p>
        </div>
      </div>

    </>
  );
}
