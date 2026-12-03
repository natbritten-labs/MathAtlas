'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { AddingPanel } from './AddingPanel';
import { AreaPanel } from './AreaPanel';
import { DotPanel } from './DotPanel';

/**
 * Vectors as arrows: adding them head to tail, the dot product that hides
 * the cosine, and the signed area of the parallelogram they span.
 */

type Tab = 'adding' | 'dot' | 'area';
const TABS: { value: Tab; label: string }[] = [
  { value: 'adding', label: 'Adding' },
  { value: 'dot', label: 'Dot product' },
  { value: 'area', label: 'Area' },
];

export function Arrows() {
  const [tab, setTab] = useState<Tab>('adding');
  const [snap, setSnap] = useState(true);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
          <ToggleButton pressed={snap} onPressedChange={setSnap}>
            Snap to whole numbers
          </ToggleButton>
        </div>
      </DemoControls>
      {tab === 'adding' && <AddingPanel snap={snap} />}
      {tab === 'dot' && <DotPanel snap={snap} />}
      {tab === 'area' && <AreaPanel snap={snap} />}
    </DemoFrame>
  );
}
