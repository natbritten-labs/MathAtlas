'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ReadTheWordPanel } from './ReadTheWordPanel';
import { TorusLoopsPanel } from './TorusLoopsPanel';

/** Demo 3, "π₁ from a gluing word": read the group off a polygon word, then handle loops on the torus. */
type Tab = 'word' | 'torus';

export function GluingWordGroup() {
  const [tab, setTab] = useState<Tab>('word');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose reading π₁ from a word, or loops on the torus"
          options={[
            { value: 'word', label: 'Read π₁ from the word' },
            { value: 'torus', label: 'Loops on the torus' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'word' ? <ReadTheWordPanel /> : <TorusLoopsPanel />}
    </DemoFrame>
  );
}
