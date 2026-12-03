'use client';

/**
 * A proof of aperiodicity that fits in one line of arithmetic.
 *
 * Count the distinct blocks of each length that occur in the word. A word with
 * period p can only contain p distinct blocks of any length — after p positions
 * you are seeing the same blocks again. So a word whose count of length-n blocks
 * grows without bound has no period at all, not even eventually.
 *
 * The Fibonacci word has exactly n + 1 blocks of length n. That is unbounded,
 * and it is the smallest possible for a word that is not eventually periodic —
 * words with this complexity are called Sturmian, and they are exactly the
 * one-dimensional quasicrystals.
 */

import React, { useMemo, useState } from 'react';

import {
  PHI,
  cutAndProjectLine,
  factorComplexity,
  smallestPeriod,
} from '@/lib/aperiodic/cutandproject';
import { ToggleButton } from '@/components/shared/DemoControls';

const MAX_LENGTH = 14;
const SAMPLE = 20000;

const SLOPES = [
  { label: '1/φ — irrational', value: 1 / PHI, rational: false },
  { label: '3/5 — rational', value: 0.6, rational: true },
  { label: '1/3 — rational', value: 1 / 3, rational: true },
];

export function ComplexityProof() {
  const [index, setIndex] = useState(0);
  const slope = SLOPES[index];

  const analysis = useMemo(() => {
    const word = cutAndProjectLine(SAMPLE, slope.value, 0.5).word;
    return {
      complexity: factorComplexity(word, MAX_LENGTH),
      period: smallestPeriod(word, 400),
      length: word.length,
    };
  }, [slope.value]);

  const sturmian = analysis.complexity.every((count, i) => count === i + 2);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {SLOPES.map((entry, i) => (
          <ToggleButton pressed={index === i} onPressedChange={() => setIndex(i)} key={entry.label}>
            {entry.label}
          </ToggleButton>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left uppercase tracking-wide text-muted-foreground">
              <th className="py-1 pr-3">block length n</th>
              {analysis.complexity.map((_, i) => (
                <th key={i} className="py-1 pr-2 font-mono">
                  {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono text-foreground">
            <tr className="border-t border-gray-100 dark:border-gray-700">
              <td className="py-1.5 pr-3 font-sans text-muted-foreground">
                distinct blocks
              </td>
              {analysis.complexity.map((count, i) => (
                <td
                  key={i}
                  className={`py-1.5 pr-2 ${
                    count === i + 2
                      ? 'text-lime-600 dark:text-lime-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {count}
                </td>
              ))}
            </tr>
            <tr className="border-t border-gray-100 dark:border-gray-700">
              <td className="py-1.5 pr-3 font-sans text-muted-foreground">n + 1</td>
              {analysis.complexity.map((_, i) => (
                <td key={i} className="py-1.5 pr-2 text-muted-foreground">
                  {i + 2}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat value={analysis.length.toLocaleString()} label="letters examined" />
        <Stat
          value={analysis.period === null ? 'none under 400' : String(analysis.period)}
          label="smallest period found"
        />
        <Stat value={sturmian ? 'yes' : 'no'} label="complexity is exactly n + 1" />
      </div>

      <div
        className={`rounded-lg p-3 text-sm ${
          analysis.period === null
            ? 'bg-lime-50 dark:bg-lime-900/20 text-lime-800 dark:text-lime-200'
            : 'bg-muted/50 text-foreground/80'
        }`}
      >
        {analysis.period === null ? (
          <>
            <strong>No period, and there cannot be one.</strong> The complexity is n + 1, which
            grows without bound — and a word of period p has at most p distinct blocks of every
            length. This is not a search that came up empty; it is a proof.
          </>
        ) : (
          <>
            <strong>Period {analysis.period}.</strong> The complexity stops growing at{' '}
            {Math.max(...analysis.complexity)}, which is what a rational slope produces: the strip
            comes back into step with the lattice and everything after that is a repeat.
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        This is the whole argument for the one-dimensional case, and it is worth sitting with,
        because the hat proof is the same shape: find a structural quantity that a periodic object
        is forced to keep bounded or rational, then show this object does not.
      </p>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
