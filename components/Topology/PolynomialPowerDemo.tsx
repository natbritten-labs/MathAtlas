'use client';

import React, { useState } from 'react';

interface InvariantComparison {
  knot1: { notation: string; name: string };
  knot2: { notation: string; name: string };
  crossingNumber: { knot1: number; knot2: number; distinguishes: boolean };
  signature: { knot1: number; knot2: number; distinguishes: boolean };
  tricolorable: { knot1: boolean; knot2: boolean; distinguishes: boolean };
  alexanderPoly: { knot1: string; knot2: string; distinguishes: boolean };
  jonesPoly: { knot1: string; knot2: string; distinguishes: boolean };
  conclusion: string;
}

const POWER_DEMO_EXAMPLES: InvariantComparison[] = [
  {
    knot1: { notation: '6₁', name: 'Stevedore' },
    knot2: { notation: '9₄₆', name: '9-Crossing Slice Knot' },
    crossingNumber: { knot1: 6, knot2: 9, distinguishes: true },
    signature: { knot1: 0, knot2: 0, distinguishes: false },
    tricolorable: { knot1: true, knot2: true, distinguishes: false },
    alexanderPoly: { knot1: '2t - 5 + 2t⁻¹', knot2: '2t - 5 + 2t⁻¹', distinguishes: false },
    jonesPoly: { knot1: 't⁴ - t³ + t² - 2t + 2 - t⁻¹ + t⁻²', knot2: '2 - t⁻¹ + t⁻² - 2t⁻³ + t⁻⁴ - t⁻⁵ + t⁻⁶', distinguishes: true },
    conclusion:
      'Crossing number distinguishes these, but signature, tricolorability, and the Alexander polynomial all fail. Jones succeeds!',
  },
  {
    knot1: { notation: '3₁', name: 'Right Trefoil' },
    knot2: { notation: '3₁*', name: 'Left Trefoil' },
    crossingNumber: { knot1: 3, knot2: 3, distinguishes: false },
    signature: { knot1: -2, knot2: 2, distinguishes: true },
    tricolorable: { knot1: true, knot2: true, distinguishes: false },
    alexanderPoly: { knot1: 't - 1 + t⁻¹', knot2: 't - 1 + t⁻¹', distinguishes: false },
    jonesPoly: { knot1: 't + t³ - t⁴', knot2: 't⁻¹ + t⁻³ - t⁻⁴', distinguishes: true },
    conclusion:
      'Mirror images! Signature distinguishes them, but Alexander fails (symmetric). Jones detects chirality!',
  },
  {
    knot1: { notation: '5₁', name: 'Cinquefoil' },
    knot2: { notation: '5₂', name: 'Three-Twist' },
    crossingNumber: { knot1: 5, knot2: 5, distinguishes: false },
    signature: { knot1: -4, knot2: 2, distinguishes: true },
    tricolorable: { knot1: false, knot2: false, distinguishes: false },
    alexanderPoly: {
      knot1: 't² - t + 1 - t⁻¹ + t⁻²',
      knot2: '2t - 3 + 2t⁻¹',
      distinguishes: true,
    },
    jonesPoly: {
      knot1: 't² + t⁴ - t⁵ + t⁶ - t⁷',
      knot2: 't - t² + 2t³ - t⁴ + t⁵ - t⁶',
      distinguishes: true,
    },
    conclusion:
      'Both 5-crossing knots. Multiple invariants distinguish them, showing they are truly different!',
  },
];

/**
 * Demo 4: The Power of Polynomial Invariants
 * See how polynomials succeed where simpler invariants fail
 */
