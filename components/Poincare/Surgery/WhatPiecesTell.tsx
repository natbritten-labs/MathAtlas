'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CigarPanel } from './CigarPanel';
import { PieceTreePanel } from './PieceTreePanel';

/** What the pieces tell you: the piece tree of a flow with surgery, and Hamilton's cigar. One component per tab. */

type Tab = 'tree' | 'cigar';

export function WhatPiecesTell() {
  const [tab, setTab] = useState<Tab>('tree');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Panel"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'tree', label: 'The piece tree' },
            { value: 'cigar', label: 'The cigar, which never appears' },
          ]}
        />
      </div>
      {tab === 'tree' ? <PieceTreePanel /> : <CigarPanel />}
    </DemoFrame>
  );
}
