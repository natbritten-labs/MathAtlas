'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { GridPointsPanel } from './GridPointsPanel';
import { PerpendicularPanel } from './PerpendicularPanel';
import { TwoLinesPanel } from './TwoLinesPanel';

/**
 * Descartes' idea: name points by two numbers and lines by equations, then
 * read distance, midpoint, slope, perpendiculars and intersections off the
 * numbers instead of the drawing.
 */

type Tab = 'points' | 'perpendicular' | 'lines';
const TABS: { value: Tab; label: string }[] = [
  { value: 'points', label: 'Two points, one line' },
  { value: 'perpendicular', label: 'A perpendicular' },
  { value: 'lines', label: 'Where two lines meet' },
];

export function PutAGridUnderIt() {
  const [tab, setTab] = useState<Tab>('points');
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
      {tab === 'points' && <GridPointsPanel snap={snap} />}
      {tab === 'perpendicular' && <PerpendicularPanel snap={snap} />}
      {tab === 'lines' && <TwoLinesPanel snap={snap} />}
    </DemoFrame>
  );
}
