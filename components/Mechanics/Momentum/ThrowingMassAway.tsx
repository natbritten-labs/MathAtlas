'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BallsPanel } from './BallsPanel';
import { RatioPanel } from './RatioPanel';
import { RocketPanel } from './RocketPanel';

/**
 * Moving with nothing to push against: balls thrown from a cart, a rocket
 * burn stepped in time, and the rocket equation as a curve.
 */

type Panel = 'balls' | 'rocket' | 'ratio';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'balls', label: 'Throw balls' },
  { value: 'rocket', label: 'Fly a rocket' },
  { value: 'ratio', label: 'The cost of speed' },
];

export function ThrowingMassAway() {
  const [panel, setPanel] = useState<Panel>('balls');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which way to throw mass away" />
      </div>
      {panel === 'balls' && <BallsPanel />}
      {panel === 'rocket' && <RocketPanel />}
      {panel === 'ratio' && <RatioPanel />}
    </DemoFrame>
  );
}
