'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CentrePanel } from './CentrePanel';
import { EnlargePanel } from './EnlargePanel';
import { SpiralPanel } from './SpiralPanel';

/**
 * Enlargements from a point: lengths times |k| and areas times k²; a turn and
 * a scaling repeated make a spiral; and the lines through matching corners of
 * two similar figures meet at the centre.
 */

type Tab = 'enlarge' | 'spiral' | 'centre';
const TABS: { value: Tab; label: string }[] = [
  { value: 'enlarge', label: 'Enlarge' },
  { value: 'spiral', label: 'Spiral similarity' },
  { value: 'centre', label: 'Find the centre' },
];

export function EnlargeFromAPoint() {
  const [tab, setTab] = useState<Tab>('enlarge');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="What to show" />
      </DemoControls>
      {tab === 'enlarge' && <EnlargePanel />}
      {tab === 'spiral' && <SpiralPanel />}
      {tab === 'centre' && <CentrePanel />}
    </DemoFrame>
  );
}
