'use client';

import React, { useState } from 'react';

interface KnotGroupData {
  id: string;
  notation: string;
  name: string;
  presentation: string;
  generators: string[];
  relations: string[];
  abelianization: string;
  description: string;
  properties: string[];
}

const KNOT_GROUP_DATA: KnotGroupData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    presentation: '⟨a | ⟩ ≅ ℤ',
    generators: ['a'],
    relations: [],
    abelianization: 'ℤ',
    description: 'The infinite cyclic group - one generator, no relations.',
    properties: ['Abelian', 'Infinite cyclic', 'Simplest knot group'],
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    presentation: '⟨a, b | aba = bab⟩',
    generators: ['a', 'b'],
    relations: ['aba = bab'],
    abelianization: 'ℤ',
    description: 'The braid group B₃ - first non-abelian knot group.',
    properties: ['Non-abelian', 'Braid group', 'Two generators'],
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    presentation: '⟨a, b | aba⁻¹b⁻¹a = ba⁻¹b⁻¹ab⟩',
    generators: ['a', 'b'],
    relations: ['aba⁻¹b⁻¹a = ba⁻¹b⁻¹ab'],
    abelianization: 'ℤ',
    description: 'A complex non-abelian group with intricate relations.',
    properties: ['Non-abelian', 'Two generators', 'Long relation'],
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    presentation: '⟨a, b | ababa = babab⟩',
    generators: ['a', 'b'],
    relations: ['ababa = babab'],
    abelianization: 'ℤ',
    description: 'Related to the braid group - torus knot structure.',
    properties: ['Non-abelian', 'Torus knot', 'Braid-like'],
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    presentation: '⟨a, b | abab⁻¹a⁻¹ba = bab⁻¹a⁻¹bab⟩',
    generators: ['a', 'b'],
    relations: ['abab⁻¹a⁻¹ba = bab⁻¹a⁻¹bab'],
    abelianization: 'ℤ',
    description: 'Different from 5₁ - distinct fundamental group.',
    properties: ['Non-abelian', 'Two generators', 'Twist knot'],
  },
];

/**
 * Demo 2: Knot Group Calculator
 * Calculate and explore fundamental groups of different knots
 */
export function KnotGroupCalculator() {
  const [selectedKnot, setSelectedKnot] = useState<KnotGroupData>(KNOT_GROUP_DATA[1]); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {KNOT_GROUP_DATA.map((knot) => (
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

      {/* Group Presentation Display */}
      <div className="mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border-2 border-primary/30">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-module mb-2">
            Fundamental Group Presentation
          </div>
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2 font-mono">
            π₁(S³ - K) = {selectedKnot.presentation}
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
          Group Properties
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

      {/* Generators and Relations */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        {/* Generators */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-3">
            Generators
          </h4>
          <div className="space-y-2">
            {selectedKnot.generators.map((gen, index) => (
              <div
                key={index}
                className="p-2 bg-card rounded font-mono text-blue-800 dark:text-blue-300"
              >
                {gen}
              </div>
            ))}
          </div>
          <p className="text-xs text-blue-700 dark:text-blue-400 mt-3">
            {selectedKnot.generators.length === 1
              ? '1 generator - cyclic group'
              : `${selectedKnot.generators.length} generators`}
          </p>
        </div>

        {/* Relations */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-900 dark:text-green-200 mb-3">
            Relations
          </h4>
          <div className="space-y-2">
            {selectedKnot.relations.length > 0 ? (
              selectedKnot.relations.map((rel, index) => (
                <div
                  key={index}
                  className="p-2 bg-card rounded font-mono text-sm text-green-800 dark:text-green-300"
                >
                  {rel}
                </div>
              ))
            ) : (
              <div className="p-2 bg-card rounded text-green-800 dark:text-green-300 italic">
                No relations - free group!
              </div>
            )}
          </div>
          <p className="text-xs text-green-700 dark:text-green-400 mt-3">
            {selectedKnot.relations.length === 0
              ? 'Free group (no constraints)'
              : `${selectedKnot.relations.length} relation(s)`}
          </p>
        </div>
      </div>

      {/* Abelianization */}
      <div className="mb-6 p-4 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-950 dark:to-purple-950 rounded-lg border border-pink-200 dark:border-pink-800">
        <h4 className="font-semibold text-pink-900 dark:text-pink-200 mb-3">
          Abelianization
        </h4>
        <p className="text-sm text-pink-800 dark:text-pink-300 mb-2">
          The <strong>abelianization</strong> H₁(S³ - K) is the largest abelian quotient of the
          knot group. It&apos;s obtained by making all generators commute.
        </p>
        <div className="p-3 bg-card rounded-lg text-center">
          <div className="text-sm text-pink-700 dark:text-pink-300 mb-1">
            H₁(S³ - K) = π₁(S³ - K)<sub>ab</sub>
          </div>
          <div className="text-2xl font-bold text-pink-900 dark:text-pink-200 font-mono">
            {selectedKnot.abelianization}
          </div>
        </div>
        <p className="text-sm text-pink-800 dark:text-pink-300 mt-3">
          Remarkably, the abelianization of <strong>any knot group is ℤ</strong>! This is because
          every knot has a Seifert surface, and the linking number with that surface generates
          the first homology.
        </p>
      </div>

      {/* Knot Group Table */}
      <div className="mb-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Knot
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Presentation
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Abelian?
              </th>
            </tr>
          </thead>
          <tbody>
            {KNOT_GROUP_DATA.map((knot, index) => (
              <tr
                key={knot.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                  {knot.name} ({knot.notation})
                </td>
                <td className="px-4 py-3 font-mono text-xs text-foreground/80">
                  {knot.presentation}
                </td>
                <td className="px-4 py-3 text-center">
                  {knot.properties.includes('Abelian') ? (
                    <span className="text-green-600 dark:text-green-400">✓</span>
                  ) : (
                    <span className="text-red-600 dark:text-red-400">✗</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Wirtinger Presentation */}
      <div className="mb-6 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
        <h4 className="font-semibold text-orange-900 dark:text-orange-200 mb-3">
          Computing the Presentation: Wirtinger Method
        </h4>
        <p className="text-sm text-orange-800 dark:text-orange-300 mb-2">
          The <strong>Wirtinger presentation</strong> is an algorithmic method to compute the
          knot group from a knot diagram:
        </p>
        <ol className="text-sm text-orange-800 dark:text-orange-300 list-decimal list-inside space-y-1">
          <li>
            <strong>Generators:</strong> One generator for each arc of the knot diagram
          </li>
          <li>
            <strong>Relations:</strong> One relation for each crossing
          </li>
          <li>
            At crossing where arc x goes over arcs a and b: relation is <code>xax⁻¹ = b</code>
          </li>
          <li>
            Simplify using Tietze transformations to get a minimal presentation
          </li>
        </ol>
      </div>

    </>
  );
}
