'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { DriftPanel } from './DriftPanel';
import { FallingPanel } from './FallingPanel';
import { FoucaultPanel } from './FoucaultPanel';
import { WeatherPanel } from './WeatherPanel';

/**
 * The Earth as a roundabout that turns once a day: a Foucault pendulum,
 * weather systems, dropped and fired objects, and inertial circles.
 */

type Panel = 'foucault' | 'weather' | 'falling' | 'drift';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'foucault', label: 'Foucault’s pendulum' },
  { value: 'weather', label: 'Weather, and sinks' },
  { value: 'falling', label: 'Falling and firing' },
  { value: 'drift', label: 'Inertial circles' },
];

export function TheEarthTurnsUnderneath() {
  const [panel, setPanel] = useState<Panel>('foucault');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which effect of the Earth’s rotation to study" />
      </div>
      {panel === 'foucault' && <FoucaultPanel />}
      {panel === 'weather' && <WeatherPanel />}
      {panel === 'falling' && <FallingPanel />}
      {panel === 'drift' && <DriftPanel />}
    </DemoFrame>
  );
}
