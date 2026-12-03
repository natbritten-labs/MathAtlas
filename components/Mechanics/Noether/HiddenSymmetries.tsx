'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { OscillatorPanel } from './OscillatorPanel';
import { RungeLenzPanel } from './RungeLenzPanel';
import { ScalingPanel } from './ScalingPanel';

/** Conservation laws with no obvious symmetry behind them, and a symmetry that gives a scaling law instead. */

type Panel = 'kepler' | 'springs' | 'scaling';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'kepler', label: 'Why Kepler’s ellipses do not turn' },
  { value: 'springs', label: 'The other special force' },
  { value: 'scaling', label: 'Scaling: one orbit from another' },
];

export function HiddenSymmetries() {
  const [panel, setPanel] = useState<Panel>('kepler');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which hidden symmetry to look at" />
      </div>
      {panel === 'kepler' && <RungeLenzPanel />}
      {panel === 'springs' && <OscillatorPanel />}
      {panel === 'scaling' && <ScalingPanel />}
    </DemoFrame>
  );
}
