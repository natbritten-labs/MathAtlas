'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BergerPanel } from './BergerPanel';
import { NeckPanel } from './NeckPanel';

/**
 * No local collapsing, in two panels: a Ricci-flow neckpinch, whose neck stays fat at the curvature
 * scale, and the Berger spheres, which collapse with bounded curvature (and are not what Ricci flow
 * does). Each panel is its own component, so its canvases mount fresh when the tab changes.
 */

type Tab = 'neck' | 'berger';

export function NoCollapsing() {
  const [tab, setTab] = useState<Tab>('neck');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Panel"
          options={[
            { value: 'neck', label: 'A: a pinching neck' },
            { value: 'berger', label: 'B: Berger spheres' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'neck' ? <NeckPanel /> : <BergerPanel />}
    </DemoFrame>
  );
}
