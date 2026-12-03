'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { Lever } from './Lever';
import { RampRace } from './RampRace';
import { ShapeGallery } from './ShapeGallery';
import { Spanner } from './Spanner';
import { SpinUp } from './SpinUp';

/**
 * Torque and moment of inertia, in five panels: what a force's turning effect
 * is (lever, spanner), what resists it (the spin-up rig, the gallery of
 * shapes), and what the two together do to a body rolling down a ramp.
 */

type Panel = 'lever' | 'spanner' | 'spinUp' | 'shapes' | 'race';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'lever', label: 'Lever' },
  { value: 'spanner', label: 'Spanner' },
  { value: 'spinUp', label: 'Where the mass is' },
  { value: 'shapes', label: 'Shapes' },
  { value: 'race', label: 'Race down the ramp' },
];

export function TurningForce() {
  const [panel, setPanel] = useState<Panel>('lever');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which turning-force experiment to run" />
      </div>
      {panel === 'lever' && <Lever />}
      {panel === 'spanner' && <Spanner />}
      {panel === 'spinUp' && <SpinUp />}
      {panel === 'shapes' && <ShapeGallery />}
      {panel === 'race' && <RampRace />}
    </DemoFrame>
  );
}
