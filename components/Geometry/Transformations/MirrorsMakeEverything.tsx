'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { MirrorPanel } from './MirrorPanel';
import { MotionPanel } from './MotionPanel';

/**
 * Every rigid motion of the plane is made of at most three reflections: drag
 * mirrors and see what they add up to, or pick a motion and see its mirrors.
 */

type Tab = 'mirrors' | 'motion';
const TABS: { value: Tab; label: string }[] = [
  { value: 'mirrors', label: 'Drag the mirrors' },
  { value: 'motion', label: 'Build a motion' },
];

export function MirrorsMakeEverything() {
  const [tab, setTab] = useState<Tab>('mirrors');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Mode" />
      </DemoControls>
      {tab === 'mirrors' && <MirrorPanel />}
      {tab === 'motion' && <MotionPanel />}
    </DemoFrame>
  );
}
