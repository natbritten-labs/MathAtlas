'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { RacePanel } from './RacePanel';
import { RhoPanel } from './RhoPanel';

/**
 * Demo 1: five factoring methods race on the same number, and a close look at why Pollard's rho
 * works. One component per tab, so each starts fresh (and its canvases mount) when chosen.
 */

type View = 'race' | 'rho';

export function TheRace() {
  const [view, setView] = useState<View>('race');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'race', label: 'The race' },
            { value: 'rho', label: 'Inside Pollard’s rho' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'race' ? <RacePanel /> : <RhoPanel />}
    </DemoFrame>
  );
}
