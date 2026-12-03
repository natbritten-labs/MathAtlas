'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BruteForcePanel } from './BruteForcePanel';
import { RoundsPanel } from './RoundsPanel';

/**
 * Why not fewer rounds? Two views, one panel component each so every canvas mounts fresh: AES cut
 * down to 1–10 rounds (structure visible at first, noise later), and exhaustive key search on a
 * 16-bit toy cipher set against the same arithmetic for DES and AES.
 */

type View = 'rounds' | 'brute';

export function WhyNotFewerRounds() {
  const [view, setView] = useState<View>('rounds');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'rounds', label: 'Fewer rounds' },
            { value: 'brute', label: 'Try every key' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'rounds' ? <RoundsPanel /> : <BruteForcePanel />}
    </DemoFrame>
  );
}
