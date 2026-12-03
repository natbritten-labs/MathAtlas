'use client';

import React, { useState } from 'react';
import { Info, ArrowRight } from 'lucide-react';

interface KnotUnknottingData {
  id: string;
  notation: string;
  name: string;
  unknottingNumber: number;
  description: string;
  strategy: string;
}

const KNOT_UNKNOTTING_DATA: KnotUnknottingData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    unknottingNumber: 0,
    description: 'Already unknotted - no crossing changes needed!',
    strategy: 'The unknot is trivial, so no unknotting operations are required.',
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    unknottingNumber: 1,
    description: 'One crossing change is sufficient to unknot the trefoil.',
    strategy:
      'Change any one of the three crossings from over to under (or vice versa) to get the unknot.',
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    unknottingNumber: 1,
    description: 'Despite having 4 crossings, only 1 change is needed.',
    strategy:
      'Change one specific crossing to transform the figure-eight into the unknot.',
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    unknottingNumber: 2,
    description: 'Requires two crossing changes to unknot.',
    strategy:
      'Two carefully chosen crossing changes will reduce the cinquefoil to the unknot.',
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    unknottingNumber: 1,
    description: 'Only one crossing change needed despite 5 crossings.',
    strategy: 'Change one of the crossing to unknot this 5-crossing knot.',
  },
  {
    id: 'stevedore',
    notation: '6₁',
    name: 'Stevedore',
    unknottingNumber: 1,
    description: 'One crossing change unknots this 6-crossing knot.',
    strategy: 'A single strategic crossing change reduces it to the unknot.',
  },
];

/**
 * Demo 3: Unknotting Number Explorer
 * Explore the unknotting number - the minimum crossing changes needed
 */
export function UnknottingNumberExplorer() {
  const [selectedKnot, setSelectedKnot] = useState<KnotUnknottingData>(KNOT_UNKNOTTING_DATA[1]); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {KNOT_UNKNOTTING_DATA.map((knot) => (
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
              <div className="text-xs text-muted-foreground">{knot.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Unknotting Number Display */}
      <div className="mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border-2 border-primary/30">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-module mb-2">
            Unknotting Number
          </div>
          <div className="text-6xl font-bold text-purple-900 dark:text-purple-100 mb-2">
            {selectedKnot.unknottingNumber}
          </div>
          <div className="text-lg font-semibold text-purple-800 dark:text-purple-200 mb-4">
            {selectedKnot.name} ({selectedKnot.notation})
          </div>
          <div className="text-sm text-purple-800 dark:text-purple-300">
            {selectedKnot.description}
          </div>
        </div>
      </div>

      {/* Visual Process */}
      <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950 dark:to-cyan-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-4">
          Unknotting Process
        </h4>
        <div className="flex items-center justify-center gap-6">
          {/* Original Knot */}
          <div className="text-center">
            <div className="w-24 h-24 rounded-lg bg-card border-2 border-blue-300 dark:border-blue-700 flex items-center justify-center mb-2">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {selectedKnot.notation}
              </div>
            </div>
            <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
              Original Knot
            </div>
          </div>

          {/* Arrow with crossing changes */}
          <div className="flex flex-col items-center">
            <ArrowRight className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-1" />
            <div className="text-xs font-medium text-blue-700 dark:text-blue-300 text-center">
              {selectedKnot.unknottingNumber}{' '}
              {selectedKnot.unknottingNumber === 1 ? 'change' : 'changes'}
            </div>
          </div>

          {/* Unknot */}
          <div className="text-center">
            <div className="w-24 h-24 rounded-lg bg-card border-2 border-green-300 dark:border-green-700 flex items-center justify-center mb-2">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">0₁</div>
            </div>
            <div className="text-xs font-medium text-green-700 dark:text-green-300">Unknot</div>
          </div>
        </div>
      </div>

      {/* Strategy */}
      <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/30">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          Unknotting Strategy
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-300">{selectedKnot.strategy}</p>
      </div>

      {/* Unknotting Number Table */}
      <div className="mb-6 overflow-hidden rounded-lg border border-border">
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
                Unknotting #
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Note
              </th>
            </tr>
          </thead>
          <tbody>
            {KNOT_UNKNOTTING_DATA.map((knot, index) => (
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
                  {knot.notation === '0₁' ? '0' : knot.notation.match(/\d+/)?.[0]}
                </td>
                <td className="px-4 py-3 text-center">
                  <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-purple-900 dark:text-purple-200 font-bold">
                    {knot.unknottingNumber}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {knot.unknottingNumber === 0
                    ? 'Already unknotted'
                    : knot.unknottingNumber === 1
                      ? 'One change suffices'
                      : 'Multiple changes needed'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* What is a Crossing Change? */}
      <div className="mb-6 p-4 bg-muted rounded-lg border border-border">
        <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
          <Info className="w-4 h-4" />
          What is a Crossing Change?
        </h4>
        <p className="text-sm text-foreground/80 mb-3">
          A <strong>crossing change</strong> takes an over-crossing and changes it to an
          under-crossing, or vice versa. This is like cutting the rope, flipping one strand, and
          reconnecting it.
        </p>
        <div className="flex items-center justify-center gap-8 py-4">
          <div className="text-center">
            <svg viewBox="0 0 100 100" className="w-24 h-24 bg-white rounded">
              <path
                d="M 20 50 L 50 50"
                stroke="#8B5CF6"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <line x1="45" y1="50" x2="55" y2="50" stroke="white" strokeWidth="10" />
              <path
                d="M 50 20 L 50 80"
                stroke="#EC4899"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M 50 50 L 80 50"
                stroke="#8B5CF6"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-xs text-muted-foreground mt-1">Over-crossing</div>
          </div>
          <ArrowRight className="w-6 h-6 text-gray-400" />
          <div className="text-center">
            <svg viewBox="0 0 100 100" className="w-24 h-24 bg-white rounded">
              <path
                d="M 50 20 L 50 50"
                stroke="#EC4899"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <line x1="50" y1="45" x2="50" y2="55" stroke="white" strokeWidth="10" />
              <path
                d="M 20 50 L 80 50"
                stroke="#8B5CF6"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M 50 50 L 50 80"
                stroke="#EC4899"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-xs text-muted-foreground mt-1">Under-crossing</div>
          </div>
        </div>
      </div>

    </>
  );
}
