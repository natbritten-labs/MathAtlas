'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { EcdhPanel } from './EcdhPanel';
import { EcdsaPanel } from './EcdsaPanel';
import { KeySizesPanel } from './KeySizesPanel';

/**
 * What curves are used for: agreeing a key (ECDH), signing (ECDSA), and why the keys are so short.
 * One panel component per tab, so each canvas mounts fresh.
 */

type Tab = 'ecdh' | 'ecdsa' | 'sizes';

export function AgreeAndSign() {
  const [tab, setTab] = useState<Tab>('ecdh');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<Tab>
          aria-label="View"
          options={[
            { value: 'ecdh', label: 'Agree a key' },
            { value: 'ecdsa', label: 'Sign a message' },
            { value: 'sizes', label: 'Key sizes' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </DemoControls>
      {tab === 'ecdh' && <EcdhPanel />}
      {tab === 'ecdsa' && <EcdsaPanel />}
      {tab === 'sizes' && <KeySizesPanel />}
    </DemoFrame>
  );
}
