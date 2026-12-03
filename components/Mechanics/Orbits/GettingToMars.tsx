'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AssistPanel } from './AssistPanel';
import { TransferPanel } from './TransferPanel';

/** Orbits as engineering: a Hohmann transfer from the Earth's orbit, and a gravity assist. */

type Panel = 'transfer' | 'assist';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'transfer', label: 'The transfer orbit' },
  { value: 'assist', label: 'Gravity assist' },
];

export function GettingToMars() {
  const [panel, setPanel] = useState<Panel>('transfer');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which manoeuvre to fly" />
      </div>
      {panel === 'transfer' && <TransferPanel />}
      {panel === 'assist' && <AssistPanel />}
    </DemoFrame>
  );
}
