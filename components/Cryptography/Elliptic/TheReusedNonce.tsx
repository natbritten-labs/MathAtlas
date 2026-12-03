'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BiasedNoncePanel } from './BiasedNoncePanel';
import { ReusedNoncePanel } from './ReusedNoncePanel';

/**
 * ECDSA's weak spot is the nonce. First tab: a nonce used twice gives the private key away in two
 * lines of algebra. Second tab: nonces that are merely a little predictable leak it too, given enough
 * signatures. One panel component per tab, so each canvas mounts fresh.
 */

type Tab = 'reused' | 'biased';

export function TheReusedNonce() {
  const [tab, setTab] = useState<Tab>('reused');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<Tab>
          aria-label="View"
          options={[
            { value: 'reused', label: 'Same nonce twice' },
            { value: 'biased', label: 'Biased nonces' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </DemoControls>
      {tab === 'reused' ? <ReusedNoncePanel /> : <BiasedNoncePanel />}
    </DemoFrame>
  );
}