export function PolynomialPowerDemo() {
  const [selectedExample, setSelectedExample] = useState<InvariantComparison>(POWER_DEMO_EXAMPLES[0]);

  return (
    <>
      {/* Example Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Comparison
        </label>
        <div className="grid md:grid-cols-3 gap-3">
          {POWER_DEMO_EXAMPLES.map((example, index) => (
            <button
              key={index}
              onClick={() => setSelectedExample(example)}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedExample === example
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="font-semibold text-foreground mb-1">
                {example.knot1.notation} vs {example.knot2.notation}
              </div>
              <div className="text-xs text-muted-foreground">
                {example.knot1.name} vs {example.knot2.name}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Knot Comparison Header */}
      <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border border-primary/30">
        <div className="flex items-center justify-center gap-8">
          <div className="text-center">
            <div className="text-3xl font-bold text-module mb-1">
              {selectedExample.knot1.notation}
            </div>
            <div className="text-sm text-foreground/80">
              {selectedExample.knot1.name}
            </div>
          </div>
          <div className="text-3xl text-gray-400">vs</div>
          <div className="text-center">
            <div className="text-3xl font-bold text-pink-600 dark:text-pink-400 mb-1">
              {selectedExample.knot2.notation}
            </div>
            <div className="text-sm text-foreground/80">
              {selectedExample.knot2.name}
            </div>
          </div>
        </div>
      </div>

      {/* Invariant Comparison Grid */}
      <div className="mb-6 space-y-3">
        {/* Crossing Number */}
        <div
          className={`p-4 rounded-lg border-2 ${
            selectedExample.crossingNumber.distinguishes
              ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
              : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4
              className={`font-semibold ${
                selectedExample.crossingNumber.distinguishes
                  ? 'text-green-900 dark:text-green-200'
                  : 'text-red-900 dark:text-red-200'
              }`}
            >
              Crossing Number
              {selectedExample.crossingNumber.distinguishes ? ' ✓' : ' ✗'}
            </h4>
            <span
              className={`text-xs px-2 py-1 rounded ${
                selectedExample.crossingNumber.distinguishes
                  ? 'bg-green-200 dark:bg-green-800 text-green-900 dark:text-green-200'
                  : 'bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {selectedExample.crossingNumber.distinguishes ? 'Distinguishes' : 'Fails'}
            </span>
          </div>
          <div className="flex items-center justify-center gap-4 text-sm">
            <div
              className={`font-mono ${
                selectedExample.crossingNumber.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot1.notation}: {selectedExample.crossingNumber.knot1}
            </div>
            <div className="text-gray-400">=</div>
            <div
              className={`font-mono ${
                selectedExample.crossingNumber.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot2.notation}: {selectedExample.crossingNumber.knot2}
            </div>
          </div>
        </div>

        {/* Signature */}
        <div
          className={`p-4 rounded-lg border-2 ${
            selectedExample.signature.distinguishes
              ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
              : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4
              className={`font-semibold ${
                selectedExample.signature.distinguishes
                  ? 'text-green-900 dark:text-green-200'
                  : 'text-red-900 dark:text-red-200'
              }`}
            >
              Signature
              {selectedExample.signature.distinguishes ? ' ✓' : ' ✗'}
            </h4>
            <span
              className={`text-xs px-2 py-1 rounded ${
                selectedExample.signature.distinguishes
                  ? 'bg-green-200 dark:bg-green-800 text-green-900 dark:text-green-200'
                  : 'bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {selectedExample.signature.distinguishes ? 'Distinguishes' : 'Fails'}
            </span>
          </div>
          <div className="flex items-center justify-center gap-4 text-sm">
            <div
              className={`font-mono ${
                selectedExample.signature.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot1.notation}: σ = {selectedExample.signature.knot1}
            </div>
            <div className="text-gray-400">=</div>
            <div
              className={`font-mono ${
                selectedExample.signature.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot2.notation}: σ = {selectedExample.signature.knot2}
            </div>
          </div>
        </div>

        {/* Tricolorability */}
        <div
          className={`p-4 rounded-lg border-2 ${
            selectedExample.tricolorable.distinguishes
              ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
              : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4
              className={`font-semibold ${
                selectedExample.tricolorable.distinguishes
                  ? 'text-green-900 dark:text-green-200'
                  : 'text-red-900 dark:text-red-200'
              }`}
            >
              Tricolorability
              {selectedExample.tricolorable.distinguishes ? ' ✓' : ' ✗'}
            </h4>
            <span
              className={`text-xs px-2 py-1 rounded ${
                selectedExample.tricolorable.distinguishes
                  ? 'bg-green-200 dark:bg-green-800 text-green-900 dark:text-green-200'
                  : 'bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {selectedExample.tricolorable.distinguishes ? 'Distinguishes' : 'Fails'}
            </span>
          </div>
          <div className="flex items-center justify-center gap-4 text-sm">
            <div
              className={`font-mono ${
                selectedExample.tricolorable.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot1.notation}: {selectedExample.tricolorable.knot1 ? 'Yes' : 'No'}
            </div>
            <div className="text-gray-400">=</div>
            <div
              className={`font-mono ${
                selectedExample.tricolorable.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot2.notation}: {selectedExample.tricolorable.knot2 ? 'Yes' : 'No'}
            </div>
          </div>
        </div>

        {/* Alexander Polynomial */}
        <div
          className={`p-4 rounded-lg border-2 ${
            selectedExample.alexanderPoly.distinguishes
              ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
              : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4
              className={`font-semibold ${
                selectedExample.alexanderPoly.distinguishes
                  ? 'text-green-900 dark:text-green-200'
                  : 'text-red-900 dark:text-red-200'
              }`}
            >
              Alexander Polynomial
              {selectedExample.alexanderPoly.distinguishes ? ' ✓' : ' ✗'}
            </h4>
            <span
              className={`text-xs px-2 py-1 rounded ${
                selectedExample.alexanderPoly.distinguishes
                  ? 'bg-green-200 dark:bg-green-800 text-green-900 dark:text-green-200'
                  : 'bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {selectedExample.alexanderPoly.distinguishes ? 'Distinguishes' : 'Fails'}
            </span>
          </div>
          <div className="space-y-1 text-sm">
            <div
              className={`font-mono text-center ${
                selectedExample.alexanderPoly.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot1.notation}: Δ(t) = {selectedExample.alexanderPoly.knot1}
            </div>
            <div
              className={`font-mono text-center ${
                selectedExample.alexanderPoly.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot2.notation}: Δ(t) = {selectedExample.alexanderPoly.knot2}
            </div>
          </div>
        </div>

        {/* Jones Polynomial */}
        <div
          className={`p-4 rounded-lg border-2 ${
            selectedExample.jonesPoly.distinguishes
              ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
              : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <h4
              className={`font-semibold ${
                selectedExample.jonesPoly.distinguishes
                  ? 'text-green-900 dark:text-green-200'
                  : 'text-red-900 dark:text-red-200'
              }`}
            >
              Jones Polynomial
              {selectedExample.jonesPoly.distinguishes ? ' ✓' : ' ✗'}
            </h4>
            <span
              className={`text-xs px-2 py-1 rounded ${
                selectedExample.jonesPoly.distinguishes
                  ? 'bg-green-200 dark:bg-green-800 text-green-900 dark:text-green-200'
                  : 'bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {selectedExample.jonesPoly.distinguishes ? 'Distinguishes' : 'Fails'}
            </span>
          </div>
          <div className="space-y-1 text-sm">
            <div
              className={`font-mono text-center ${
                selectedExample.jonesPoly.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot1.notation}: V(t) = {selectedExample.jonesPoly.knot1}
            </div>
            <div
              className={`font-mono text-center ${
                selectedExample.jonesPoly.distinguishes
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              {selectedExample.knot2.notation}: V(t) = {selectedExample.jonesPoly.knot2}
            </div>
          </div>
        </div>
      </div>

      {/* Conclusion */}
      <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">Conclusion</h4>
        <p className="text-sm text-blue-800 dark:text-blue-300">{selectedExample.conclusion}</p>
      </div>

      {/* Summary Statistics */}
      <div className="mb-6 grid md:grid-cols-3 gap-4">
        <div className="p-4 bg-muted rounded-lg border border-border">
          <div className="text-xs text-muted-foreground mb-1">Simple Invariants</div>
          <div className="text-2xl font-bold text-foreground">
            {[
              selectedExample.crossingNumber.distinguishes,
              selectedExample.signature.distinguishes,
              selectedExample.tricolorable.distinguishes,
            ].filter((d) => d).length}
            /3
          </div>
          <div className="text-xs text-muted-foreground">distinguish</div>
        </div>

        <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
          <div className="text-xs text-module mb-1">
            Alexander Polynomial
          </div>
          <div className="text-2xl font-bold text-purple-900 dark:text-purple-200">
            {selectedExample.alexanderPoly.distinguishes ? '✓' : '✗'}
          </div>
          <div className="text-xs text-module">
            {selectedExample.alexanderPoly.distinguishes ? 'Succeeds' : 'Fails'}
          </div>
        </div>

        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="text-xs text-green-600 dark:text-green-400 mb-1">Jones Polynomial</div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-200">
            {selectedExample.jonesPoly.distinguishes ? '✓' : '✗'}
          </div>
          <div className="text-xs text-green-600 dark:text-green-400">
            {selectedExample.jonesPoly.distinguishes ? 'Succeeds' : 'Fails'}
          </div>
        </div>
      </div>

    </>
  );
}
