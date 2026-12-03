'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CyclesPanel } from './CyclesPanel';
import { ComposePanel } from './ComposePanel';

/** Demo 3, "Permutations": cycles and the order of one permutation, and composing two. */
export function Permutations() {
  const [tab, setTab] = useState<'cycles' | 'compose'>('cycles');
  return (
    <DemoFrame>
      <div className="border-b p-3 md:px-4">
        <OptionGroup
          aria-label="Choose a view"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'cycles', label: 'Cycles and order' },
            { value: 'compose', label: 'Compose two' },
          ]}
        />
      </div>
      <div className="p-3 md:p-4">{tab === 'cycles' ? <CyclesPanel /> : <ComposePanel />}</div>
      <DemoControls>
        <DemoNote>
          Press an element on a circle, then the element its arrow should point to: whatever pointed there before takes the old target, so the arrows always pair the
          set with itself. Each cycle has its own colour; fixed points (elements that go to themselves) are grey.
          {tab === 'cycles' ? ' The tokens show where each element has been carried after the steps so far.' : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
