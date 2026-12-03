'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ChainPanel } from './ChainPanel';
import { PairPanel } from './PairPanel';

/**
 * Coupled oscillators: two pendulums joined by a spring, which pass their
 * energy back and forth, and then a whole row of masses, where the same
 * idea becomes standing waves and travelling pulses.
 */

type Panel = 'pair' | 'chain';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'pair', label: 'Two pendulums and a spring' },
  { value: 'chain', label: 'More of them: a row of masses' },
];

export function TwoPendulumsTalking() {
  const [panel, setPanel] = useState<Panel>('pair');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which system to study" />
      </div>
      {panel === 'pair' && <PairPanel />}
      {panel === 'chain' && <ChainPanel />}
    </DemoFrame>
  );
}
