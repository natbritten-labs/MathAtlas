'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { LedgerPanel } from './LedgerPanel';
import { TwoGasesPanel } from './TwoGasesPanel';

/** Who gains entropy and who loses it, in real processes and in two gases of discs. */

type Panel = 'ledger' | 'gases';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'ledger', label: 'The accounts' },
  { value: 'gases', label: 'Two gases, live' },
];

export function EntropyAccounts() {
  const [panel, setPanel] = useState<Panel>('ledger');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Accounts or simulation" />
      </div>
      {panel === 'ledger' ? <LedgerPanel /> : <TwoGasesPanel />}
    </DemoFrame>
  );
}
