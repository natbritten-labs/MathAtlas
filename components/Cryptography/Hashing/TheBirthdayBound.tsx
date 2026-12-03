'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BirthdayRoomPanel } from './BirthdayRoomPanel';
import { CollisionSearchPanel } from './CollisionSearchPanel';
import { ContractPanel } from './ContractPanel';

/**
 * The birthday bound in three views: people entering a room until two share a birthday, collision
 * and preimage searches on truncated SHA-256, and Yuval’s fair-and-fraudulent contract pair. One
 * panel component per view, so each canvas mounts with its own view.
 */

type View = 'room' | 'hashes' | 'contract';

export function TheBirthdayBound() {
  const [view, setView] = useState<View>('room');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'room', label: 'Birthdays' },
            { value: 'hashes', label: 'Hash collisions' },
            { value: 'contract', label: 'A meaningful collision' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'room' && <BirthdayRoomPanel />}
      {view === 'hashes' && <CollisionSearchPanel />}
      {view === 'contract' && <ContractPanel />}
    </DemoFrame>
  );
}
