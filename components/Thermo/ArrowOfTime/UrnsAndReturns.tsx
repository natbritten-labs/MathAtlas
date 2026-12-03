'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FluctuationPanel } from './FluctuationPanel';
import { KacPanel } from './KacPanel';
import { UrnsPanel } from './UrnsPanel';

/** Two simple worlds in which returns are certain, and can be counted: Ehrenfest's urns and Kac's ring. */

type Panel = 'urns' | 'fluctuation' | 'kac';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'urns', label: 'Two urns' },
  { value: 'fluctuation', label: 'A fluctuation, both ways' },
  { value: 'kac', label: 'Kac’s ring' },
];

export function UrnsAndReturns() {
  const [panel, setPanel] = useState<Panel>('urns');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'urns' && <UrnsPanel />}
      {panel === 'fluctuation' && <FluctuationPanel />}
      {panel === 'kac' && <KacPanel />}
    </DemoFrame>
  );
}
