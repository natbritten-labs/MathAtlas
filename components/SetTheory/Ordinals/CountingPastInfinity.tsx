'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { NaturalOrdersPanel } from './NaturalOrdersPanel';
import { RulerPanel } from './RulerPanel';

/** Demo 1, "Counting past infinity": the ordinal ruler, and ℕ rearranged into longer well-orders. One component per tab. */
type Tab = 'ruler' | 'orders';

export function CountingPastInfinity() {
  const [tab, setTab] = useState<Tab>('ruler');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a view"
          options={[
            { value: 'ruler', label: 'The ordinal ruler' },
            { value: 'orders', label: 'ℕ rearranged' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'ruler' ? <RulerPanel /> : <NaturalOrdersPanel />}
    </DemoFrame>
  );
}
