'use client';

import React, { useState } from 'react';
import { Check, X, Shuffle } from 'lucide-react';

interface Shape {
  id: string;
  name: string;
  genus: number;
  description: string;
  svg: React.ReactNode;
}

const SHAPES: Shape[] = [
  {
    id: 'sphere',
    name: 'Sphere',
    genus: 0,
    description: 'No holes - like a ball',
    svg: (
      <circle cx="50" cy="50" r="40" fill="#60A5FA" stroke="#1E40AF" strokeWidth="2" />
    ),
  },
  {
    id: 'torus',
    name: 'Torus',
    genus: 1,
    description: 'One hole - like a donut',
    svg: (
      <g>
        <circle cx="50" cy="50" r="35" fill="none" stroke="#8B5CF6" strokeWidth="15" />
        <circle cx="50" cy="50" r="20" fill="#FFF" />
      </g>
    ),
  },
  {
    id: 'double-torus',
    name: 'Double Torus',
    genus: 2,
    description: 'Two holes - like a pretzel',
    svg: (
      <g>
        <circle cx="35" cy="50" r="20" fill="none" stroke="#EC4899" strokeWidth="8" />
        <circle cx="65" cy="50" r="20" fill="none" stroke="#EC4899" strokeWidth="8" />
      </g>
    ),
  },
  {
    id: 'cube',
    name: 'Cube',
    genus: 0,
    description: 'No holes - like a sphere!',
    svg: (
      <rect x="15" y="15" width="70" height="70" fill="#34D399" stroke="#047857" strokeWidth="2" />
    ),
  },
];

/**
 * Demo 2: Homeomorphism Tester
 * Test if two shapes are topologically equivalent
 */
export function HomeomorphismDemo() {
  const [shape1, setShape1] = useState<Shape>(SHAPES[0]);
  const [shape2, setShape2] = useState<Shape>(SHAPES[1]);
  const [showResult, setShowResult] = useState(false);

  const areHomeomorphic = shape1.genus === shape2.genus;

  const handleTest = () => {
    setShowResult(true);
  };

  const handleRandomize = () => {
    const random1 = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    let random2 = SHAPES[Math.floor(Math.random() * SHAPES.length)];

    // Ensure they're different shapes
    while (random2.id === random1.id) {
      random2 = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    }

    setShape1(random1);
    setShape2(random2);
    setShowResult(false);
  };

  return (
    <div>
      {/* Shape Selection */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Shape 1 */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Shape 1
          </label>
          <div className="grid grid-cols-2 gap-2">
            {SHAPES.map((shape) => (
              <button
                key={shape.id}
                onClick={() => {
                  setShape1(shape);
                  setShowResult(false);
                }}
                className={`p-3 rounded-lg border-2 transition-all ${
                  shape1.id === shape.id
                    ? 'border-purple-500 bg-primary/10'
                    : 'border-border hover:border-purple-300'
                }`}
              >
                <svg viewBox="0 0 100 100" className="w-full h-20 mb-2">
                  {shape.svg}
                </svg>
                <div className="text-xs font-medium text-foreground">
                  {shape.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  Genus: {shape.genus}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Shape 2 */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Shape 2
          </label>
          <div className="grid grid-cols-2 gap-2">
            {SHAPES.map((shape) => (
              <button
                key={shape.id}
                onClick={() => {
                  setShape2(shape);
                  setShowResult(false);
                }}
                className={`p-3 rounded-lg border-2 transition-all ${
                  shape2.id === shape.id
                    ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/20'
                    : 'border-border hover:border-pink-300'
                }`}
              >
                <svg viewBox="0 0 100 100" className="w-full h-20 mb-2">
                  {shape.svg}
                </svg>
                <div className="text-xs font-medium text-foreground">
                  {shape.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  Genus: {shape.genus}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Comparison Display */}
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-center gap-8">
          {/* Shape 1 */}
          <div className="text-center">
            <svg viewBox="0 0 100 100" className="w-32 h-32 mb-2">
              {shape1.svg}
            </svg>
            <div className="font-semibold text-foreground">{shape1.name}</div>
            <div className="text-sm text-muted-foreground">{shape1.description}</div>
          </div>

          {/* Comparison Symbol */}
          <div className="text-4xl font-bold text-gray-400">≟</div>

          {/* Shape 2 */}
          <div className="text-center">
            <svg viewBox="0 0 100 100" className="w-32 h-32 mb-2">
              {shape2.svg}
            </svg>
            <div className="font-semibold text-foreground">{shape2.name}</div>
            <div className="text-sm text-muted-foreground">{shape2.description}</div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-center gap-4 mb-6">
        <button
          onClick={handleTest}
          className="px-6 py-3 bg-purple-600 hover:bg-primary/90 dark:bg-purple-500 dark:hover:bg-purple-600 text-white font-semibold rounded-lg transition-colors"
        >
          Test Homeomorphism
        </button>

        <button
          onClick={handleRandomize}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-foreground font-semibold rounded-lg transition-colors"
        >
          <Shuffle className="w-5 h-5" />
          Randomize
        </button>
      </div>

      {/* Result */}
      {showResult && (
        <div
          className={`p-6 rounded-lg border-2 ${
            areHomeomorphic
              ? 'bg-green-50 dark:bg-green-900/20 border-green-500'
              : 'bg-red-50 dark:bg-red-900/20 border-red-500'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              {areHomeomorphic ? (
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
                className={`text-xl font-bold mb-2 ${
                  areHomeomorphic
                    ? 'text-green-900 dark:text-green-200'
                    : 'text-red-900 dark:text-red-200'
                }`}
              >
                {areHomeomorphic ? 'YES! Homeomorphic ✓' : 'NO! Not Homeomorphic ✗'}
              </h4>

              <p
                className={`${
                  areHomeomorphic
                    ? 'text-green-800 dark:text-green-300'
                    : 'text-red-800 dark:text-red-300'
                }`}
              >
                {areHomeomorphic ? (
                  <>
                    Both shapes have genus <strong>{shape1.genus}</strong>, so they can be
                    continuously deformed into each other! They&apos;re topologically equivalent.
                  </>
                ) : (
                  <>
                    <strong>{shape1.name}</strong> has genus <strong>{shape1.genus}</strong> while{' '}
                    <strong>{shape2.name}</strong> has genus <strong>{shape2.genus}</strong>. Since
                    the number of holes is different, they cannot be deformed into each other without
                    tearing or gluing.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
