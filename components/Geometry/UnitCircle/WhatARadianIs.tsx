'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { SmallAnglePanel } from './SmallAnglePanel';
import { WrapPanel } from './WrapPanel';

/**
 * A radian is the angle whose arc is as long as the radius: wrap the radius
 * round the circle and count. Then see why radians are the natural unit: for
 * small angles, sin θ ≈ θ, but only when θ is in radians.
 */

type Tab = 'wrap' | 'small';
const TABS: { value: Tab; label: string }[] = [
  { value: 'wrap', label: 'Wrap the radius' },
  { value: 'small', label: 'Small angles' },
];

export function WhatARadianIs() {
  const [tab, setTab] = useState<Tab>('wrap');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'wrap' && <WrapPanel />}
      {tab === 'small' && <SmallAnglePanel />}
    </DemoFrame>
  );
}
