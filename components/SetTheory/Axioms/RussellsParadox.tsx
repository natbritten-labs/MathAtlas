'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ShelfPanel } from './ShelfPanel';
import { InsideASetPanel } from './InsideASetPanel';

/**
 * Demo 1, "Russell's paradox": sort a shelf of collections by whether each is a member of itself,
 * then try to shelve R, the collection of everything in the second bin, and watch both answers fail.
 * The second tab is the repair: R taken inside a set A whose membership the reader draws is a
 * perfectly good subset of A, and it is simply not a member of A.
 */
type Tab = 'shelf' | 'inside';

export function RussellsParadox() {
  const [tab, setTab] = useState<Tab>('shelf');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a view"
          options={[
            { value: 'shelf', label: 'Any collection is a set?' },
            { value: 'inside', label: 'The fix: only inside a set' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'shelf' ? <ShelfPanel /> : <InsideASetPanel />}
    </DemoFrame>
  );
}
