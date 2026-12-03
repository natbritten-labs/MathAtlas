'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { PrimitivesPanel } from './PrimitivesPanel';
import { GroverPanel } from './GroverPanel';

/**
 * Demo 2: which of today's primitives a large quantum computer breaks (Shor), which it only weakens
 * (Grover), and which it is not known to touch; then Grover's search costed, with the parallelism
 * that makes it so much less frightening than it sounds. One component per tab.
 */

type View = 'primitives' | 'grover';

export function WhatBreaksWhatBends() {
  const [view, setView] = useState<View>('primitives');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'primitives', label: 'Today’s primitives' },
            { value: 'grover', label: 'Grover’s search, costed' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'primitives' ? <PrimitivesPanel /> : <GroverPanel />}
    </DemoFrame>
  );
}
