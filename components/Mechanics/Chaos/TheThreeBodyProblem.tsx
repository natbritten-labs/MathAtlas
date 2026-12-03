'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { RestrictedPanel } from './RestrictedPanel';
import { ThreeBodiesPanel } from './ThreeBodiesPanel';

/** Three bodies under gravity: place and throw them, or fly a probe among two that circle each other. */

type Panel = 'bodies' | 'probe';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'bodies', label: 'Three masses' },
  { value: 'probe', label: 'Two masses and a probe' },
];

export function TheThreeBodyProblem() {
  const [panel, setPanel] = useState<Panel>('bodies');
  return (
    <DemoFrame>
      <div className="border-b p-4">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Problem" />
      </div>
      {panel === 'bodies' && <ThreeBodiesPanel />}
      {panel === 'probe' && <RestrictedPanel />}
    </DemoFrame>
  );
}
