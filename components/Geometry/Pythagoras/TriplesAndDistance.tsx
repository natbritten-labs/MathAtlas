'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DistancePanel } from './DistancePanel';
import { PlimptonPanel } from './PlimptonPanel';
import { TriplesPanel } from './TriplesPanel';

/**
 * Whole-number right triangles from Euclid's formula, the Babylonian tablet
 * that lists fifteen of them, and the theorem turned into a ruler for the plane.
 */

type Tab = 'triples' | 'plimpton' | 'distance';
const TABS: { value: Tab; label: string }[] = [
  { value: 'triples', label: 'Whole-number triangles' },
  { value: 'plimpton', label: 'Plimpton 322' },
  { value: 'distance', label: 'The distance formula' },
];

export function TriplesAndDistance() {
  const [tab, setTab] = useState<Tab>('triples');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'triples' && <TriplesPanel />}
      {tab === 'plimpton' && <PlimptonPanel />}
      {tab === 'distance' && <DistancePanel />}
    </DemoFrame>
  );
}
