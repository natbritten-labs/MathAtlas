'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DirectrixPanel } from './DirectrixPanel';
import { GardenerPanel } from './GardenerPanel';
import { OrbitPanel } from './OrbitPanel';

/** Three ways to draw a conic without a cone: a loop of string, a focus and a line, and an orbit. */

type Tab = 'string' | 'directrix' | 'orbits';
const TABS: { value: Tab; label: string }[] = [
  { value: 'string', label: 'Gardener’s ellipse' },
  { value: 'directrix', label: 'Focus and directrix' },
  { value: 'orbits', label: 'Orbits' },
];

export function StringAndFocus() {
  const [tab, setTab] = useState<Tab>('string');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'string' && <GardenerPanel />}
      {tab === 'directrix' && <DirectrixPanel />}
      {tab === 'orbits' && <OrbitPanel />}
    </DemoFrame>
  );
}
