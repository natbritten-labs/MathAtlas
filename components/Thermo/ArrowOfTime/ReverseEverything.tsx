'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DamagePanel } from './DamagePanel';
import { ReversePanel } from './ReversePanel';

/** A gas whose every motion can be run backwards, and how little it takes to spoil the return. */

type Panel = 'reverse' | 'damage';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'reverse', label: 'Turn everything round' },
  { value: 'damage', label: 'How fast it goes wrong' },
];

export function ReverseEverything() {
  const [panel, setPanel] = useState<Panel>('reverse');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'reverse' ? <ReversePanel /> : <DamagePanel />}
    </DemoFrame>
  );
}
