'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { PowerPanel } from './PowerPanel';
import { TangentsPanel } from './TangentsPanel';

/** Tangents from a point, and the power of a point along chords, secants and tangents. */

type Tab = 'tangents' | 'power';
const TABS: { value: Tab; label: string }[] = [
  { value: 'tangents', label: 'Tangents' },
  { value: 'power', label: 'Power of a point' },
];

export function TangentsAndChords() {
  const [tab, setTab] = useState<Tab>('tangents');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'tangents' && <TangentsPanel />}
      {tab === 'power' && <PowerPanel />}
    </DemoFrame>
  );
}
