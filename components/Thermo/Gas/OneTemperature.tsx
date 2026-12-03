'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ContactPanel } from './ContactPanel';
import { HeatPanel } from './HeatPanel';
import { RealGasPanel } from './RealGasPanel';
import { ZerothPanel } from './ZerothPanel';

/** What temperature is: the thing two bodies in contact come to agree about. */

type Panel = 'contact' | 'heat' | 'zeroth' | 'real';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'contact', label: 'Hot meets cold' },
  { value: 'heat', label: 'More heat, same temperature' },
  { value: 'zeroth', label: 'Three bodies' },
  { value: 'real', label: 'Real gases' },
];

export function OneTemperature() {
  const [panel, setPanel] = useState<Panel>('contact');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'contact' && <ContactPanel />}
      {panel === 'heat' && <HeatPanel />}
      {panel === 'zeroth' && <ZerothPanel />}
      {panel === 'real' && <RealGasPanel />}
    </DemoFrame>
  );
}
