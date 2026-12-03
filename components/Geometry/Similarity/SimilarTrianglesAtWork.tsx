'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { InterceptPanel } from './InterceptPanel';
import { PinholePanel } from './PinholePanel';
import { ThalesPanel } from './ThalesPanel';

/** Similar triangles used to measure: a pyramid’s height from its shadow, the intercept theorem, a pinhole camera. */

type Tab = 'thales' | 'intercept' | 'pinhole';
const TABS: { value: Tab; label: string }[] = [
  { value: 'thales', label: 'Thales’ shadow' },
  { value: 'intercept', label: 'The intercept theorem' },
  { value: 'pinhole', label: 'A pinhole camera' },
];

export function SimilarTrianglesAtWork() {
  const [tab, setTab] = useState<Tab>('thales');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which use of similar triangles" />
      </DemoControls>
      {tab === 'thales' && <ThalesPanel />}
      {tab === 'intercept' && <InterceptPanel />}
      {tab === 'pinhole' && <PinholePanel />}
    </DemoFrame>
  );
}
