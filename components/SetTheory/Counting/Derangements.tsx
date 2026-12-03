'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { HatsPanel } from './HatsPanel';
import { InclusionExclusionPanel } from './InclusionExclusionPanel';

/**
 * Demo 3, "Count the mistakes, then correct": the hat-check problem simulated, then counted exactly by
 * inclusion–exclusion. The number of people is shared by the two views.
 */
export function Derangements() {
  const [view, setView] = useState<'hats' | 'sum'>('hats');
  const [n, setN] = useState(5);
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the view"
          options={[
            { value: 'hats', label: 'Hand back the hats' },
            { value: 'sum', label: 'Inclusion–exclusion' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      {view === 'hats' ? <HatsPanel n={n} setN={setN} /> : <InclusionExclusionPanel n={n} setN={setN} />}
    </DemoFrame>
  );
}
