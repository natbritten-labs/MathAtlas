'use client';

import React, { useState } from 'react';
import { Info, Check, X } from 'lucide-react';

interface KnotTricolorData {
  id: string;
  notation: string;
  name: string;
  tricolorable: boolean;
  colorScheme?: string[];
  explanation: string;
  diagram: React.ReactNode;
}

const KNOT_TRICOLOR_DATA: KnotTricolorData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    tricolorable: false,
    explanation:
      'The unknot has no crossings, so it can only be colored with one color. Not tricolorable.',
    diagram: (
      <circle
        cx="100"
        cy="100"
        r="60"
        fill="none"
        stroke="#EF4444"
        strokeWidth="8"
        strokeLinecap="round"
      />
    ),
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    tricolorable: true,
    colorScheme: ['#EF4444', '#3B82F6', '#10B981'],
    explanation:
      'The trefoil is tricolorable! Each strand can be assigned one of three colors following the tricoloring rules.',
    diagram: (
      <g>
        {/* Red strand */}
        <path
          d="M 100 160 Q 40 140 50 80 T 100 40"
          fill="none"
          stroke="#EF4444"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Blue strand */}
        <path
          d="M 100 40 Q 160 40 150 100"
          fill="none"
          stroke="#3B82F6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Green strand */}
        <path
          d="M 150 100 Q 140 140 100 160"
          fill="none"
          stroke="#10B981"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Under-crossing gaps */}
        <path d="M 85 110 L 75 95" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path d="M 115 95 L 105 110" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path d="M 125 125 L 115 140" stroke="white" strokeWidth="12" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    tricolorable: false,
    explanation:
      'The figure-eight knot cannot be tricolored. Try as you might, you cannot assign three colors following the rules!',
    diagram: (
      <g>
        <ellipse
          cx="100"
          cy="70"
          rx="50"
          ry="30"
          fill="none"
          stroke="#EF4444"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <ellipse
          cx="100"
          cy="130"
          rx="50"
          ry="30"
          fill="none"
          stroke="#EF4444"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <rect x="95" y="95" width="10" height="10" fill="white" />
        <rect x="75" y="95" width="10" height="10" fill="white" />
        <rect x="115" y="95" width="10" height="10" fill="white" />
      </g>
    ),
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    tricolorable: false,
    explanation:
      'Like the figure-eight, the cinquefoil cannot be tricolored despite having more crossings.',
    diagram: (
      <circle
        cx="100"
        cy="100"
        r="60"
        fill="none"
        stroke="#EF4444"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray="20,5"
      />
    ),
  },
];

/**
 * Demo 2: Tricolorability Checker
 * Check if knots are tricolorable - a simple but powerful invariant
 */
export function TricolorabilityChecker() {
  const [selectedKnot, setSelectedKnot] = useState<KnotTricolorData>(KNOT_TRICOLOR_DATA[1]); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot to Check
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {KNOT_TRICOLOR_DATA.map((knot) => (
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

      {/* Result Display */}
      <div
        className={`mb-6 p-6 rounded-lg border-2 ${
          selectedKnot.tricolorable
            ? 'bg-green-50 dark:bg-green-900/20 border-green-500'
            : 'bg-red-50 dark:bg-red-900/20 border-red-500'
        }`}
      >
        <div className="flex items-start gap-4 mb-4">
          <div className="flex-shrink-0">
            {selectedKnot.tricolorable ? (
              <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center">
                <Check className="w-8 h-8 text-white" />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center">
                <X className="w-8 h-8 text-white" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <h4
              className={`text-2xl font-bold mb-2 ${
                selectedKnot.tricolorable
                  ? 'text-green-900 dark:text-green-200'
                  : 'text-red-900 dark:text-red-200'
              }`}
            >
              {selectedKnot.tricolorable ? 'Tricolorable ✓' : 'Not Tricolorable ✗'}
            </h4>
            <p
              className={`text-sm ${
                selectedKnot.tricolorable
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300'
              }`}
            >
              <strong>{selectedKnot.name}</strong> ({selectedKnot.notation})
            </p>
          </div>
        </div>

        <p
          className={`text-sm ${
            selectedKnot.tricolorable
              ? 'text-green-800 dark:text-green-300'
              : 'text-red-800 dark:text-red-300'
          }`}
        >
          {selectedKnot.explanation}
        </p>
      </div>

      {/* Diagram Display */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-8 border-2 border-primary/30">
          <div className="flex justify-center">
            <svg viewBox="0 0 200 200" className="w-64 h-64">
              <rect width="200" height="200" fill="white" />
              {selectedKnot.diagram}
            </svg>
          </div>
          {selectedKnot.tricolorable && selectedKnot.colorScheme && (
            <div className="mt-4 flex justify-center gap-4">
              {selectedKnot.colorScheme.map((color, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-full border-2 border-border"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm font-medium text-foreground/80">
                    Color {index + 1}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tricoloring Rules */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-3 flex items-center gap-2">
          <Info className="w-4 h-4" />
          Tricoloring Rules
        </h4>
        <div className="space-y-3 text-sm text-blue-800 dark:text-blue-300">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold flex-shrink-0">
              1
            </div>
            <div>
              <div className="font-medium mb-1">Three Colors Available</div>
              <div>You have exactly three colors to work with (e.g., red, blue, green).</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold flex-shrink-0">
              2
            </div>
            <div>
              <div className="font-medium mb-1">Crossing Rule</div>
              <div>
                At each crossing, either all three strands have the same color, or all three
                strands have different colors.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold flex-shrink-0">
              3
            </div>
            <div>
              <div className="font-medium mb-1">Non-Trivial Coloring</div>
              <div>
                At least two colors must be used (using just one color doesn&apos;t count).
              </div>
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
