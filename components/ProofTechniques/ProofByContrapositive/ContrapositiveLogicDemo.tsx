'use client';

import React, { useState } from 'react';
import { ArrowLeftRight, RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface StatementExample {
  id: string;
  name: string;
  p: string;
  q: string;
  notP: string;
  notQ: string;
  original: string;
  contrapositive: string;
}

const EXAMPLES: StatementExample[] = [
  {
    id: 'even-square',
    name: 'Even squares',
    p: 'n² is even',
    q: 'n is even',
    notP: 'n² is odd',
    notQ: 'n is odd',
    original: 'If n² is even, then n is even',
    contrapositive: 'If n is odd, then n² is odd',
  },
  {
    id: 'rain',
    name: 'Rain example',
    p: 'It is raining',
    q: 'The ground is wet',
    notP: 'It is not raining',
    notQ: 'The ground is not wet',
    original: 'If it is raining, then the ground is wet',
    contrapositive: 'If the ground is not wet, then it is not raining',
  },
  {
    id: 'divisibility',
    name: 'Divisibility',
    p: 'n is divisible by 6',
    q: 'n is divisible by 3',
    notP: 'n is not divisible by 6',
    notQ: 'n is not divisible by 3',
    original: 'If n is divisible by 6, then n is divisible by 3',
    contrapositive: 'If n is not divisible by 3, then n is not divisible by 6',
  },
  {
    id: 'prime',
    name: 'Prime numbers',
    p: 'n > 2 is prime',
    q: 'n is odd',
    notP: 'n > 2 is not prime',
    notQ: 'n is even',
    original: 'If n > 2 is prime, then n is odd',
    contrapositive: 'If n > 2 is even, then n is not prime',
  },
];

// Truth table rows
const TRUTH_TABLE = [
  { p: true, q: true, pImpliesQ: true, notQ: false, notP: false, notQImpliesNotP: true },
  { p: true, q: false, pImpliesQ: false, notQ: true, notP: false, notQImpliesNotP: false },
  { p: false, q: true, pImpliesQ: true, notQ: false, notP: true, notQImpliesNotP: true },
  { p: false, q: false, pImpliesQ: true, notQ: true, notP: true, notQImpliesNotP: true },
];

export function ContrapositiveLogicDemo() {
  const [selectedExample, setSelectedExample] = useState<StatementExample>(EXAMPLES[0]);
  const [showTransformation, setShowTransformation] = useState(false);
  const [highlightedRow, setHighlightedRow] = useState<number | null>(null);

  const handleReset = () => {
    setShowTransformation(false);
    setHighlightedRow(null);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        The Logic of Contrapositive
      </h3>
      <p className="text-muted-foreground mb-4">
        See why P → Q and ¬Q → ¬P are logically equivalent. They have the same truth values in every
        possible scenario!
      </p>

      {/* Example selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose an example:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {EXAMPLES.map((ex) => (
            <ToggleButton
              pressed={selectedExample.id === ex.id}
              onPressedChange={() => {
                setSelectedExample(ex);
                handleReset();
              }}
              tone="rose"
              size="default"
              key={ex.id}
            >
              {ex.name}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Statement transformation */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg border border-border">
        <div className="text-center space-y-4">
          {/* Original statement */}
          <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg border border-blue-300 dark:border-blue-700">
            <div className="text-xs text-blue-600 dark:text-blue-400 mb-1 font-medium">
              Original: P → Q
            </div>
            <div className="text-lg font-semibold text-blue-800 dark:text-blue-200">
              {selectedExample.original}
            </div>
          </div>

          {/* Transformation button */}
          {!showTransformation ? (
            <ActionButton
              primary
              tone="rose"
              size="default"
              onClick={() => setShowTransformation(true)}
              className="gap-2 mx-auto"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Show Contrapositive</span>
            </ActionButton>
          ) : (
            <>
              {/* Transformation arrow */}
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <div className="h-px w-12 bg-gray-300 dark:bg-gray-600" />
                <span className="text-sm font-medium">≡ (equivalent to)</span>
                <div className="h-px w-12 bg-gray-300 dark:bg-gray-600" />
              </div>

              {/* Contrapositive */}
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg border border-green-300 dark:border-green-700">
                <div className="text-xs text-green-600 dark:text-green-400 mb-1 font-medium">
                  Contrapositive: ¬Q → ¬P
                </div>
                <div className="text-lg font-semibold text-green-800 dark:text-green-200">
                  {selectedExample.contrapositive}
                </div>
              </div>

              {/* Breakdown */}
              <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                <div className="p-2 bg-card rounded border border-border">
                  <div className="text-muted-foreground text-xs mb-1">P:</div>
                  <div className="font-medium text-foreground">
                    {selectedExample.p}
                  </div>
                  <div className="text-muted-foreground text-xs mt-2 mb-1">¬P:</div>
                  <div className="font-medium text-red-600 dark:text-red-400">
                    {selectedExample.notP}
                  </div>
                </div>
                <div className="p-2 bg-card rounded border border-border">
                  <div className="text-muted-foreground text-xs mb-1">Q:</div>
                  <div className="font-medium text-foreground">
                    {selectedExample.q}
                  </div>
                  <div className="text-muted-foreground text-xs mt-2 mb-1">¬Q:</div>
                  <div className="font-medium text-red-600 dark:text-red-400">
                    {selectedExample.notQ}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Truth table */}
      <div className="mb-4">
        <h4 className="font-semibold text-foreground mb-3">
          Truth Table: Why They&apos;re Equivalent
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-border">
                <th className="py-2 px-3 text-left text-foreground/80">P</th>
                <th className="py-2 px-3 text-left text-foreground/80">Q</th>
                <th className="py-2 px-3 text-center text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30">
                  P → Q
                </th>
                <th className="py-2 px-3 text-left text-foreground/80">¬Q</th>
                <th className="py-2 px-3 text-left text-foreground/80">¬P</th>
                <th className="py-2 px-3 text-center text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/30">
                  ¬Q → ¬P
                </th>
                <th className="py-2 px-3 text-center text-foreground/80">Match?</th>
              </tr>
            </thead>
            <tbody>
              {TRUTH_TABLE.map((row, index) => (
                <tr
                  key={index}
                  onMouseEnter={() => setHighlightedRow(index)}
                  onMouseLeave={() => setHighlightedRow(null)}
                  className={`border-b border-border transition-colors ${
                    highlightedRow === index ? 'bg-yellow-50 dark:bg-yellow-900/20' : ''
                  }`}
                >
                  <td className="py-2 px-3 font-mono">
                    <span
                      className={row.p ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
                    >
                      {row.p ? 'T' : 'F'}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono">
                    <span
                      className={row.q ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
                    >
                      {row.q ? 'T' : 'F'}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center font-mono bg-blue-50 dark:bg-blue-900/30">
                    <span
                      className={`font-bold ${
                        row.pImpliesQ
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {row.pImpliesQ ? 'T' : 'F'}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono">
                    <span
                      className={row.notQ ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
                    >
                      {row.notQ ? 'T' : 'F'}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono">
                    <span
                      className={row.notP ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
                    >
                      {row.notP ? 'T' : 'F'}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center font-mono bg-green-50 dark:bg-green-900/30">
                    <span
                      className={`font-bold ${
                        row.notQImpliesNotP
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {row.notQImpliesNotP ? 'T' : 'F'}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center">
                    {row.pImpliesQ === row.notQImpliesNotP ? (
                      <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
                    ) : (
                      <span className="text-red-600 dark:text-red-400 font-bold">✗</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-muted-foreground text-center">
          Notice: P → Q and ¬Q → ¬P have <strong>identical</strong> truth values in every row!
        </p>
      </div>

      {/* Reset button */}
      {showTransformation && (
        <ActionButton onClick={handleReset} size="default" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </ActionButton>
      )}

      {/* Key insight */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">Key Insight</h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          <strong>P → Q ≡ ¬Q → ¬P</strong>. These are not just &quot;related&quot;—they&apos;re the
          <em> exact same statement</em> in different logical clothing. Proving one automatically
          proves the other. This is why contrapositive is so powerful: you&apos;re not taking a
          detour, you&apos;re walking the same path in reverse!
        </p>
      </div>
    </div>
  );
}
