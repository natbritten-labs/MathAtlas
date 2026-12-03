'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FiniteRelationPanel } from './FiniteRelationPanel';
import { VerticalLinePanel } from './VerticalLinePanel';

/**
 * Demo 3, "When is a relation a function?": two views, one component each (so the canvas of the
 * second view is mounted fresh when its tab opens). Finite sets: a grid with one dot per row.
 * Real numbers: the vertical line test on a circle and its relatives.
 */
export function FunctionOrNot() {
  const [view, setView] = useState<'finite' | 'real'>('finite');
  return (
    <DemoFrame>
      <div className="border-b p-3 md:px-4">
        <OptionGroup
          aria-label="Choose the view"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'finite', label: 'Finite sets: one dot per row' },
            { value: 'real', label: 'Real numbers: the vertical line test' },
          ]}
        />
      </div>
      {view === 'finite' ? <FiniteRelationPanel /> : <VerticalLinePanel />}
    </DemoFrame>
  );
}
