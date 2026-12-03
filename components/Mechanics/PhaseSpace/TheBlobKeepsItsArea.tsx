'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BlobPanel } from './BlobPanel';
import { RecurrencePanel } from './RecurrencePanel';

type Tab = 'blob' | 'recurrence';

/** Liouville's theorem on a blob of states, and Poincaré recurrence on a picture. */
export function TheBlobKeepsItsArea() {
  const [tab, setTab] = useState<Tab>('blob');
  return (
    <DemoFrame>
      <div className="border-b p-4">
        <OptionGroup
          options={[
            { value: 'blob', label: 'A blob of states' },
            { value: 'recurrence', label: 'Everything returns' },
          ]}
          value={tab}
          onValueChange={(next: Tab) => setTab(next)}
          aria-label="Panel"
        />
      </div>
      {tab === 'blob' ? <BlobPanel /> : <RecurrencePanel />}
    </DemoFrame>
  );
}
