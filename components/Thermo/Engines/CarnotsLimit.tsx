'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CoupledPanel } from './CoupledPanel';
import { NumbersPanel } from './NumbersPanel';
import { PlanesPanel } from './PlanesPanel';

/** Carnot's limit three ways: as a box no loop escapes, as a proof, and as a target for real engines. */

type Panel = 'planes' | 'proof' | 'numbers';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'planes', label: 'Loops in a box' },
  { value: 'proof', label: 'Why nothing beats it' },
  { value: 'numbers', label: 'Real engines' },
];

export function CarnotsLimit() {
  const [panel, setPanel] = useState<Panel>('planes');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which view of Carnot’s limit" />
      </div>
      {panel === 'planes' && <PlanesPanel />}
      {panel === 'proof' && <CoupledPanel />}
      {panel === 'numbers' && <NumbersPanel />}
    </DemoFrame>
  );
}
