'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BallPanel } from './BallPanel';
import { BrakePanel } from './BrakePanel';
import { CollisionPanel } from './CollisionPanel';

/**
 * Galilean relativity: the same event from several frames in steady motion,
 * where all the laws hold, and then from a frame that is slowing down, where
 * they need a force that nothing exerts.
 */

type Panel = 'ball' | 'carts' | 'brake';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'ball', label: 'Throw a ball' },
  { value: 'carts', label: 'Collide two carts' },
  { value: 'brake', label: 'Brake the train' },
];

export function TheSameLawsOnATrain() {
  const [panel, setPanel] = useState<Panel>('ball');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="What happens on the train" />
      </div>
      {panel === 'ball' && <BallPanel />}
      {panel === 'carts' && <CollisionPanel />}
      {panel === 'brake' && <BrakePanel />}
    </DemoFrame>
  );
}
