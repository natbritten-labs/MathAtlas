'use client';

import React, { useState } from 'react';
import { DemoFrame } from '@/components/shared/DemoControls';
import { LandscapePanel } from './LandscapePanel';
import { OpenPanel, SurvivedPanel } from './IdeasPanels';
import { PanelTabs } from './shared';

type Tab = 'map' | 'survived' | 'open';

const TABS: { value: Tab; label: string }[] = [
  { value: 'map', label: 'The map' },
  { value: 'survived', label: 'What survived' },
  { value: 'open', label: 'Still classical, still open' },
];

/** Real systems on a chart of size and speed, the ideas that survived, and the questions still open. */
export function TheMapOfMechanics() {
  const [tab, setTab] = useState<Tab>('map');
  return (
    <DemoFrame>
      <PanelTabs options={TABS} value={tab} onChange={setTab} />
      {tab === 'map' && <LandscapePanel />}
      {tab === 'survived' && <SurvivedPanel />}
      {tab === 'open' && <OpenPanel />}
    </DemoFrame>
  );
}
