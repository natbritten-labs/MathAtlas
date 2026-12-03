'use client';

import React, { useState } from 'react';

interface KnotGenusData {
  id: string;
  notation: string;
  name: string;
  genus: number;
  seifertGenus: number;
  isMinimal: boolean;
  crossingNumber: number;
  unknottingNumber: number;
  description: string;
  properties: string[];
}

const KNOT_GENUS_DATA: KnotGenusData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    genus: 0,
    seifertGenus: 0,
    isMinimal: true,
    crossingNumber: 0,
    unknottingNumber: 0,
    description: 'The unknot bounds a disk (genus 0).',
    properties: ['Genus 0', 'Slice knot', 'Fibered'],
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    genus: 1,
    seifertGenus: 1,
    isMinimal: true,
    crossingNumber: 3,
    unknottingNumber: 1,
    description: 'The trefoil has minimal genus 1 - it cannot bound a disk.',
    properties: ['Genus 1', 'Torus knot', 'Fibered', 'Non-slice'],
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    genus: 1,
    seifertGenus: 1,
    isMinimal: true,
    crossingNumber: 4,
    unknottingNumber: 1,
    description: 'Also genus 1, like the trefoil.',
    properties: ['Genus 1', 'Hyperbolic', 'Fibered', 'Non-slice'],
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    genus: 2,
    seifertGenus: 2,
    isMinimal: true,
    crossingNumber: 5,
    unknottingNumber: 2,
    description: 'Higher genus torus knot.',
    properties: ['Genus 2', 'Torus knot', 'Fibered', 'Non-slice'],
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    genus: 1,
    seifertGenus: 1,
    isMinimal: true,
    crossingNumber: 5,
    unknottingNumber: 1,
    description: 'A twist knot with genus 1, unlike the genus-2 torus knot 5₁.',
    properties: ['Genus 1', 'Twist knot', 'Non-fibered', 'Non-slice'],
  },
  {
    id: 'stevedore',
    notation: '6₁',
    name: 'Stevedore',
    genus: 1,
    seifertGenus: 1,
    isMinimal: true,
    crossingNumber: 6,
    unknottingNumber: 1,
    description: '6 crossings but still genus 1.',
    properties: ['Genus 1', 'Hyperbolic', 'Non-fibered', 'Slice'],
  },
];

export function KnotGenusCalculator() {
  const [selectedKnot, setSelectedKnot] = useState<KnotGenusData>(KNOT_GENUS_DATA[1]);

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {KNOT_GENUS_DATA.map((knot) => (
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

      {/* Genus Display */}
      <div className="mb-6 p-6 bg-primary/10 rounded-lg border border-primary/30">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-module mb-2">
            Knot Genus
          </div>
          <div className="text-6xl font-bold text-purple-900 dark:text-purple-100 mb-2">
            {selectedKnot.genus}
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

      {/* Invariant Comparison */}
      <div className="mb-6 grid md:grid-cols-3 gap-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-xs text-blue-700 dark:text-blue-300 mb-1">Crossing Number</div>
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-200">
            {selectedKnot.crossingNumber}
          </div>
        </div>
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="text-xs text-green-700 dark:text-green-300 mb-1">Genus</div>
          <div className="text-3xl font-bold text-green-900 dark:text-green-200">
            {selectedKnot.genus}
          </div>
        </div>
        <div className="p-4 bg-pink-50 dark:bg-pink-900/20 rounded-lg border border-pink-200 dark:border-pink-800">
          <div className="text-xs text-pink-700 dark:text-pink-300 mb-1">Unknotting Number</div>
          <div className="text-3xl font-bold text-pink-900 dark:text-pink-200">
            {selectedKnot.unknottingNumber}
          </div>
        </div>
      </div>

      {/* Seifert vs Minimal */}
      <div className="mb-6 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
        <h4 className="font-semibold text-orange-900 dark:text-orange-200 mb-3">
          Seifert Algorithm Genus
        </h4>
        <p className="text-sm text-orange-800 dark:text-orange-300 mb-3">
          The Seifert algorithm always produces a surface, but it might not be minimal!
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-3 bg-card rounded-lg">
            <div className="text-xs text-orange-700 dark:text-orange-400 mb-1">
              Seifert Genus
            </div>
            <div className="text-2xl font-bold text-orange-900 dark:text-orange-200">
              {selectedKnot.seifertGenus}
            </div>
          </div>
          <div className="p-3 bg-card rounded-lg">
            <div className="text-xs text-orange-700 dark:text-orange-400 mb-1">
              Minimal Genus
            </div>
            <div className="text-2xl font-bold text-orange-900 dark:text-orange-200">
              {selectedKnot.genus}
            </div>
          </div>
        </div>
        <div className="mt-3 text-center">
          {selectedKnot.isMinimal ? (
            <span className="inline-block px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-200 rounded-full text-sm font-medium">
              Seifert algorithm found the minimal genus
            </span>
          ) : (
            <span className="inline-block px-4 py-2 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-900 dark:text-yellow-200 rounded-full text-sm font-medium">
              Seifert genus is larger than minimal genus
            </span>
          )}
        </div>
      </div>

      {/* Genus Table */}
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Knot
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Crossings
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Genus
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Unknotting #
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Type
              </th>
            </tr>
          </thead>
          <tbody>
            {KNOT_GENUS_DATA.map((knot, index) => (
              <tr
                key={knot.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {knot.name} ({knot.notation})
                </td>
                <td className="px-4 py-3 text-center font-mono text-foreground/80">
                  {knot.crossingNumber}
                </td>
                <td className="px-4 py-3 text-center">
                  <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-purple-900 dark:text-purple-200 font-bold">
                    {knot.genus}
                  </span>
                </td>
                <td className="px-4 py-3 text-center font-mono text-foreground/80">
                  {knot.unknottingNumber}
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {knot.properties.find((p) => p.includes('Torus') || p.includes('Hyperbolic') || p.includes('Twist'))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
