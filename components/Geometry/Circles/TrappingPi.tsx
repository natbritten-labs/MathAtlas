'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { PolygonsPanel } from './PolygonsPanel';
import { RollPanel } from './RollPanel';

/** π trapped between polygons, Archimedes' way, and laid out by a rolling wheel. */

type Tab = 'polygons' | 'roll';
const TABS: { value: Tab; label: string }[] = [
  { value: 'polygons', label: 'Between two polygons' },
  { value: 'roll', label: 'Roll the circle' },
];

export function TrappingPi() {
  const [tab, setTab] = useState<Tab>('polygons');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'polygons' && <PolygonsPanel />}
      {tab === 'roll' && <RollPanel />}
    </DemoFrame>
  );
}
