'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { EyesightPanel } from './EyesightPanel';
import { FuelPanel } from './FuelPanel';
import { RatchetPanel } from './RatchetPanel';
import { SzilardPanel } from './SzilardPanel';

/** Szilard’s one-particle engine, what a bit is worth, and an engine that does without a demon. */

type Panel = 'engine' | 'eyesight' | 'fuel' | 'ratchet';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'engine', label: 'One particle' },
  { value: 'eyesight', label: 'A doubtful bit' },
  { value: 'fuel', label: 'Bits as fuel' },
  { value: 'ratchet', label: 'Ratchet and pawl' },
];

export function AnEnginePoweredByOneBit() {
  const [panel, setPanel] = useState<Panel>('engine');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which engine" />
      </div>
      {panel === 'engine' && <SzilardPanel />}
      {panel === 'eyesight' && <EyesightPanel />}
      {panel === 'fuel' && <FuelPanel />}
      {panel === 'ratchet' && <RatchetPanel />}
    </DemoFrame>
  );
}
