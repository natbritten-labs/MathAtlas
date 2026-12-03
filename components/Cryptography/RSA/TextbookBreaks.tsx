'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CommonModulusPanel } from './CommonModulusPanel';
import { HastadPanel } from './HastadPanel';
import { SharedFactorPanel } from './SharedFactorPanel';
import { SmallExponentPanel } from './SmallExponentPanel';
import { WienerPanel } from './WienerPanel';

/**
 * Five ways to break textbook RSA without factoring a well-made modulus. Each tab starts from what
 * Eve sees and ends with what she recovered beside the truth, then the fix. One panel component per
 * tab, so each starts fresh (and its canvas mounts) when chosen.
 */

type Attack = 'small' | 'hastad' | 'common' | 'wiener' | 'shared';

const TABS: { value: Attack; label: string }[] = [
  { value: 'small', label: 'Small e, no padding' },
  { value: 'hastad', label: 'Håstad’s broadcast' },
  { value: 'common', label: 'Common modulus' },
  { value: 'wiener', label: 'Wiener: small d' },
  { value: 'shared', label: 'Shared factor' },
];

export function TextbookBreaks() {
  const [attack, setAttack] = useState<Attack>('small');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<Attack> aria-label="Attack" options={TABS} value={attack} onValueChange={setAttack} />
      </DemoControls>
      {attack === 'small' && <SmallExponentPanel />}
      {attack === 'hastad' && <HastadPanel />}
      {attack === 'common' && <CommonModulusPanel />}
      {attack === 'wiener' && <WienerPanel />}
      {attack === 'shared' && <SharedFactorPanel />}
    </DemoFrame>
  );
}
