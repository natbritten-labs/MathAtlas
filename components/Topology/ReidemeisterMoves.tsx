'use client';

import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface Move {
  id: string;
  name: string;
  romanNumeral: string;
  description: string;
  before: React.ReactNode;
  after: React.ReactNode;
  explanation: string;
}

const REIDEMEISTER_MOVES: Move[] = [
  {
    id: 'r1',
    name: 'Twist/Untwist',
    romanNumeral: 'I',
    description: 'Add or remove a twist in the rope.',
    before: (
      <g>
        {/* Straight strand */}
        <path
          d="M 30 100 Q 70 100 100 100"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 100 100 Q 130 100 170 100"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
    ),
    after: (
      <g>
        {/* Strand with loop */}
        <path
          d="M 30 100 Q 60 100 75 70"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 75 70 Q 90 40 105 40 Q 120 40 125 70"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 125 70 Q 130 85 125 100"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Under crossing */}
        <line x1="95" y1="95" x2="105" y2="105" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 95 105 Q 110 100 125 100 Q 140 100 170 100"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
    ),
    explanation: 'You can add or remove a simple twist without changing the knot.',
  },
  {
    id: 'r2',
    name: 'Poke/Unpoke',
    romanNumeral: 'II',
    description: 'Slide one strand over or under another.',
    before: (
      <g>
        {/* Two parallel strands */}
        <path
          d="M 30 70 Q 100 70 170 70"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 30 130 Q 100 130 170 130"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
    ),
    after: (
      <g>
        {/* Two strands with crossings */}
        <path
          d="M 30 70 Q 60 70 80 90"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <line x1="80" y1="100" x2="90" y2="110" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 80 110 Q 100 130 120 130"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <line x1="110" y1="90" x2="120" y2="100" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 120 90 Q 140 70 170 70"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Pink strand */}
        <path
          d="M 30 130 Q 60 130 80 110"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 80 90 Q 100 70 120 70"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 120 110 Q 140 130 170 130"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
    ),
    explanation: 'You can slide one strand over another, creating or removing two crossings.',
  },
  {
    id: 'r3',
    name: 'Slide',
    romanNumeral: 'III',
    description: 'Slide a strand over or under a crossing.',
    before: (
      <g>
        {/* Triangle configuration - before */}
        {/* Bottom strand */}
        <path
          d="M 30 140 Q 100 140 170 140"
          fill="none"
          stroke="#34D399"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Purple strand */}
        <path
          d="M 50 60 L 80 120"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <line x1="88" y1="133" x2="92" y2="140" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 96 147 L 150 60"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Pink strand */}
        <line x1="65" y1="78" x2="70" y2="85" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 30 60 L 60 70"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 75 93 L 140 170"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
    ),
    after: (
      <g>
        {/* Triangle configuration - after */}
        {/* Bottom strand */}
        <path
          d="M 30 140 Q 100 140 170 140"
          fill="none"
          stroke="#34D399"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Purple strand - now on right */}
        <path
          d="M 150 60 L 120 120"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <line x1="112" y1="133" x2="108" y2="140" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 104 147 L 50 60"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Pink strand - now on left */}
        <line x1="130" y1="78" x2="135" y2="85" stroke="white" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 170 60 L 140 70"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 125 93 L 60 170"
          fill="none"
          stroke="#EC4899"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
    ),
    explanation: 'You can slide a strand through a crossing, as long as it doesn\'t involve the crossing itself.',
  },
];

/**
 * Demo 3: Reidemeister Moves
 * Interactive demonstration of the three fundamental knot moves
 */
export function ReidemeisterMoves() {
  const [selectedMove, setSelectedMove] = useState<Move>(REIDEMEISTER_MOVES[0]);
  const [showAfter, setShowAfter] = useState(false);

  return (
    <div>
      {/* Move Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a Reidemeister Move
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {REIDEMEISTER_MOVES.map((move) => (
            <button
              key={move.id}
              onClick={() => {
                setSelectedMove(move);
                setShowAfter(false);
              }}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedMove.id === move.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  {move.romanNumeral}
                </div>
                <div className="font-semibold text-foreground">{move.name}</div>
              </div>
              <div className="text-xs text-muted-foreground">{move.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Move Visualization */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-6 border-2 border-primary/30">
          <div className="flex items-center justify-center gap-8">
            {/* Before */}
            <div className="text-center">
              <div className="text-sm font-medium text-purple-900 dark:text-purple-200 mb-2">
                Before
              </div>
              <svg viewBox="0 0 200 200" className="w-40 h-40 bg-white rounded-lg">
                {selectedMove.before}
              </svg>
            </div>

            {/* Arrow */}
            <div>
              <button
                onClick={() => setShowAfter(!showAfter)}
                className="p-4 rounded-full bg-purple-500 hover:bg-primary/90 text-white transition-colors"
              >
                <ArrowRight className="w-8 h-8" />
              </button>
            </div>

            {/* After */}
            <div className="text-center">
              <div className="text-sm font-medium text-pink-900 dark:text-pink-200 mb-2">After</div>
              <svg
                viewBox="0 0 200 200"
                className={`w-40 h-40 bg-white rounded-lg transition-opacity ${
                  showAfter ? 'opacity-100' : 'opacity-30'
                }`}
              >
                {selectedMove.after}
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Move Details */}
      <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border border-primary/30">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg">
            {selectedMove.romanNumeral}
          </div>
          <h4 className="font-bold text-purple-900 dark:text-purple-200 text-lg">
            Reidemeister Move {selectedMove.romanNumeral}: {selectedMove.name}
          </h4>
        </div>
        <p className="text-sm text-purple-800 dark:text-purple-300">{selectedMove.explanation}</p>
      </div>

    </div>
  );
}
