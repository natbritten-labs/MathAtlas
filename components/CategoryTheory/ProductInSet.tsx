'use client';

import React, { useState } from 'react';

/**
 * Demo 2: Product in Set
 * Cartesian product grid, projections highlighted
 */
export function ProductInSet() {
  const [highlightedPair, setHighlightedPair] = useState<[number, number] | null>(null);

  const setA = ['a', 'b', 'c'];
  const setB = ['1', '2'];

  return (
    <>
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-5 mb-4">
        <div className="grid grid-cols-[auto,1fr,auto] gap-6 items-center">
          {/* Set A (column) */}
          <div className="text-center">
            <div className="text-xs font-bold text-module mb-2">A</div>
            {setA.map((a, i) => (
              <div key={a} className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm mb-2 transition-colors ${
                highlightedPair && highlightedPair[0] === i
                  ? 'bg-amber-500 text-white'
                  : 'bg-indigo-200 dark:bg-indigo-800 text-module'
              }`}>
                {a}
              </div>
            ))}
          </div>

          {/* Product grid */}
          <div className="text-center">
            <div className="text-xs font-bold text-violet-700 dark:text-violet-300 mb-2">A × B</div>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${setB.length}, 1fr)` }}>
              {setA.map((a, i) =>
                setB.map((b, j) => (
                  <button
                    key={`${i}-${j}`}
                    onMouseEnter={() => setHighlightedPair([i, j])}
                    onMouseLeave={() => setHighlightedPair(null)}
                    className={`px-3 py-2 rounded-lg text-xs font-mono transition-colors border ${
                      highlightedPair && highlightedPair[0] === i && highlightedPair[1] === j
                        ? 'bg-amber-100 dark:bg-amber-900 border-amber-400 text-amber-800 dark:text-amber-200 scale-110'
                        : 'bg-card border-border text-foreground/80 hover:bg-muted'
                    }`}
                  >
                    ({a},{b})
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Set B (column) */}
          <div className="text-center">
            <div className="text-xs font-bold text-module mb-2">B</div>
            {setB.map((b, j) => (
              <div key={b} className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm mb-2 transition-colors ${
                highlightedPair && highlightedPair[1] === j
                  ? 'bg-amber-500 text-white'
                  : 'bg-indigo-200 dark:bg-indigo-800 text-module'
              }`}>
                {b}
              </div>
            ))}
          </div>
        </div>

        {/* Projection display */}
        {highlightedPair && (
          <div className="mt-4 text-center text-sm">
            <span className="text-amber-600 dark:text-amber-400 font-mono">
              π₁({setA[highlightedPair[0]]}, {setB[highlightedPair[1]]}) = <strong>{setA[highlightedPair[0]]}</strong>
            </span>
            <span className="mx-4 text-gray-400">|</span>
            <span className="text-amber-600 dark:text-amber-400 font-mono">
              π₂({setA[highlightedPair[0]]}, {setB[highlightedPair[1]]}) = <strong>{setB[highlightedPair[1]]}</strong>
            </span>
          </div>
        )}
      </div>

      <div className="text-center text-sm text-muted-foreground mb-4">
        |A| = {setA.length}, |B| = {setB.length}, |A × B| = {setA.length * setB.length}
      </div>

    </>
  );
}
