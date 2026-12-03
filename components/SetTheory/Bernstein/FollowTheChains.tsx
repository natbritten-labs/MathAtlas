'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FiniteChainsPanel } from './FiniteChainsPanel';
import { InfiniteChainsPanel } from './InfiniteChainsPanel';

/** Demo 1, "Follow the chains": the finite version the reader draws, and infinite sets with preset injections. */
type Tab = 'infinite' | 'finite';

export function FollowTheChains() {
  const [tab, setTab] = useState<Tab>('infinite');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose finite or infinite sets"
          options={[
            { value: 'infinite', label: 'Infinite sets' },
            { value: 'finite', label: 'Draw your own (finite)' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'infinite' ? <InfiniteChainsPanel /> : <FiniteChainsPanel />}
    </DemoFrame>
  );
}
