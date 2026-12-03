'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FibonacciPanel } from './FibonacciPanel';
import { PowersPanel } from './PowersPanel';

/** Powers made easy: Aᵏ through an eigenbasis, then the Fibonacci numbers. One panel per tab. */
export function PowersMadeEasy() {
  const [tab, setTab] = useState<'powers' | 'fibonacci'>('powers');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a part of the demo"
          options={[
            { value: 'powers', label: 'Powers of a matrix' },
            { value: 'fibonacci', label: 'Fibonacci' },
          ]}
          value={tab}
          onValueChange={(v) => setTab(v)}
        />
      </div>
      {tab === 'powers' ? <PowersPanel /> : <FibonacciPanel />}
    </DemoFrame>
  );
}
