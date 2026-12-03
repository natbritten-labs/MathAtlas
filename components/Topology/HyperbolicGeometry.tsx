'use client';

import React, { useState } from 'react';

interface HyperbolicKnotData {
  id: string;
  notation: string;
  name: string;
  geometry: 'Torus' | 'Satellite' | 'Hyperbolic';
  volume: number | null;
  description: string;
  properties: string[];
  explanation: string;
}

const HYPERBOLIC_KNOT_DATA: HyperbolicKnotData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    geometry: 'Torus',
    volume: null,
    description: 'The trivial knot - its complement is a solid torus, which is Seifert fibered.',
    properties: ['Torus knot', 'Genus 0', 'Seifert fibered'],
    explanation: 'The unknot is the trivial torus knot; its complement is a solid torus',
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    geometry: 'Torus',
    volume: null,
    description: 'Torus knot - its complement is Seifert fibered, so it is not hyperbolic.',
    properties: ['Torus knot T(3,2)', 'Seifert fibered', 'Fibered'],
    explanation: 'All torus knot complements are Seifert fibered - never hyperbolic',
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    geometry: 'Hyperbolic',
    volume: 2.02988,
    description: 'The first hyperbolic knot - complement has constant curvature -1.',
    properties: ['Hyperbolic', 'Smallest volume', 'Fibered'],
    explanation:
      'The figure-eight has the smallest hyperbolic volume of any knot: ~2.02988...',
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    geometry: 'Torus',
    volume: null,
    description: 'Torus knot T(5,2) - its complement is Seifert fibered.',
    properties: ['Torus knot T(5,2)', 'Seifert fibered', 'Fibered'],
    explanation: 'Another torus knot, so its complement is Seifert fibered',
  },
  {
    id: 'squareKnot',
    notation: '3₁ # 3₁*',
    name: 'Square Knot',
    geometry: 'Satellite',
    volume: null,
    description: 'A composite knot - its complement contains an essential torus, so it is neither a torus knot nor hyperbolic.',
    properties: ['Satellite', 'Composite', 'Genus 2'],
    explanation: 'Composite knots are satellite knots: a swallow-follow torus is essential in the complement',
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    geometry: 'Hyperbolic',
    volume: 2.82812,
    description: 'Hyperbolic knot with larger volume than figure-eight.',
    properties: ['Hyperbolic', 'Twist knot', 'Non-fibered'],
    explanation: 'Not a torus or satellite knot, so hyperbolic by Thurston\'s classification',
  },
  {
    id: 'stevedore',
    notation: '6₁',
    name: 'Stevedore',
    geometry: 'Hyperbolic',
    volume: 3.16396,
    description: 'Hyperbolic knot with volume > 3.',
    properties: ['Hyperbolic', 'Genus 1', 'Non-fibered'],
    explanation: 'First 6-crossing knot - hyperbolic geometry',
  },
];

export function HyperbolicGeometry() {
  const [selectedKnot, setSelectedKnot] = useState<HyperbolicKnotData>(
    HYPERBOLIC_KNOT_DATA[2]
  );

  const torusKnots = HYPERBOLIC_KNOT_DATA.filter((k) => k.geometry === 'Torus');
  const satelliteKnots = HYPERBOLIC_KNOT_DATA.filter((k) => k.geometry === 'Satellite');
  const hyperbolicKnots = HYPERBOLIC_KNOT_DATA.filter((k) => k.geometry === 'Hyperbolic');

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {HYPERBOLIC_KNOT_DATA.map((knot) => (
            <button
              key={knot.id}
              onClick={() => setSelectedKnot(knot)}
              className={`p-3 rounded-lg border-2 transition-all ${
                selectedKnot.id === knot.id
                  ? 'border-purple-500 bg-primary/10'
                  : knot.geometry === 'Hyperbolic'
                    ? 'border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/10 hover:border-purple-300'
                    : knot.geometry === 'Satellite'
                      ? 'border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/10 hover:border-purple-300'
                      : 'border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/10 hover:border-purple-300'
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

      {/* Geometry Display */}
      <div className="mb-6 p-6 bg-primary/10 rounded-lg border border-primary/30">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-module mb-2">
            Geometric Structure
          </div>
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2">
            {selectedKnot.geometry}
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
          Geometric Properties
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

      {/* Hyperbolic Volume (if hyperbolic) */}
      {selectedKnot.geometry === 'Hyperbolic' && selectedKnot.volume !== null && (
        <div className="mb-6 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-3 text-center">
            Hyperbolic Volume
          </h4>
          <div className="text-center">
            <div className="text-5xl font-bold text-blue-900 dark:text-blue-200 mb-2 font-mono">
              {selectedKnot.volume.toFixed(5)}
            </div>
            <div className="text-sm text-blue-800 dark:text-blue-300">
              By Mostow rigidity the volume is a well-defined knot invariant, though distinct
              knots can share the same volume.
            </div>
          </div>
        </div>
      )}

      {/* Geometrization Classification */}
      <div className="mb-6 grid md:grid-cols-3 gap-4">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <h4 className="font-semibold text-red-900 dark:text-red-200 mb-3">
            Torus ({torusKnots.length})
          </h4>
          <p className="text-xs text-red-800 dark:text-red-300 mb-3">
            Seifert fibered complements
          </p>
          <ul className="space-y-1">
            {torusKnots.map((knot) => (
              <li
                key={knot.id}
                className="text-sm text-red-800 dark:text-red-300 font-mono"
              >
                {knot.notation} - {knot.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-900 dark:text-green-200 mb-3">
            Satellite ({satelliteKnots.length})
          </h4>
          <p className="text-xs text-green-800 dark:text-green-300 mb-3">
            Complements contain an essential torus
          </p>
          <ul className="space-y-1">
            {satelliteKnots.map((knot) => (
              <li
                key={knot.id}
                className="text-sm text-green-800 dark:text-green-300 font-mono"
              >
                {knot.notation} - {knot.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-3">
            Hyperbolic ({hyperbolicKnots.length})
          </h4>
          <p className="text-xs text-blue-800 dark:text-blue-300 mb-3">
            Most knots!
          </p>
          <ul className="space-y-1">
            {hyperbolicKnots.map((knot) => (
              <li
                key={knot.id}
                className="text-sm text-blue-800 dark:text-blue-300 font-mono"
              >
                {knot.notation} - {knot.name}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Volume Table */}
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Knot
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Thurston Type
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Hyperbolic Volume
              </th>
            </tr>
          </thead>
          <tbody>
            {HYPERBOLIC_KNOT_DATA.map((knot, index) => (
              <tr
                key={knot.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {knot.name} ({knot.notation})
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                      knot.geometry === 'Hyperbolic'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-200'
                        : knot.geometry === 'Satellite'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-200'
                          : 'bg-red-100 dark:bg-red-900/30 text-red-900 dark:text-red-200'
                    }`}
                  >
                    {knot.geometry}
                  </span>
                </td>
                <td className="px-4 py-3 text-center font-mono text-foreground/80">
                  {knot.volume !== null ? knot.volume.toFixed(5) : '--'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
