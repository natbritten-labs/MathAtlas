'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { seededRng } from '@/lib/crypto/random';
import { keyGenSteps } from '@/lib/crypto/rsa';
import { INK } from '../shared/canvas';
import { SignPanel, type SignMode } from './SignPanel';
import { Working, useGenerated } from './shared';

/**
 * Alice signs with her private key and anyone verifies with her public key. Two tabs: textbook
 * signatures of the message itself, where Eve can forge, and hash-then-sign, where the same tricks
 * fail. Both use one seeded 512-bit key; each tab is its own component so its state starts fresh.
 */

const KEY_BITS = 512;
const KEY_SEED = 8_000_512;

export function SignAndVerify() {
  const [mode, setMode] = useState<SignMode>('hashed');
  const gen = useGenerated(() => keyGenSteps(seededRng(KEY_SEED), KEY_BITS), 'alice-512');
  const key = gen.value?.key ?? null;
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<SignMode>
          aria-label="Kind of signature"
          options={[
            { value: 'hashed', label: 'Hash, then sign' },
            { value: 'textbook', label: 'Textbook: sign the message itself' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </DemoControls>
      {key ? (
        <SignPanel key={mode} mode={mode} rsa={key} />
      ) : (
        <div style={{ background: INK.background }}>
          <Working>Making Alice’s {KEY_BITS}-bit key…</Working>
        </div>
      )}
    </DemoFrame>
  );
}
