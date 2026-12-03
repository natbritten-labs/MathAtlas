'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FlatPanel } from './FlatPanel';
import { SolidPanel } from './SolidPanel';
import { SquareCubePanel } from './SquareCubePanel';

/**
 * Enlarge a figure by a factor k: lengths grow by k, areas by k², volumes by
 * k³ — and an animal enlarged too far breaks its own legs.
 */

type Tab = 'flat' | 'solid' | 'animal';
const TABS: { value: Tab; label: string }[] = [
  { value: 'flat', label: 'Flat figures' },
  { value: 'solid', label: 'Solids' },
  { value: 'animal', label: 'The square–cube law' },
];

export function ScaleIt() {
  const [tab, setTab] = useState<Tab>('flat');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="What to enlarge" />
      </DemoControls>
      {tab === 'flat' && <FlatPanel />}
      {tab === 'solid' && <SolidPanel />}
      {tab === 'animal' && <SquareCubePanel />}
    </DemoFrame>
  );
}
