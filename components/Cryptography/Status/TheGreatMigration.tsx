'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AdoptionPanel } from './AdoptionPanel';
import { HandshakePanel } from './HandshakePanel';
import { TimelinePanel } from './TimelinePanel';

/**
 * Demo 2: the great migration. The dated milestones and deadlines, the measured share of traffic
 * using post-quantum key agreement, and a calculator for the bytes a handshake costs. One component
 * per tab, so each canvas mounts fresh when chosen.
 */

type View = 'timeline' | 'adoption' | 'handshake';

export function TheGreatMigration() {
  const [view, setView] = useState<View>('timeline');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'timeline', label: 'Timeline' },
            { value: 'adoption', label: 'Measured adoption' },
            { value: 'handshake', label: 'Handshake bytes' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'timeline' ? <TimelinePanel /> : view === 'adoption' ? <AdoptionPanel /> : <HandshakePanel />}
    </DemoFrame>
  );
}
