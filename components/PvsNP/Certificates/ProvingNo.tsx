'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { NoTourPanel } from './NoTourPanel';
import { PigeonPanel } from './PigeonPanel';
import { PrimePanel } from './PrimePanel';

/**
 * Three views of the lopsidedness of NP: a "no" with nothing to hand over
 * (the Petersen graph has no tour), a "no" whose proof in one concrete system
 * explodes (pigeonhole formulas under DPLL), and a "no" that turned out to
 * have a short certificate after all (Pratt certificates of primality).
 */

type Panel = 'tour' | 'pigeons' | 'primes';

const PANELS: Array<{ value: Panel; label: string }> = [
  { value: 'tour', label: 'No tour: what would convince you?' },
  { value: 'pigeons', label: 'Pigeonhole: an expensive no' },
  { value: 'primes', label: 'Primes: a no with a short proof' },
];

export function ProvingNo() {
  const [panel, setPanel] = useState<Panel>('tour');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup aria-label="Which case" options={PANELS} value={panel} onValueChange={setPanel} />
      </div>
      {panel === 'tour' ? <NoTourPanel /> : panel === 'pigeons' ? <PigeonPanel /> : <PrimePanel />}
    </DemoFrame>
  );
}
