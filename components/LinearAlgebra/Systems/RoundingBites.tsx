'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { HilbertPanel } from './HilbertPanel';
import { PivotingPanel } from './PivotingPanel';

/**
 * Demo 3, "When rounding bites". Part A: a tiny pivot wrecks elimination without row swaps, and
 * partial pivoting fixes it. Part B: the Hilbert matrix, where no algorithm can help because the
 * problem itself is badly conditioned. One component per part.
 */
export function RoundingBites() {
  const [part, setPart] = useState<'pivot' | 'hilbert'>('pivot');
  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <OptionGroup<'pivot' | 'hilbert'>
          aria-label="Which part"
          value={part}
          onValueChange={setPart}
          options={[
            { value: 'pivot', label: 'A: a tiny pivot' },
            { value: 'hilbert', label: 'B: the Hilbert matrix' },
          ]}
        />
      </div>
      {part === 'pivot' ? <PivotingPanel /> : <HilbertPanel />}
    </DemoFrame>
  );
}
