'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CollapsingStar } from './CollapsingStar';
import { PuckOnAString } from './PuckOnAString';
import { SkaterPanel } from './SkaterPanel';
import { WheelFlip } from './WheelFlip';

/**
 * Angular momentum, the conserved quantity of turning: a skater pulling in
 * weights, a puck on a string, a spinning wheel turned over (conservation of
 * the direction as well as the amount) and a collapsing star.
 */

type Panel = 'skater' | 'puck' | 'wheel' | 'star';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'skater', label: 'Skater' },
  { value: 'puck', label: 'Puck on a string' },
  { value: 'wheel', label: 'Flip the wheel' },
  { value: 'star', label: 'Collapsing star' },
];

export function PullInYourArms() {
  const [panel, setPanel] = useState<Panel>('skater');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which angular-momentum experiment to run" />
      </div>
      {panel === 'skater' && <SkaterPanel />}
      {panel === 'puck' && <PuckOnAString />}
      {panel === 'wheel' && <WheelFlip />}
      {panel === 'star' && <CollapsingStar />}
    </DemoFrame>
  );
}
