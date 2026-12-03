'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { StarsAndBarsPanel } from './StarsAndBarsPanel';
import { TwoBlocksPanel } from './TwoBlocksPanel';

/** Energy shared between two blocks by hops that favour nothing, and the count that decides where it goes. */

type Panel = 'blocks' | 'stars';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'blocks', label: 'Two blocks' },
  { value: 'stars', label: 'Counting one block' },
];

export function SharingEnergy() {
  const [panel, setPanel] = useState<Panel>('blocks');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Two blocks or one" />
      </div>
      {panel === 'blocks' && <TwoBlocksPanel />}
      {panel === 'stars' && <StarsAndBarsPanel />}
    </DemoFrame>
  );
}
