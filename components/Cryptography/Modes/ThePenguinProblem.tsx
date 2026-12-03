'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { PicturePanel } from './PicturePanel';
import { RepeatsTextPanel } from './RepeatsTextPanel';

/**
 * The penguin problem: ECB encrypts equal blocks to equal blocks, so a picture with flat colours keeps
 * its outline and a message with repeated blocks shows the repeats. Two views, one panel each.
 */

type View = 'picture' | 'text';

export function ThePenguinProblem() {
  const [view, setView] = useState<View>('picture');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'picture', label: 'A picture' },
            { value: 'text', label: 'A message' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'picture' ? <PicturePanel /> : <RepeatsTextPanel />}
    </DemoFrame>
  );
}
