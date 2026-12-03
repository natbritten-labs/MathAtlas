'use client';

import React, { useState } from 'react';
import { DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MediantPanel } from './MediantPanel';
import { TablePanel } from './TablePanel';
import { WrapPanel } from './WrapPanel';

/**
 * Demo 2, "Clock arithmetic": congruence mod n as gluing. Three views, each its own component: the
 * number line winding onto an n-hour clock, the operation tables of ℤ/nℤ with representatives the
 * reader picks, and the mediant of fractions as an operation that is not well defined.
 */
type View = 'wrap' | 'table' | 'mediant';

export function ClockArithmetic() {
  const [view, setView] = useState<View>('wrap');
  const [n, setN] = useState(12);
  return (
    <DemoFrame>
      <div className="space-y-3 border-b p-3">
        <OptionGroup
          aria-label="Choose the view"
          options={[
            { value: 'wrap', label: 'Wrap the line' },
            { value: 'table', label: 'The tables of ℤ/nℤ' },
            { value: 'mediant', label: 'A rule that is not well defined' },
          ]}
          value={view}
          onValueChange={setView}
        />
        {view !== 'mediant' && <LabeledSlider label="Hours on the clock, n" value={n} min={2} max={24} onValueChange={setN} />}
      </div>
      {view === 'wrap' ? <WrapPanel n={n} /> : view === 'table' ? <TablePanel n={n} /> : <MediantPanel />}
    </DemoFrame>
  );
}
