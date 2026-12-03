'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { HonestPanel } from './HonestPanel';
import { CheatPanel } from './CheatPanel';
import { ReusePanel } from './ReusePanel';
import { SignPanel } from './SignPanel';

/**
 * Schnorr's identification protocol in the subgroup of prime order q of a 64-bit safe prime: an
 * honest run, a cheater who guesses the challenge, a careless prover who reuses her randomness and
 * gives away x, and the Fiat–Shamir transform that turns the protocol into a signature.
 */

type View = 'honest' | 'cheat' | 'reuse' | 'sign';

export function SchnorrsProtocol() {
  const [view, setView] = useState<View>('honest');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="Part of the demo"
          options={[
            { value: 'honest', label: 'Honest run' },
            { value: 'cheat', label: 'Cheating' },
            { value: 'reuse', label: 'Two answers' },
            { value: 'sign', label: 'Fiat–Shamir' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'honest' ? <HonestPanel /> : view === 'cheat' ? <CheatPanel /> : view === 'reuse' ? <ReusePanel /> : <SignPanel />}
    </DemoFrame>
  );
}
