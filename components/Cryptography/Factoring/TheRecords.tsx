'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BrowserPanel } from './BrowserPanel';
import { RecordsPanel } from './RecordsPanel';

/**
 * Demo 3: how far factoring has got. The record factorisations against the year and the number
 * field sieve's cost curve, then the reader's own browser timed and extrapolated. One component per
 * tab, so each starts fresh (and its canvases mount) when chosen.
 */

type View = 'records' | 'browser';

export function TheRecords() {
  const [view, setView] = useState<View>('records');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'records', label: 'The records' },
            { value: 'browser', label: 'Your browser' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'records' ? <RecordsPanel /> : <BrowserPanel />}
    </DemoFrame>
  );
}
