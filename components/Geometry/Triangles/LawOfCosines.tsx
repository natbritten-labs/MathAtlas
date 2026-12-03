'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CosineAnglePanel } from './CosineAnglePanel';
import { CosineSquaresPanel } from './CosineSquaresPanel';

/**
 * The law of cosines as Pythagoras corrected: open the angle C and watch the
 * two rectangles of area ab cos C that c² loses (or, past 90°, gains); then
 * run it backwards to find an angle from three sides.
 */

type Tab = 'squares' | 'angle';
const TABS: { value: Tab; label: string }[] = [
  { value: 'squares', label: 'Open the angle' },
  { value: 'angle', label: 'Find an angle from three sides' },
];

export function LawOfCosines() {
  const [tab, setTab] = useState<Tab>('squares');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which view of the law of cosines" />
      </DemoControls>
      {tab === 'squares' && <CosineSquaresPanel />}
      {tab === 'angle' && <CosineAnglePanel />}
    </DemoFrame>
  );
}
