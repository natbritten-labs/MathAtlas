'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { SolvePanel } from './SolvePanel';
import { SuccessPanel } from './SuccessPanel';
import { SecretControls, useSecretMessage } from './shared';

/**
 * One Letter at a Time. With the key length known, the Vigenère ciphertext splits into Caesar ciphers,
 * one per column, each broken by matching letter counts against English. The second tab measures how
 * much ciphertext the attack needs, for several key lengths.
 */

type Tab = 'solve' | 'enough';

export function OneLetterAtATime() {
  const [tab, setTab] = useState<Tab>('solve');
  const [textLength, setTextLength] = useState(10_000);
  const setup = useSecretMessage('zimmermann', 1917);

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup<Tab>
          aria-label="View"
          options={[
            { value: 'solve', label: 'Solve the columns', tone: 'rose' },
            { value: 'enough', label: 'How much text is enough?', tone: 'rose' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      <DemoControls className="border-t-0">
        {tab === 'solve' ? (
          <>
            <SolvePanel
              key={`${setup.secretKey}|${setup.source}`}
              cipherLetters={setup.cipherLetters}
              plainLetters={setup.plainLetters}
              textLength={textLength}
              onTextLength={setTextLength}
              secretKey={setup.secretKey}
              reveal={setup.reveal}
            />
            <SecretControls setup={setup} />
          </>
        ) : (
          <SuccessPanel textLength={Math.min(textLength, setup.cipherLetters.length || textLength)} />
        )}
        <DemoNote>
          {tab === 'solve'
            ? 'Column k holds ciphertext letters k, k + L, k + 2L, …. Chi-squared is Σ (observed − expected)² / expected over the letters, with the rare j, k, q, v, x and z pooled into one bin so that one stray z cannot swamp the score. The key length starts at Eve’s estimate (the smallest length whose columns look English, checked by reading); move the slider to try others.'
            : 'Success means every letter of the message recovered, with Eve finding the key length herself (up to 20). Keys and stretches of text come from a seeded generator, so the same picture appears each time until you run it again.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
