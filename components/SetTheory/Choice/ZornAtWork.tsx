'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ChainPanel } from './ChainPanel';
import { ChainUnionPanel } from './ChainUnionPanel';
import { MatchingPanel } from './MatchingPanel';
import { VectorsPanel } from './VectorsPanel';

/**
 * Demo 2, "Zorn’s lemma at work": extend an independent set of vectors, a matching or a chain one
 * element at a time until nothing more fits, then the infinite statement as a picture. One component
 * per tab.
 */
type Tab = 'vectors' | 'matching' | 'chain' | 'infinite';

export function ZornAtWork() {
  const [tab, setTab] = useState<Tab>('vectors');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a structure"
          options={[
            { value: 'vectors', label: 'Vectors: a basis' },
            { value: 'matching', label: 'Graph: a matching' },
            { value: 'chain', label: 'Poset: a chain' },
            { value: 'infinite', label: 'The infinite case' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'vectors' ? <VectorsPanel /> : tab === 'matching' ? <MatchingPanel /> : tab === 'chain' ? <ChainPanel /> : <ChainUnionPanel />}
    </DemoFrame>
  );
}
