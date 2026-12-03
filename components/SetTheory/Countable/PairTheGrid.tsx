'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FractionGridPanel } from './FractionGridPanel';
import { PairingPanel } from './PairingPanel';
import { ZigzagPanel } from './ZigzagPanel';

/**
 * Demo 2, "Pair the grid with a line": ℕ × ℕ by Cantor's diagonal walk, ℤ by the zigzag, and the
 * positive rationals by walking the grid of fractions and skipping repeats. One component per tab.
 */
type Tab = 'pairs' | 'integers' | 'fractions';

export function PairTheGrid() {
  const [tab, setTab] = useState<Tab>('pairs');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose which set to list"
          options={[
            { value: 'pairs', label: 'Pairs ℕ × ℕ' },
            { value: 'integers', label: 'Integers ℤ' },
            { value: 'fractions', label: 'Fractions ℚ⁺' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'pairs' ? <PairingPanel /> : tab === 'integers' ? <ZigzagPanel /> : <FractionGridPanel />}
    </DemoFrame>
  );
}
