'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CardinalTable } from './CardinalTable';
import { InterleavePanel } from './InterleavePanel';

/** Demo 3, "The square and the line": interleaving digits, then a table of cardinal arithmetic. */
type Tab = 'square' | 'table';

export function SquareAndLine() {
  const [tab, setTab] = useState<Tab>('square');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the square and the line, or the table of cardinal arithmetic"
          options={[
            { value: 'square', label: 'Square and line' },
            { value: 'table', label: 'Cardinal arithmetic' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'square' ? <InterleavePanel /> : <CardinalTable />}
    </DemoFrame>
  );
}
