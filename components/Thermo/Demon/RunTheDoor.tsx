'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DoorPanel } from './DoorPanel';
import { TrapdoorPanel } from './TrapdoorPanel';

/** A door between two rooms of gas, worked by the reader, by a demon, or by a spring. */

type Panel = 'door' | 'trapdoor';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'door', label: 'At the door' },
  { value: 'trapdoor', label: 'A mechanical demon' },
];

export function RunTheDoor() {
  const [panel, setPanel] = useState<Panel>('door');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Who sorts the gas" />
      </div>
      {panel === 'door' && <DoorPanel />}
      {panel === 'trapdoor' && <TrapdoorPanel />}
    </DemoFrame>
  );
}
