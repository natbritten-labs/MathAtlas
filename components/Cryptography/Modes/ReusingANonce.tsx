'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CribPanel } from './CribPanel';
import { MalleablePanel } from './MalleablePanel';

/**
 * Two ways CTR mode fails when used carelessly: a reused nonce lets Eve recover both messages by
 * guessing words (crib dragging), and with no integrity check she can change a message she cannot
 * read. One panel component per view.
 */

type View = 'crib' | 'flip';

export function ReusingANonce() {
  const [view, setView] = useState<View>('crib');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'crib', label: 'Same nonce twice' },
            { value: 'flip', label: 'Flip bits without the key' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'crib' ? <CribPanel /> : <MalleablePanel />}
    </DemoFrame>
  );
}
