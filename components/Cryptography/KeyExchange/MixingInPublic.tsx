'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { NumbersPanel } from './NumbersPanel';
import { PaintPanel } from './PaintPanel';

/**
 * Diffie–Hellman twice over: once with paint, where mixing is easy and unmixing hard, and once with
 * the real thing, powers modulo a prime. One panel component per tab, so each canvas mounts fresh.
 */

type View = 'paint' | 'numbers';

export function MixingInPublic() {
  const [view, setView] = useState<View>('paint');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="Version"
          options={[
            { value: 'paint', label: 'Paint' },
            { value: 'numbers', label: 'Numbers' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'paint' ? <PaintPanel /> : <NumbersPanel />}
    </DemoFrame>
  );
}
