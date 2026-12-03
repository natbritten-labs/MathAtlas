'use client';

import React, { useState } from 'react';
import { DemoFrame } from '@/components/shared/DemoControls';
import { BlurPanel } from './BlurPanel';
import { LadderPanel } from './LadderPanel';
import { PacketPanel } from './PacketPanel';
import { SlitsPanel } from './SlitsPanel';
import { PanelTabs } from './shared';

type Tab = 'slits' | 'steps' | 'blur' | 'back';

const TABS: { value: Tab; label: string }[] = [
  { value: 'slits', label: 'Two slits' },
  { value: 'steps', label: 'Energy comes in steps' },
  { value: 'blur', label: 'The blur' },
  { value: 'back', label: 'The classical world returns' },
];

/** Matter waves, energy levels, uncertainty, and how Newton comes back when the wavelength is negligible. */
export function TooSmall() {
  const [tab, setTab] = useState<Tab>('slits');
  return (
    <DemoFrame>
      <PanelTabs options={TABS} value={tab} onChange={setTab} />
      {tab === 'slits' && <SlitsPanel />}
      {tab === 'steps' && <LadderPanel />}
      {tab === 'blur' && <BlurPanel />}
      {tab === 'back' && <PacketPanel />}
    </DemoFrame>
  );
}
