'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BinaryPanel } from './BinaryPanel';
import { HotelShiftPanel } from './HotelShiftPanel';
import { NameablePanel } from './NameablePanel';
import { StretchPanel } from './StretchPanel';

/**
 * Demo 3, "As many points as…": (0, 1) and ℝ, [0, 1) and (0, 1), binary sequences and subsets of ℕ
 * and points of [0, 1], and how few numbers can ever be named. One component per tab.
 */
type Tab = 'line' | 'point' | 'binary' | 'names';

export function AsManyPoints() {
  const [tab, setTab] = useState<Tab>('line');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a comparison"
          options={[
            { value: 'line', label: '(0, 1) and ℝ' },
            { value: 'point', label: '[0, 1) and (0, 1)' },
            { value: 'binary', label: 'Sequences, subsets, points' },
            { value: 'names', label: 'Nameable numbers' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'line' ? <StretchPanel /> : tab === 'point' ? <HotelShiftPanel /> : tab === 'binary' ? <BinaryPanel /> : <NameablePanel />}
    </DemoFrame>
  );
}
