'use client';

import React, { useState } from 'react';
import { Search, Check, X } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface ClassificationResult {
  name: string;
  description: string;
  genus: number;
  chi: number;
  examples: string[];
}

/**
 * Demo 4: Surface Classification Theorem
 * Interactive classifier based on topological properties
 */
export function SurfaceClassifier() {
  const [isClosed, setIsClosed] = useState<boolean | null>(null);
  const [isOrientable, setIsOrientable] = useState<boolean | null>(null);
  const [eulerChar, setEulerChar] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);

  const handleReset = () => {
    setIsClosed(null);
    setIsOrientable(null);
    setEulerChar(null);
    setShowResult(false);
  };

  const handleClassify = () => {
    if (isClosed !== null && isOrientable !== null && eulerChar !== null) {
      setShowResult(true);
    }
  };

  const canClassify = isClosed !== null && isOrientable !== null && eulerChar !== null;

  const getClassification = (): ClassificationResult | null => {
    if (!canClassify) return null;

    if (!isClosed) {
      // Surface with boundary
      if (eulerChar === 1) {
        return {
          name: 'Disk',
          description: 'A topological disk with one boundary component.',
          genus: 0,
          chi: 1,
          examples: ['Circle filled in', 'Square', 'Any simply connected region'],
        };
      } else if (eulerChar === 0 && isOrientable) {
        return {
          name: 'Cylinder/Annulus',
          description: 'A surface with two boundary components.',
          genus: 0,
          chi: 0,
          examples: ['Cylinder', 'Ring', 'Paper strip'],
        };
      } else if (eulerChar === 0 && !isOrientable) {
        return {
          name: 'Möbius Strip',
          description: 'A non-orientable surface with one boundary component.',
          genus: 1,
          chi: 0,
          examples: ['Twisted paper strip', 'Möbius band'],
        };
      } else {
        return {
          name: 'Surface with Boundary',
          description: 'A surface with one or more boundary components.',
          genus: Math.floor((2 - eulerChar) / 2),
          chi: eulerChar,
          examples: ['Custom surface'],
        };
      }
    }

    // Closed surfaces
    if (isOrientable) {
      const genus = (2 - eulerChar) / 2;

      if (genus === 0) {
        return {
          name: 'Sphere',
          description: 'The simplest closed surface with no holes.',
          genus: 0,
          chi: 2,
          examples: ['Ball', 'Balloon', 'Earth'],
        };
      } else if (genus === 1) {
        return {
          name: 'Torus',
          description: 'A closed surface with one hole.',
          genus: 1,
          chi: 0,
          examples: ['Donut', 'Coffee cup', 'Inner tube'],
        };
      } else if (genus === 2) {
        return {
          name: 'Double Torus',
          description: 'A closed surface with two holes.',
          genus: 2,
          chi: -2,
          examples: ['Pretzel', 'Figure-8 surface'],
        };
      } else {
        return {
          name: `${genus}-Torus`,
          description: `A closed orientable surface with ${genus} holes.`,
          genus: genus,
          chi: eulerChar,
          examples: [`Surface with ${genus} handles`],
        };
      }
    } else {
      // Non-orientable closed surfaces
      if (eulerChar === 0) {
        return {
          name: 'Klein Bottle',
          description: 'A non-orientable closed surface with no boundary.',
          genus: 2,
          chi: 0,
          examples: ['Klein bottle (4D immersion)', 'Self-intersecting bottle'],
        };
      } else if (eulerChar === 1) {
        return {
          name: 'Projective Plane',
          description: 'The simplest non-orientable closed surface.',
          genus: 1,
          chi: 1,
          examples: ['Real projective plane', 'Cross-cap'],
        };
      } else {
        const genus = 2 - eulerChar;
        return {
          name: `Non-Orientable Surface`,
          description: `A non-orientable closed surface with Euler characteristic ${eulerChar}.`,
          genus: genus,
          chi: eulerChar,
          examples: ['Complex non-orientable surface'],
        };
      }
    }
  };

  const result = showResult ? getClassification() : null;

  return (
    <div>
      {/* Question 1: Closed or Open */}
      <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold flex-shrink-0">
            1
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
              Is the surface closed (no boundary)?
            </h4>
            <p className="text-sm text-blue-800 dark:text-blue-300 mb-3">
              A closed surface has no edges or boundaries, like a sphere or torus. An open surface
              has at least one boundary, like a disk or Möbius strip.
            </p>
            <div className="flex gap-3">
              <ToggleButton
                pressed={isClosed === true}
                onPressedChange={() => {
                  setIsClosed(true);
                  setShowResult(false);
                }}
                tone="emerald"
                size="default"
                className="gap-2 font-semibold"
              >
                <Check className="w-4 h-4" />
                Yes, closed
              </ToggleButton>
              <ToggleButton
                pressed={isClosed === false}
                onPressedChange={() => {
                  setIsClosed(false);
                  setShowResult(false);
                }}
                tone="rose"
                size="default"
                className="gap-2 font-semibold"
              >
                <X className="w-4 h-4" />
                No, has boundary
              </ToggleButton>
            </div>
          </div>
        </div>
      </div>

      {/* Question 2: Orientable */}
      <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 rounded-lg border border-primary/30">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
            2
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
              Is the surface orientable?
            </h4>
            <p className="text-sm text-purple-800 dark:text-purple-300 mb-3">
              An orientable surface has two distinct sides (like a sphere). A non-orientable surface
              only has one side (like a Möbius strip or Klein bottle).
            </p>
            <div className="flex gap-3">
              <ToggleButton
                pressed={isOrientable === true}
                onPressedChange={() => {
                  setIsOrientable(true);
                  setShowResult(false);
                }}
                tone="emerald"
                size="default"
                className="gap-2 font-semibold"
              >
                <Check className="w-4 h-4" />
                Yes, orientable
              </ToggleButton>
              <ToggleButton
                pressed={isOrientable === false}
                onPressedChange={() => {
                  setIsOrientable(false);
                  setShowResult(false);
                }}
                tone="rose"
                size="default"
                className="gap-2 font-semibold"
              >
                <X className="w-4 h-4" />
                No, non-orientable
              </ToggleButton>
            </div>
          </div>
        </div>
      </div>

      {/* Question 3: Euler Characteristic */}
      <div className="mb-6 p-4 bg-gradient-to-r from-pink-50 to-pink-100 dark:from-pink-950 dark:to-pink-900 rounded-lg border border-pink-200 dark:border-pink-800">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold flex-shrink-0">
            3
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-pink-900 dark:text-pink-200 mb-2">
              What is the Euler characteristic (χ)?
            </h4>
            <p className="text-sm text-pink-800 dark:text-pink-300 mb-3">
              The Euler characteristic is calculated as χ = V - E + F (vertices - edges + faces).
              Common values: sphere (2), torus (0), double torus (-2).
            </p>
            <div className="flex items-center gap-3">
              <input
                type="number"
                value={eulerChar === null ? '' : eulerChar}
                onChange={(e) => {
                  const val = e.target.value === '' ? null : parseInt(e.target.value);
                  setEulerChar(val);
                  setShowResult(false);
                }}
                placeholder="Enter χ"
                className="w-32 px-4 py-2 rounded-lg border border-pink-300 dark:border-pink-700 bg-card text-foreground font-mono text-lg"
              />
              <div className="flex gap-2">
                {[2, 1, 0, -1, -2].map((val) => (
                  <ToggleButton
                    pressed={eulerChar === val}
                    onPressedChange={() => {
                      setEulerChar(val);
                      setShowResult(false);
                    }}
                    tone="fuchsia"
                    size="default"
                    key={val}
                    className="font-mono"
                  >
                    {val}
                  </ToggleButton>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Classify Button */}
      <div className="flex justify-center gap-4 mb-6">
        <button
          onClick={handleClassify}
          disabled={!canClassify}
          className={`flex items-center gap-2 px-8 py-3 font-semibold rounded-lg transition-colors ${
            canClassify
              ? 'bg-purple-600 hover:bg-primary/90 text-white'
              : 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-500 cursor-not-allowed'
          }`}
        >
          <Search className="w-5 h-5" />
          Classify Surface
        </button>
        <button
          onClick={handleReset}
          className="px-6 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-foreground font-semibold rounded-lg transition-colors"
        >
          Reset
        </button>
      </div>

      {/* Result Display */}
      {result && (
        <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 rounded-lg border-2 border-green-500">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
              <Check className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h4 className="text-2xl font-bold text-green-900 dark:text-green-200 mb-2">
                {result.name}
              </h4>
              <p className="text-green-800 dark:text-green-300 mb-4">{result.description}</p>
            </div>
          </div>

          {/* Properties */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="p-3 bg-card rounded-lg">
              <div className="text-xs text-muted-foreground mb-1">Genus</div>
              <div className="text-2xl font-bold text-foreground">
                {result.genus}
              </div>
            </div>
            <div className="p-3 bg-card rounded-lg">
              <div className="text-xs text-muted-foreground mb-1">χ</div>
              <div className="text-2xl font-bold text-foreground">{result.chi}</div>
            </div>
            <div className="p-3 bg-card rounded-lg">
              <div className="text-xs text-muted-foreground mb-1">Orientable</div>
              <div className="text-2xl font-bold text-foreground">
                {isOrientable ? '✓' : '✗'}
              </div>
            </div>
          </div>

          {/* Examples */}
          <div>
            <div className="text-sm font-medium text-green-900 dark:text-green-200 mb-2">
              Examples:
            </div>
            <div className="flex flex-wrap gap-2">
              {result.examples.map((example, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-card rounded-full text-sm text-foreground/80 border border-green-300 dark:border-green-700"
                >
                  {example}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
