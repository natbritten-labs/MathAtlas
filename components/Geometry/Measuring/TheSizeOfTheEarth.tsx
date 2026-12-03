'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FlatEarthPanel } from './FlatEarthPanel';
import { RoundEarthPanel } from './RoundEarthPanel';

/**
 * Eratosthenes measures the Earth: on a round Earth with a distant Sun, the
 * shadow angle at Alexandria is the angle at the centre between the two
 * cities. Then the same shadows explained by a flat Earth and a nearby Sun,
 * to show the assumption the measurement rests on.
 */

type Tab = 'round' | 'flat';
const TABS: { value: Tab; label: string }[] = [
  { value: 'round', label: 'Round Earth, distant Sun' },
  { value: 'flat', label: 'Flat Earth, nearby Sun' },
];

export function TheSizeOfTheEarth() {
  const [tab, setTab] = useState<Tab>('round');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which picture of the Earth and the Sun" />
      </DemoControls>
      {tab === 'round' && <RoundEarthPanel />}
      {tab === 'flat' && <FlatEarthPanel />}
    </DemoFrame>
  );
}
