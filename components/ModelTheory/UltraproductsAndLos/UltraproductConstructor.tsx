'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const FACTORS = [
  { label: 'Z/2Z', size: 2 },
  { label: 'Z/3Z', size: 3 },
  { label: 'Z/5Z', size: 5 },
  { label: 'Z/7Z', size: 7 },
  { label: 'Z/11Z', size: 11 },
];

const SEQUENCES = [
  { entries: ['0', '0', '0', '0', '0'], label: 'zero' },
  { entries: ['1', '1', '1', '1', '1'], label: 'ones' },
  { entries: ['1', '2', '4', '6', '10'], label: 'p-1' },
  { entries: ['0', '1', '0', '1', '0'], label: 'alternating' },
  { entries: ['1', '0', '1', '0', '1'], label: 'comp. alt.' },
];

export function UltraproductConstructor() {
  // On a finite index set every ultrafilter is principal, so a principal
  // index is the only choice here
  const [principalIndex, setPrincipalIndex] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [showClasses, setShowClasses] = useState(false);

  const handleReset = () => {
    setPrincipalIndex(0);
    setAnimating(false);
    setShowClasses(false);
  };

  const handleBuild = () => {
    setAnimating(true);
    setShowClasses(false);
    setTimeout(() => {
      setShowClasses(true);
      setAnimating(false);
    }, 800);
  };

  // Compute equivalence classes: two sequences are equivalent if they agree
  // on a set in the ultrafilter
  const getEquivalenceClasses = (): number[][] => {
    const n = SEQUENCES.length;
    const parent = Array.from({ length: n }, (_, i) => i);

    function find(x: number): number {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    }

    function union(a: number, b: number) {
      parent[find(a)] = find(b);
    }

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const agreeSet = SEQUENCES[i].entries
          .map((e, k) => (e === SEQUENCES[j].entries[k] ? k : -1))
          .filter((k) => k >= 0);

        const inUltrafilter = agreeSet.includes(principalIndex);

        if (inUltrafilter) {
          union(i, j);
        }
      }
    }

    const classMap = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const root = find(i);
      if (!classMap.has(root)) classMap.set(root, []);
      classMap.get(root)!.push(i);
    }
    return Array.from(classMap.values());
  };

  const classes = showClasses ? getEquivalenceClasses() : [];

  const COLORS = [
    'bg-primary/10 border-primary/30',
    'bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700',
    'bg-purple-100 dark:bg-purple-900/30 border-purple-300 dark:border-purple-700',
    'bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700',
    'bg-pink-100 dark:bg-pink-900/30 border-pink-300 dark:border-pink-700',
  ];

  // Map sequence index to class color
  const seqColorMap = new Map<number, string>();
  if (showClasses) {
    classes.forEach((cls, ci) => {
      cls.forEach((si) => seqColorMap.set(si, COLORS[ci % COLORS.length]));
    });
  }

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Ultraproduct Constructor
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Factor structures: M&#x2081; = Z/2Z, M&#x2082; = Z/3Z, M&#x2083; = Z/5Z,
        M&#x2084; = Z/7Z, M&#x2085; = Z/11Z. Choose an ultrafilter and build the
        ultraproduct.
      </p>

      {/* Factor diagrams */}
      <div className="flex flex-wrap gap-2 mb-4">
        {FACTORS.map((f, i) => (
          <div
            key={i}
            className={`px-3 py-2 rounded-lg border text-center text-sm ${
              principalIndex === i
                ? 'border-emerald-500 bg-primary/10'
                : 'border-border bg-gray-50 dark:bg-gray-700/50'
            }`}
          >
            <div className="font-mono text-xs text-foreground/80">{f.label}</div>
            <div className="text-xs text-muted-foreground">|M| = {f.size}</div>
          </div>
        ))}
      </div>

      {/* Ultrafilter choice */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-2">Ultrafilter</label>
        <div className="flex flex-wrap gap-2">
          {FACTORS.map((_, i) => {
            const active = principalIndex === i;
            return (
              <ToggleButton
                pressed={active}
                onPressedChange={() => { setPrincipalIndex(i); setShowClasses(false); }}
                key={i}
              >
                Principal at {i + 1}
              </ToggleButton>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          With finitely many factors, every ultrafilter is principal. A genuinely new
          ultraproduct needs infinitely many factors and a non-principal ultrafilter.
        </p>
      </div>

      {/* Sequences table */}
      <div className="overflow-x-auto mb-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th className="text-left py-1 pr-2">Sequence</th>
              {FACTORS.map((f, i) => (
                <th key={i} className="text-center py-1 px-2">
                  {f.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SEQUENCES.map((seq, si) => (
              <tr
                key={si}
                className={`border-t border-gray-100 dark:border-gray-700 ${
                  showClasses ? seqColorMap.get(si) || '' : ''
                } ${animating ? 'transition-all duration-500' : ''}`}
              >
                <td className="py-1.5 pr-2 text-xs text-muted-foreground">
                  {seq.label}
                </td>
                {seq.entries.map((e, i) => (
                  <td
                    key={i}
                    className="text-center py-1.5 px-2 font-mono text-foreground/80"
                  >
                    {e}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Build button */}
      <div className="flex justify-center mb-4">
        <ActionButton primary size="default" onClick={handleBuild} disabled={animating}>
          {animating ? 'Building...' : 'Build Ultraproduct'}
        </ActionButton>
      </div>

      {/* Equivalence classes */}
      {showClasses && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
          <div className="text-xs font-medium text-muted-foreground mb-2">
            Equivalence Classes in the Ultraproduct
          </div>
          <div className="space-y-2">
            {classes.map((cls, ci) => (
              <div
                key={ci}
                className={`px-3 py-2 rounded-lg border ${COLORS[ci % COLORS.length]}`}
              >
                <span className="text-sm font-semibold text-foreground">
                  [{SEQUENCES[cls[0]].label}]
                </span>
                <span className="text-xs text-muted-foreground ml-2">
                  = {'{'}{cls.map((i) => SEQUENCES[i].label).join(', ')}{'}'}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {`With a principal ultrafilter at index ${principalIndex + 1}, the ultraproduct is isomorphic to ${FACTORS[principalIndex].label}. Two sequences are equivalent iff they agree at position ${principalIndex + 1}.`}
          </p>
        </div>
      )}
    </div>
  );
}
