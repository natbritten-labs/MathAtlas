'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ArithmeticPanel } from './ArithmeticPanel';
import { DescentPanel } from './DescentPanel';

/** Demo 2, "Arithmetic that does not commute": sums and products as arrangements, and descending chains. One component per tab. */
type Tab = 'arithmetic' | 'descent';

export function ArithmeticThatDoesNotCommute() {
  const [tab, setTab] = useState<Tab>('arithmetic');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a view"
          options={[
            { value: 'arithmetic', label: 'Sums and products' },
            { value: 'descent', label: 'Always down, never for ever' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'arithmetic' ? <ArithmeticPanel /> : <DescentPanel />}
    </DemoFrame>
  );
}
