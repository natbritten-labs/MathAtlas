'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CrowdPanel } from './CrowdPanel';
import { MessPanel } from './MessPanel';
import { PeakPanel } from './PeakPanel';
import { ShufflePanel } from './ShufflePanel';
import { StirlingPanel } from './StirlingPanel';

/** Why large numbers turn odds into laws, and why "disorder" is not quite what is being counted. */

type Panel = 'peak' | 'shuffle' | 'stirling' | 'mess' | 'crowd';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'peak', label: 'The shrinking peak' },
  { value: 'shuffle', label: 'Shuffling' },
  { value: 'mess', label: 'Two messes' },
  { value: 'crowd', label: 'Order from counting' },
  { value: 'stirling', label: 'Counting by logarithm' },
];

export function TheLikelyBecomesTheCertain() {
  const [panel, setPanel] = useState<Panel>('peak');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which picture to look at" />
      </div>
      {panel === 'peak' && <PeakPanel />}
      {panel === 'shuffle' && <ShufflePanel />}
      {panel === 'mess' && <MessPanel />}
      {panel === 'crowd' && <CrowdPanel />}
      {panel === 'stirling' && <StirlingPanel />}
    </DemoFrame>
  );
}
