'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FiniteFamilyPanel } from './FiniteFamilyPanel';
import { NaturalsPanel } from './NaturalsPanel';
import { RealsPanel } from './RealsPanel';
import { ShoesSocksPanel } from './ShoesSocksPanel';

/**
 * Demo 1, "Choosing from every set": a finite family (choose by hand), shoes and socks (a rule, or
 * none), sets of naturals (the least-element rule always works) and sets of reals (every simple rule
 * fails somewhere). One component per tab.
 */
type Tab = 'finite' | 'pairs' | 'naturals' | 'reals';

export function ChoosingFromEverySet() {
  const [tab, setTab] = useState<Tab>('finite');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a family of sets"
          options={[
            { value: 'finite', label: 'A finite family' },
            { value: 'pairs', label: 'Shoes and socks' },
            { value: 'naturals', label: 'Sets of naturals' },
            { value: 'reals', label: 'Sets of reals' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'finite' ? <FiniteFamilyPanel /> : tab === 'pairs' ? <ShoesSocksPanel /> : tab === 'naturals' ? <NaturalsPanel /> : <RealsPanel />}
    </DemoFrame>
  );
}
