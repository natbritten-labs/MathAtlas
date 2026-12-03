'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { RelaxPanel } from './RelaxPanel';
import { TailPanel } from './TailPanel';

/** Maxwell's distribution: made by collisions, and at work in real gases. */

type Panel = 'relax' | 'tail';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'relax', label: 'Let them collide' },
  { value: 'tail', label: 'The fast ones in a real gas' },
];

export function ABellCurveFromCollisions() {
  const [panel, setPanel] = useState<Panel>('relax');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'relax' && <RelaxPanel />}
      {panel === 'tail' && <TailPanel />}
    </DemoFrame>
  );
}
