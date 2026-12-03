'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AttackPanel } from './AttackPanel';
import { PicturePanel } from './PicturePanel';

/**
 * The pad used twice: two messages recovered automatically from c₁ ⊕ c₂ by a language-model search,
 * and two pictures that reappear, overlaid, when their ciphertexts are XORed. One panel per view.
 */

type View = 'text' | 'pictures';

export function TheTwoTimePad() {
  const [view, setView] = useState<View>('text');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'text', label: 'Two messages' },
            { value: 'pictures', label: 'Two pictures' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'text' ? <AttackPanel /> : <PicturePanel />}
    </DemoFrame>
  );
}
