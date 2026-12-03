'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DayLengthPanel } from './DayLengthPanel';
import { ParametersPanel } from './ParametersPanel';

/**
 * The four numbers in y = A sin(B(x − C)) + D, each with its own effect on
 * the curve; then a real curve of that shape, the length of the day through
 * the year, and how close a fitted sine comes to it.
 */

type Tab = 'parameters' | 'day';
const TABS: { value: Tab; label: string }[] = [
  { value: 'parameters', label: 'The four numbers' },
  { value: 'day', label: 'The length of the day' },
];

export function StretchAndShift() {
  const [tab, setTab] = useState<Tab>('parameters');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'parameters' && <ParametersPanel />}
      {tab === 'day' && <DayLengthPanel />}
    </DemoFrame>
  );
}
