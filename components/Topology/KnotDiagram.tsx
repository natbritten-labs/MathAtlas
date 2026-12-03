'use client';

import React, { useState } from 'react';

interface KnotDiagramOption {
  id: string;
  name: string;
  crossings: number;
  description: string;
  svg: React.ReactNode;
}

const KNOT_DIAGRAMS: KnotDiagramOption[] = [
  {
    id: 'unknot',
    name: 'Unknot (0₁)',
    crossings: 0,
    description: 'A simple circle with no crossings.',
    svg: (
      <circle
        cx="100"
        cy="100"
        r="60"
        fill="none"
        stroke="#8B5CF6"
        strokeWidth="8"
        strokeLinecap="round"
      />
    ),
  },
  {
    id: 'trefoil',
    name: 'Trefoil (3₁)',
    crossings: 3,
    description: 'The simplest non-trivial knot with 3 crossings.',
    svg: (
      <g>
        {/* Bottom loop */}
        <path
          d="M 100 160 Q 40 140 50 80 T 100 40"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Top right */}
        <path
          d="M 100 40 Q 160 40 150 100"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Middle crossing - over */}
        <path
          d="M 150 100 Q 140 140 100 160"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Under-crossing gaps (white) */}
        <path
          d="M 85 110 L 75 95"
          stroke="white"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 115 95 L 105 110"
          stroke="white"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 125 125 L 115 140"
          stroke="white"
          strokeWidth="12"
          strokeLinecap="round"
        />
      </g>
    ),
  },
  {
    id: 'figureEight',
    name: 'Figure-Eight (4₁)',
    crossings: 4,
    description: 'A knot with 4 crossings shaped like the number 8.',
    svg: (
      <g>
        {/* Top loop */}
        <ellipse
          cx="100"
          cy="70"
          rx="50"
          ry="30"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Bottom loop */}
        <ellipse
          cx="100"
          cy="130"
          rx="50"
          ry="30"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Center crossing - white gaps */}
        <rect x="95" y="95" width="10" height="10" fill="white" />
        <rect x="75" y="95" width="10" height="10" fill="white" />
        <rect x="115" y="95" width="10" height="10" fill="white" />
      </g>
    ),
  },
  {
    id: 'hopfLink',
    name: 'Hopf Link (2₁²)',
    crossings: 2,
    description: 'Two circles linked together.',
    svg: (
      <g>
        {/* Left circle */}
        <circle
          cx="70"
          cy="100"
          r="40"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Right circle with gaps */}
        <path
          d="M 130 60 A 40 40 0 0 1 130 140"
          fill="none"
          stroke="#34D399"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 130 140 A 40 40 0 0 1 130 60"
          fill="none"
          stroke="#34D399"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Crossing gaps */}
        <line x1="95" y1="80" x2="105" y2="80" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <line x1="95" y1="120" x2="105" y2="120" stroke="white" strokeWidth="12" strokeLinecap="round" />
      </g>
    ),
  },
];

/**
 * Demo 2: Knot Diagrams
 * 2D projections of knots with crossing information
 */
export function KnotDiagram() {
  const [selectedDiagram, setSelectedDiagram] = useState<KnotDiagramOption>(KNOT_DIAGRAMS[1]);

  return (
    <div>
      {/* Diagram Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {KNOT_DIAGRAMS.map((diagram) => (
            <button
              key={diagram.id}
              onClick={() => setSelectedDiagram(diagram)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedDiagram.id === diagram.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-sm font-semibold text-foreground">
                {diagram.name}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {diagram.crossings} {diagram.crossings === 1 ? 'crossing' : 'crossings'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Diagram Display */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-8 border-2 border-primary/30">
          <div className="flex justify-center">
            <svg viewBox="0 0 200 200" className="w-64 h-64">
              <rect width="200" height="200" fill="white" />
              {selectedDiagram.svg}
            </svg>
          </div>
        </div>
      </div>

      {/* Diagram Details */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Crossing Number */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-1">
            Crossing Number
          </div>
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-200">
            {selectedDiagram.crossings}
          </div>
          <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
            Minimum crossings in any diagram
          </div>
        </div>

        {/* Notation */}
        <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
          <div className="text-sm font-medium text-module mb-1">
            Notation
          </div>
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-200">
            {selectedDiagram.name.match(/\((.+)\)/)?.[1] || 'N/A'}
          </div>
          <div className="text-xs text-module mt-1">
            Alexander-Briggs notation
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border border-primary/30 mb-6">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          {selectedDiagram.name}
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-300">
          {selectedDiagram.description}
        </p>
      </div>

    </div>
  );
}
