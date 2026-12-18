'use client';

import React from 'react';
import { SortStepper } from '../shared/SortStepper';

/** Merge sort and quicksort stepped side by side with the n log n and n² yardsticks. */
export function MergeQuickStepper() {
  return (
    <SortStepper
      algorithms={['merge', 'quick']}
      initial="merge"
      initialN={20}
      maxN={64}
      quickControls
      summary={(alg, _comparisons, n) =>
        `n log₂ n = ${Math.round(n * Math.log2(n))} and n(n − 1)/2 = ${(n * (n - 1)) / 2}.${alg === 'quick' ? ' Try sorted input with the first-element pivot.' : ''}`
      }
    />
  );
}
