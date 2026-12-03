'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { OneAnglePanel } from './OneAnglePanel';
import { TwoAnglePanel } from './TwoAnglePanel';

/**
 * Heights from the ground: one angle and a paced distance give a tower's
 * height; two angles and a baseline give a mountain's, with its foot out of
 * reach. Both show how a small error in reading the angle spreads into the
 * answer, and where to stand to keep it small.
 */

type Tab = 'one' | 'two';
const TABS: { value: Tab; label: string }[] = [
  { value: 'one', label: 'One angle: a tower' },
  { value: 'two', label: 'Two angles: a mountain across a lake' },
];

export function HeightsFromTheGround() {
  const [tab, setTab] = useState<Tab>('one');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which way of measuring a height" />
      </DemoControls>
      {tab === 'one' && <OneAnglePanel />}
      {tab === 'two' && <TwoAnglePanel />}
    </DemoFrame>
  );
}
