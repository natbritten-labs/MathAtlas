'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DoublePanel } from './DoublePanel';
import { RectanglePanel } from './RectanglePanel';
import { RotationPanel } from './RotationPanel';

/**
 * The addition formulas three ways: read off the sides of a rectangle, as two
 * rotations of the unit circle making one, and with β = α as the double-angle
 * formulas on an isosceles triangle.
 */

type Tab = 'rectangle' | 'rotation' | 'double';
const TABS: { value: Tab; label: string }[] = [
  { value: 'rectangle', label: 'The rectangle' },
  { value: 'rotation', label: 'Two rotations' },
  { value: 'double', label: 'Double and half angles' },
];

export function AddingAngles() {
  const [tab, setTab] = useState<Tab>('rectangle');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Panel" />
      </DemoControls>
      {tab === 'rectangle' && <RectanglePanel />}
      {tab === 'rotation' && <RotationPanel />}
      {tab === 'double' && <DoublePanel />}
    </DemoFrame>
  );
}
