'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { HeatingPanel } from './HeatingPanel';
import { MixingPanel } from './MixingPanel';
import { PaddlePanel } from './PaddlePanel';
import { RealCapacitiesPanel } from './RealCapacitiesPanel';
import { SpinningPanel } from './SpinningPanel';
import { WarmingPanel } from './WarmingPanel';

/** Heat capacities: of the simulated gas, of molecules that spin, of real substances, and of water from ice to steam. */

type Tab = 'gas' | 'spin' | 'real' | 'water' | 'mix' | 'paddle';
const TABS: { value: Tab; label: string }[] = [
  { value: 'gas', label: 'Two ways to heat a gas' },
  { value: 'spin', label: 'Molecules that spin' },
  { value: 'real', label: 'Real gases and solids' },
  { value: 'water', label: 'Ice to steam' },
  { value: 'mix', label: 'Mixing cups' },
  { value: 'paddle', label: 'Joule’s paddle wheel' },
];

export function HowMuchHeatItTakes() {
  const [tab, setTab] = useState<Tab>('gas');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Experiment" />
      </DemoControls>
      {tab === 'gas' && <HeatingPanel />}
      {tab === 'spin' && <SpinningPanel />}
      {tab === 'real' && <RealCapacitiesPanel />}
      {tab === 'water' && <WarmingPanel />}
      {tab === 'mix' && <MixingPanel />}
      {tab === 'paddle' && <PaddlePanel />}
    </DemoFrame>
  );
}
