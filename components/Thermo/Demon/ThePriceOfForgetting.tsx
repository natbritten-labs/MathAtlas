'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AccountPanel } from './AccountPanel';
import { GatesPanel } from './GatesPanel';
import { HandErasePanel } from './HandErasePanel';
import { RealBitsPanel } from './RealBitsPanel';
import { TimedErasePanel } from './TimedErasePanel';

/** Erasing a bit, by hand and to a timetable; which operations erase; and the demon's whole account. */

type Panel = 'hand' | 'timed' | 'gates' | 'account' | 'real';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'hand', label: 'By hand' },
  { value: 'timed', label: 'Against the clock' },
  { value: 'gates', label: 'Logic gates' },
  { value: 'account', label: 'The whole account' },
  { value: 'real', label: 'Real machines' },
];

export function ThePriceOfForgetting() {
  const [panel, setPanel] = useState<Panel>('hand');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="What to look at" />
      </div>
      {panel === 'hand' && <HandErasePanel />}
      {panel === 'timed' && <TimedErasePanel />}
      {panel === 'gates' && <GatesPanel />}
      {panel === 'account' && <AccountPanel />}
      {panel === 'real' && <RealBitsPanel />}
    </DemoFrame>
  );
}
