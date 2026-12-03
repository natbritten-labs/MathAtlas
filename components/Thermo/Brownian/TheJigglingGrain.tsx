'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AvogadroPanel } from './AvogadroPanel';
import { GrainPanel } from './GrainPanel';
import { ZigzagPanel } from './ZigzagPanel';

/** A grain among molecules, the shape of its path, and the number of atoms it gives away. */

type Panel = 'grain' | 'zigzag' | 'count';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'grain', label: 'A grain among atoms' },
  { value: 'zigzag', label: 'Under the microscope' },
  { value: 'count', label: 'Count the atoms' },
];

export function TheJigglingGrain() {
  const [panel, setPanel] = useState<Panel>('grain');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'grain' && <GrainPanel />}
      {panel === 'zigzag' && <ZigzagPanel />}
      {panel === 'count' && <AvogadroPanel />}
    </DemoFrame>
  );
}
