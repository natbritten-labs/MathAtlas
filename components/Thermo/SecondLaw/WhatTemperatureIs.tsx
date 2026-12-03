'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ColdEndPanel } from './ColdEndPanel';
import { NegativePanel } from './NegativePanel';
import { SlopesPanel } from './SlopesPanel';

/** Temperature as the slope of entropy: where it agrees, where it goes negative, and what happens near zero. */

type Panel = 'slopes' | 'negative' | 'cold';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'slopes', label: 'Two slopes' },
  { value: 'negative', label: 'Below zero' },
  { value: 'cold', label: 'The cold end' },
];

export function WhatTemperatureIs() {
  const [panel, setPanel] = useState<Panel>('slopes');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'slopes' && <SlopesPanel />}
      {panel === 'negative' && <NegativePanel />}
      {panel === 'cold' && <ColdEndPanel />}
    </DemoFrame>
  );
}
