'use client';

import React, { useState } from 'react';
import { OptionGroup } from '@/components/shared/DemoControls';
import { MembranePanel } from './MembranePanel';
import { RiverPanel } from './RiverPanel';

/** The work that two gases, or a river and the sea, could do while mixing. */

type Use = 'gases' | 'river';

const USES: { value: Use; label: string }[] = [
  { value: 'gases', label: 'Two pistons' },
  { value: 'river', label: 'A river meets the sea' },
];

export function WorkOfMixingPanel() {
  const [use, setUse] = useState<Use>('gases');
  return (
    <div>
      <div className="border-b p-3">
        <OptionGroup options={USES} value={use} onValueChange={setUse} aria-label="What is being mixed" />
      </div>
      {use === 'gases' ? <MembranePanel /> : <RiverPanel />}
    </div>
  );
}
