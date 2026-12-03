'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AngleSumPanel } from './AngleSumPanel';
import { EquivalentsPanel } from './EquivalentsPanel';
import { PostulatePanel } from './PostulatePanel';

/** Euclid's fifth postulate: what it says, what it buys (angle sum 180°), and statements equivalent to it. */

type Tab = 'postulate' | 'sum' | 'equivalents';
const TABS: { value: Tab; label: string }[] = [
  { value: 'postulate', label: 'The postulate' },
  { value: 'sum', label: 'What it buys' },
  { value: 'equivalents', label: 'Equivalent statements' },
];

export function WhatTheFifthPostulateSays() {
  const [tab, setTab] = useState<Tab>('postulate');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which part of the fifth postulate" />
      </DemoControls>
      {tab === 'postulate' && <PostulatePanel />}
      {tab === 'sum' && <AngleSumPanel />}
      {tab === 'equivalents' && <EquivalentsPanel />}
    </DemoFrame>
  );
}
