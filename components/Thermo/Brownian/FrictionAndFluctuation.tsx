'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ForgetPanel } from './ForgetPanel';
import { NoisePanel } from './NoisePanel';
import { PullPanel } from './PullPanel';
import { RatchetPanel } from './RatchetPanel';
import { TrapPanel } from './TrapPanel';

/** The same collisions kick and drag: five places where one number governs both. */

type Panel = 'pull' | 'forget' | 'trap' | 'noise' | 'ratchet';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'pull', label: 'Pull it, leave it' },
  { value: 'forget', label: 'Kick and forget' },
  { value: 'trap', label: 'A trap made of light' },
  { value: 'noise', label: 'The hiss of a resistor' },
  { value: 'ratchet', label: 'A ratchet' },
];

export function FrictionAndFluctuation() {
  const [panel, setPanel] = useState<Panel>('pull');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'pull' && <PullPanel />}
      {panel === 'forget' && <ForgetPanel />}
      {panel === 'trap' && <TrapPanel />}
      {panel === 'noise' && <NoisePanel />}
      {panel === 'ratchet' && <RatchetPanel />}
    </DemoFrame>
  );
}
