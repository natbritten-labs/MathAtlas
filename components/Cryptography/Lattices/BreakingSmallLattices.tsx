'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AttackPanel } from './AttackPanel';
import { ScalingPanel } from './ScalingPanel';

/**
 * Demo 3: break undersized LWE with LLL. The first tab runs one attack step by step; the second times
 * the attack across sizes in this browser and puts ML-KEM-512's dimension on the same axis.
 */

type Tab = 'attack' | 'scaling';

export function BreakingSmallLattices() {
  const [tab, setTab] = useState<Tab>('attack');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<Tab>
          aria-label="Step"
          options={[
            { value: 'attack', label: '1. Break one instance' },
            { value: 'scaling', label: '2. How far it goes' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </DemoControls>
      {tab === 'attack' ? <AttackPanel /> : <ScalingPanel />}
    </DemoFrame>
  );
}
