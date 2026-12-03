'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AllFunctionsPanel } from './AllFunctionsPanel';
import { BirthdayPanel } from './BirthdayPanel';

/**
 * Demo 2, "How many are there?": every function between two small sets sorted by type, with the
 * counting formulas, and the birthday problem as the same fraction (injections over all functions).
 * Each view is its own component, so its canvases mount fresh when it is shown.
 */
export function HowManyFunctions() {
  const [view, setView] = useState<'all' | 'birthday'>('all');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the view"
          options={[
            { value: 'all', label: 'Every function from A to B' },
            { value: 'birthday', label: 'The birthday problem' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      {view === 'all' ? <AllFunctionsPanel /> : <BirthdayPanel />}
    </DemoFrame>
  );
}
