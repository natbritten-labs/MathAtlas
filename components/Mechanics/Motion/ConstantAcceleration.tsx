'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { FallingBall } from './FallingBall';
import { HeavyAndLight } from './HeavyAndLight';
import { StoppingDistance } from './StoppingDistance';

/**
 * The one motion everyone must know, in three panels: a falling ball under a
 * strobe light, a heavy and a light ball dropped together, and a car braking
 * to a stop. Each panel is its own component with its own canvas, so a canvas
 * is always mounted with the state it draws.
 */

type Panel = 'fall' | 'masses' | 'stop';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'fall', label: 'A falling ball' },
  { value: 'masses', label: 'Heavy and light' },
  { value: 'stop', label: 'Stopping a car' },
];

export function ConstantAcceleration() {
  const [panel, setPanel] = useState<Panel>('fall');
  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment" />
      </div>
      {panel === 'fall' && <FallingBall />}
      {panel === 'masses' && <HeavyAndLight />}
      {panel === 'stop' && <StoppingDistance />}
    </DemoFrame>
  );
}
