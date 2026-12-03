'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { IoCPanel } from './IoCPanel';
import { KasiskiPanel } from './KasiskiPanel';
import { SecretControls, useSecretMessage } from './shared';

/**
 * Finding the Length. Alice's message is encrypted with a keyword the reader does not see; Eve has only
 * the ciphertext and finds the keyword's length two ways: Kasiski's repeated fragments, and Friedman's
 * index of coincidence. The true keyword can be revealed at the end as a check.
 */

type Tab = 'kasiski' | 'ioc';

export function FindingTheLength() {
  const [tab, setTab] = useState<Tab>('kasiski');
  const setup = useSecretMessage('telegraph', 1863);
  const trueLength = setup.reveal ? setup.secretKey.length : null;

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup<Tab>
          aria-label="Method"
          options={[
            { value: 'kasiski', label: 'Kasiski: repeated fragments', tone: 'rose' },
            { value: 'ioc', label: 'Index of coincidence', tone: 'rose' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      <DemoControls className="border-t-0">
        {tab === 'kasiski' ? (
          <KasiskiPanel cipherLetters={setup.cipherLetters} trueLength={trueLength} />
        ) : (
          <IoCPanel cipherLetters={setup.cipherLetters} trueLength={trueLength} />
        )}
        <SecretControls setup={setup} />
        <DemoNote>
          Eve works on the ciphertext letters only (spaces and punctuation removed, positions counted in letters). Red is Eve’s working;
          the keyword (amber) stays hidden until you reveal it, and is drawn from a seeded generator: real keys come from a secure one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
