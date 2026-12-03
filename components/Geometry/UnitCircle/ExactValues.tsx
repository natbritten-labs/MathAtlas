'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CirclePanel } from './CirclePanel';
import { TrianglesPanel } from './TrianglesPanel';

/**
 * The exact values of sine, cosine and tangent at 30°, 45° and 60° come from
 * two triangles: half a square and half an equilateral triangle. Reflecting
 * them round the circle gives every multiple of 30° and 45°.
 */

type Tab = 'triangles' | 'circle';
const TABS: { value: Tab; label: string }[] = [
  { value: 'triangles', label: 'Two special triangles' },
  { value: 'circle', label: 'Round the circle' },
];

export function ExactValues() {
  const [tab, setTab] = useState<Tab>('triangles');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'triangles' && <TrianglesPanel />}
      {tab === 'circle' && <CirclePanel />}
    </DemoFrame>
  );
}
