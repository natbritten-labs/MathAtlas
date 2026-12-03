'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CommitPanel } from './CommitPanel';
import { CoinFlipPanel } from './CoinFlipPanel';
import { PedersenPanel } from './PedersenPanel';

/**
 * Commitments, the sealed envelopes every zero-knowledge proof is built from: seal and open a hash
 * commitment and try to break it both ways, flip a coin over the phone with one, and see a Pedersen
 * commitment that hides perfectly but binds only while a discrete logarithm stays secret.
 * One panel component per tab, so each canvas mounts fresh.
 */

type View = 'seal' | 'coin' | 'pedersen';

export function SealedEnvelopes() {
  const [view, setView] = useState<View>('seal');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="Part of the demo"
          options={[
            { value: 'seal', label: 'Seal and open' },
            { value: 'coin', label: 'Coin flip by phone' },
            { value: 'pedersen', label: 'Pedersen' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'seal' ? <CommitPanel /> : view === 'coin' ? <CoinFlipPanel /> : <PedersenPanel />}
    </DemoFrame>
  );
}
