'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { EliminationPanel } from './EliminationPanel';
import { RegevPanel } from './RegevPanel';
import { MlKemPanel } from './MlKemPanel';

/**
 * Demo 2: from easy equations to encryption. (a) elimination solves exact equations mod q and is
 * wrecked by a little error; (b) Regev's scheme encrypts bits with that error; (c) a toy ML-KEM, with
 * polynomials in place of numbers, agrees a 32-byte key. One component per tab, so each canvas mounts
 * fresh when its tab is shown.
 */

type Tab = 'elimination' | 'regev' | 'mlkem';

export function NoisyEquations() {
  const [tab, setTab] = useState<Tab>('elimination');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<Tab>
          aria-label="Step"
          options={[
            { value: 'elimination', label: '1. Equations, with and without error' },
            { value: 'regev', label: '2. Regev’s encryption' },
            { value: 'mlkem', label: '3. A toy ML-KEM' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </DemoControls>
      {tab === 'elimination' ? <EliminationPanel /> : tab === 'regev' ? <RegevPanel /> : <MlKemPanel />}
    </DemoFrame>
  );
}
