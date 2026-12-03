'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BeatsPanel } from './BeatsPanel';
import { TablePanel } from './TablePanel';

/**
 * Product-to-sum at work: two nearby notes beat because a sum of sines is a
 * product of a sine and a cosine, and before logarithms astronomers multiplied
 * large numbers by adding angles in a cosine table.
 */

type Tab = 'beats' | 'table';
const TABS: { value: Tab; label: string }[] = [
  { value: 'beats', label: 'Beats' },
  { value: 'table', label: 'Multiplying with a cosine table' },
];

export function BeatsAndProducts() {
  const [tab, setTab] = useState<Tab>('beats');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'beats' && <BeatsPanel />}
      {tab === 'table' && <TablePanel />}
    </DemoFrame>
  );
}
