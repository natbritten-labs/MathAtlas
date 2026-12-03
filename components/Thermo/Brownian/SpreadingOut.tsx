'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ChannelsPanel } from './ChannelsPanel';
import { HomePanel } from './HomePanel';
import { HowLongPanel } from './HowLongPanel';
import { SedimentPanel } from './SedimentPanel';
import { SpreadPanel } from './SpreadPanel';

/** Diffusion: many random walks, and what they add up to. */

type Panel = 'spread' | 'time' | 'membrane' | 'home' | 'fall';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'spread', label: 'Paint and watch' },
  { value: 'time', label: 'How long?' },
  { value: 'membrane', label: 'Through a membrane' },
  { value: 'home', label: 'Finding the way back' },
  { value: 'fall', label: 'Falling and wandering' },
];

export function SpreadingOut() {
  const [panel, setPanel] = useState<Panel>('spread');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'spread' && <SpreadPanel />}
      {panel === 'time' && <HowLongPanel />}
      {panel === 'membrane' && <ChannelsPanel />}
      {panel === 'home' && <HomePanel />}
      {panel === 'fall' && <SedimentPanel />}
    </DemoFrame>
  );
}
