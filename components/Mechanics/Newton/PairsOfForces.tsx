'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BlocksInARow } from './BlocksInARow';
import { HorseAndCart } from './HorseAndCart';
import { LiftScales } from './LiftScales';
import { Skaters } from './Skaters';

/**
 * The third law in four settings. In each one the forces between two bodies
 * are drawn as a pair, equal and opposite, on different bodies, and the
 * motion is decided by the forces on each body separately.
 */

type Panel = 'skaters' | 'horse' | 'blocks' | 'lift';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'skaters', label: 'Two skaters push apart' },
  { value: 'horse', label: 'Who pulls harder?' },
  { value: 'blocks', label: 'Blocks in a row' },
  { value: 'lift', label: 'Weight in a lift' },
];

export function PairsOfForces() {
  const [panel, setPanel] = useState<Panel>('skaters');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which situation to study" />
      </div>
      {panel === 'skaters' && <Skaters />}
      {panel === 'horse' && <HorseAndCart />}
      {panel === 'blocks' && <BlocksInARow />}
      {panel === 'lift' && <LiftScales />}
    </DemoFrame>
  );
}
