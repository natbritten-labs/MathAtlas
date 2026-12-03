'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BowlPanel } from './BowlPanel';
import { LayersPanel } from './LayersPanel';
import { LifeguardPanel } from './LifeguardPanel';
import { RacePanel } from './RacePanel';

/** Least-time problems: the brachistochrone, the tautochrone, Fermat's principle and the link between them. */

type Panel = 'race' | 'bowl' | 'lifeguard' | 'layers';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'race', label: 'The fastest wire' },
  { value: 'bowl', label: 'Same time from any height' },
  { value: 'lifeguard', label: 'The lifeguard' },
  { value: 'layers', label: 'Bernoulli’s trick' },
];

export function TheFastestSlide() {
  const [panel, setPanel] = useState<Panel>('race');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which problem" />
      </div>
      {panel === 'race' && <RacePanel />}
      {panel === 'bowl' && <BowlPanel />}
      {panel === 'lifeguard' && <LifeguardPanel />}
      {panel === 'layers' && <LayersPanel />}
    </DemoFrame>
  );
}
