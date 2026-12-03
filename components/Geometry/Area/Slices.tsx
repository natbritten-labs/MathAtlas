'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CavalieriPanel } from './CavalieriPanel';
import { WedgesPanel } from './WedgesPanel';

/**
 * Area by slicing: Cavalieri's stacks of thin slices, and a circle cut into
 * wedges and laid out as a near-rectangle.
 */

type Tab = 'cavalieri' | 'wedges';
const TABS: { value: Tab; label: string }[] = [
  { value: 'cavalieri', label: 'Cavalieri’s slices' },
  { value: 'wedges', label: 'The circle in wedges' },
];

export function Slices() {
  const [tab, setTab] = useState<Tab>('cavalieri');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'cavalieri' ? <CavalieriPanel /> : <WedgesPanel />}
    </DemoFrame>
  );
}
