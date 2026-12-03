'use client';

import React, { useState } from 'react';
import { DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { EnginePanel } from './EnginePanel';
import { SpeedPanel } from './SpeedPanel';

/** A heat engine made of bouncing discs: driven by hand or by a guided cycle, and what hurrying costs it. */

type Panel = 'drive' | 'speed';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'drive', label: 'Drive the engine' },
  { value: 'speed', label: 'What hurrying costs' },
];

export function DriveACycle() {
  const [panel, setPanel] = useState<Panel>('drive');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'drive' ? <EnginePanel /> : <SpeedPanel />}
      <div className="border-t p-4">
        <DemoNote>
          Units are the simulation’s own, with Boltzmann’s constant k = 1, so a temperature is an energy: the cold reservoir is at
          1, and heat and work are in the same units per disc (for a gas at 300 K, one unit per disc is 2.5 kJ per mole). The gas
          is flat, so its heat capacity is k per disc, its γ is 2 (argon’s is 5/3, air’s 7/5), and a slow insulated stroke halves
          the temperature when the area doubles. Carnot’s efficiency does not depend on any of that. A wall touching a reservoir
          sends each disc back with a fresh speed drawn at the reservoir’s temperature; an insulated wall bounces it unchanged.
          Pressure is averaged over short stretches of time, so the live trace jitters. Here work is counted positive when the gas
          does it. The dashed predictions allow for the discs’ own size (the hard-disc equation of state).
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
