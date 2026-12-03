'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { KicksPanel } from './KicksPanel';
import { LawsPanel } from './LawsPanel';
import { OneHitPanel } from './OneHitPanel';

/** Pressure from collisions: measured, turned into the gas laws, and derived one hit at a time. */

type Panel = 'kicks' | 'laws' | 'one';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'kicks', label: 'Kicks on a wall' },
  { value: 'laws', label: 'Three experiments' },
  { value: 'one', label: 'One hit at a time' },
];

export function WhatPushesOnTheWalls() {
  const [panel, setPanel] = useState<Panel>('kicks');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'kicks' && <KicksPanel />}
      {panel === 'laws' && <LawsPanel />}
      {panel === 'one' && <OneHitPanel />}
    </DemoFrame>
  );
}
