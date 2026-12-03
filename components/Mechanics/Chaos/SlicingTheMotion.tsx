'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FlipPanel } from './FlipPanel';
import { RotorPanel } from './RotorPanel';
import { SectionPanel } from './SectionPanel';

/** Order and chaos in one picture: the kicked rotor, the double pendulum’s section, and its flip times. */

type Panel = 'rotor' | 'section' | 'flip';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'rotor', label: 'The kicked rotor' },
  { value: 'section', label: 'The double pendulum, sliced' },
  { value: 'flip', label: 'When does it flip?' },
];

export function SlicingTheMotion() {
  const [panel, setPanel] = useState<Panel>('rotor');
  return (
    <DemoFrame>
      <div className="border-b p-4">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="System" />
      </div>
      {panel === 'rotor' && <RotorPanel />}
      {panel === 'section' && <SectionPanel />}
      {panel === 'flip' && <FlipPanel />}
    </DemoFrame>
  );
}
