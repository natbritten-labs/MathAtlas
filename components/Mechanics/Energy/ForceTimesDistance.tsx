'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CratePanel } from './CratePanel';
import { MachinesPanel } from './MachinesPanel';
import { PowerPanel } from './PowerPanel';
import { SpringPanel } from './SpringPanel';

/**
 * What "work" means, in four panels: a crate pushed along a floor by a force
 * the reader draws, a spring that stores work and gives it back, machines
 * that trade force for distance, and power. Each panel is its own component
 * with its own canvases, so a canvas is always mounted together with the
 * state it draws and is painted when its panel is opened.
 */

type Panel = 'crate' | 'spring' | 'machines' | 'power';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'crate', label: 'Push a crate' },
  { value: 'spring', label: 'A spring' },
  { value: 'machines', label: 'Machines' },
  { value: 'power', label: 'Power' },
];

export function ForceTimesDistance() {
  const [panel, setPanel] = useState<Panel>('crate');
  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment" />
      </div>
      {panel === 'crate' && <CratePanel />}
      {panel === 'spring' && <SpringPanel />}
      {panel === 'machines' && <MachinesPanel />}
      {panel === 'power' && <PowerPanel />}
    </DemoFrame>
  );
}
