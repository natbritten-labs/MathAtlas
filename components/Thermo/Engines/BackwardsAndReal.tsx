'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FourStrokePanel } from './FourStrokePanel';
import { FridgePanel } from './FridgePanel';
import { LedgerPanel } from './LedgerPanel';
import { PowerPanel } from './PowerPanel';

/** The cycle run backwards, and what real engines lose: to hurry, to the shape of their loop, and to irreversible steps. */

type Panel = 'backwards' | 'power' | 'stroke' | 'ledger';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'backwards', label: 'Run it backwards' },
  { value: 'power', label: 'Power or efficiency' },
  { value: 'stroke', label: 'Four strokes' },
  { value: 'ledger', label: 'Where the work went' },
];

export function BackwardsAndReal() {
  const [panel, setPanel] = useState<Panel>('backwards');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which side of real engines to explore" />
      </div>
      {panel === 'backwards' && <FridgePanel />}
      {panel === 'power' && <PowerPanel />}
      {panel === 'stroke' && <FourStrokePanel />}
      {panel === 'ledger' && <LedgerPanel />}
    </DemoFrame>
  );
}
