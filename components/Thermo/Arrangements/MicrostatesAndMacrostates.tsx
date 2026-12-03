'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BeyondPanel } from './BeyondPanel';
import { CardsPanel } from './CardsPanel';
import { TilesPanel } from './TilesPanel';

/** Arrangements and what we call them: every one drawn, then far too many to draw, then a hand of cards. */

type Panel = 'tiles' | 'beyond' | 'cards';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'tiles', label: 'Every arrangement' },
  { value: 'beyond', label: 'Beyond drawing' },
  { value: 'cards', label: 'A hand of cards' },
];

export function MicrostatesAndMacrostates() {
  const [panel, setPanel] = useState<Panel>('tiles');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="What to count" />
      </div>
      {panel === 'tiles' && <TilesPanel />}
      {panel === 'beyond' && <BeyondPanel />}
      {panel === 'cards' && <CardsPanel />}
    </DemoFrame>
  );
}
