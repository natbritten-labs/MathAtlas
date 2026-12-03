'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ProcessPanel } from './ProcessPanel';
import { SizesPanel } from './SizesPanel';

/**
 * Demo 1: the new standards. The sizes of every standard and candidate beside the classical schemes,
 * then the NIST process that chose them, broken candidates included. One component per tab, so each
 * canvas mounts fresh when chosen.
 */

type View = 'sizes' | 'process';

export function TheNewStandards() {
  const [view, setView] = useState<View>('sizes');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'sizes', label: 'Sizes' },
            { value: 'process', label: 'How they were chosen' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'sizes' ? <SizesPanel /> : <ProcessPanel />}
    </DemoFrame>
  );
}
