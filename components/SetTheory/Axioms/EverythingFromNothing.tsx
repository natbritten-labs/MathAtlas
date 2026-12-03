'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { NumbersPanel } from './NumbersPanel';
import { PairsPanel } from './PairsPanel';
import { FunctionPanel } from './FunctionPanel';
import { AckermannPanel } from './AckermannPanel';

/**
 * Demo 3, "Everything from nothing": numbers, ordered pairs and functions built from the empty set
 * alone, and Ackermann's numbering of every hereditarily finite set. Each tab is its own component.
 */
type Tab = 'numbers' | 'pairs' | 'function' | 'ackermann';

export function EverythingFromNothing() {
  const [tab, setTab] = useState<Tab>('numbers');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose what to build"
          options={[
            { value: 'numbers', label: 'Numbers' },
            { value: 'pairs', label: 'Ordered pairs' },
            { value: 'function', label: 'A function' },
            { value: 'ackermann', label: 'Every set a number' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'numbers' ? <NumbersPanel /> : tab === 'pairs' ? <PairsPanel /> : tab === 'function' ? <FunctionPanel /> : <AckermannPanel />}
    </DemoFrame>
  );
}
