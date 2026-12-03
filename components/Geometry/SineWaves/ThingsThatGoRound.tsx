'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FerrisPanel } from './FerrisPanel';
import { SpringPanel } from './SpringPanel';
import { TidesPanel } from './TidesPanel';

/**
 * Three things whose motion is a sine wave, because each is in some sense
 * something going round: a mass on a spring (the shadow of a point on a
 * circle), the tide (two such waves added), and a seat on a Ferris wheel.
 */

type Tab = 'spring' | 'tides' | 'wheel';
const TABS: { value: Tab; label: string }[] = [
  { value: 'spring', label: 'A mass on a spring' },
  { value: 'tides', label: 'The tides' },
  { value: 'wheel', label: 'A Ferris wheel' },
];

export function ThingsThatGoRound() {
  const [tab, setTab] = useState<Tab>('spring');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'spring' && <SpringPanel />}
      {tab === 'tides' && <TidesPanel />}
      {tab === 'wheel' && <FerrisPanel />}
    </DemoFrame>
  );
}
