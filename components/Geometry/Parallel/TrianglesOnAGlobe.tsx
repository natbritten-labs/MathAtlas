'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FlightPanel } from './FlightPanel';
import { GlobePanel } from './GlobePanel';

/** Geometry on a sphere: triangles whose angles add to more than 180°, and the shortest routes between cities. */

type Tab = 'triangle' | 'flight';
const TABS: { value: Tab; label: string }[] = [
  { value: 'triangle', label: 'A triangle on the globe' },
  { value: 'flight', label: 'Flying the shortest way' },
];

export function TrianglesOnAGlobe() {
  const [tab, setTab] = useState<Tab>('triangle');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which globe demo" />
      </DemoControls>
      {tab === 'triangle' && <GlobePanel />}
      {tab === 'flight' && <FlightPanel />}
    </DemoFrame>
  );
}
