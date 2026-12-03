'use client';

import React, { useState } from 'react';
import { DemoFrame } from '@/components/shared/DemoControls';
import { ClocksPanel } from './ClocksPanel';
import { ErrorPanel } from './ErrorPanel';
import { PerihelionPanel } from './PerihelionPanel';
import { PushPanel } from './PushPanel';
import { SpeedsPanel } from './SpeedsPanel';
import { PanelTabs } from './shared';

type Tab = 'push' | 'error' | 'speeds' | 'clocks' | 'mercury';

const TABS: { value: Tab; label: string }[] = [
  { value: 'push', label: 'A push for ever' },
  { value: 'error', label: 'How wrong is Newton?' },
  { value: 'speeds', label: 'Adding speeds' },
  { value: 'clocks', label: 'The GPS check' },
  { value: 'mercury', label: 'Strong gravity' },
];

/** Newton beside Einstein: pushing, adding speeds, clocks in orbit and the turning ellipse. */
export function TooFast() {
  const [tab, setTab] = useState<Tab>('push');
  return (
    <DemoFrame>
      <PanelTabs options={TABS} value={tab} onChange={setTab} />
      {tab === 'push' && <PushPanel />}
      {tab === 'error' && <ErrorPanel />}
      {tab === 'speeds' && <SpeedsPanel />}
      {tab === 'clocks' && <ClocksPanel />}
      {tab === 'mercury' && <PerihelionPanel />}
    </DemoFrame>
  );
}
