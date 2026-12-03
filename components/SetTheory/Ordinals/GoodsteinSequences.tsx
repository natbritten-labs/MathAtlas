'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { GoodsteinPanel } from './GoodsteinPanel';
import { HydraPanel } from './HydraPanel';

/** Demo 3, "Goodstein sequences": the sequences themselves, and the Kirby–Paris hydra. One component per tab. */
type Tab = 'goodstein' | 'hydra';

export function GoodsteinSequences() {
  const [tab, setTab] = useState<Tab>('goodstein');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a view"
          options={[
            { value: 'goodstein', label: 'Goodstein sequences' },
            { value: 'hydra', label: 'The hydra' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'goodstein' ? <GoodsteinPanel /> : <HydraPanel />}
    </DemoFrame>
  );
}
