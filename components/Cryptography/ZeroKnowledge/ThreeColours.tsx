'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { VerifyPanel } from './VerifyPanel';
import { CheaterPanel } from './CheaterPanel';
import { SimulatorPanel } from './SimulatorPanel';

/**
 * The Goldreich–Micali–Wigderson zero-knowledge proof that a graph can be 3-coloured: verify it
 * round by round, watch a cheater's survival chance collapse, and compare real transcripts with ones
 * a simulator makes without any colouring. One panel component per tab.
 */

type View = 'verify' | 'cheater' | 'simulator';

export function ThreeColours() {
  const [view, setView] = useState<View>('verify');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="Part of the demo"
          options={[
            { value: 'verify', label: 'Be the verifier' },
            { value: 'cheater', label: 'Catching a cheater' },
            { value: 'simulator', label: 'The simulator' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'verify' ? <VerifyPanel /> : view === 'cheater' ? <CheaterPanel /> : <SimulatorPanel />}
    </DemoFrame>
  );
}
