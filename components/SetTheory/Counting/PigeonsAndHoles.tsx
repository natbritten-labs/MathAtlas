'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { PigeonPanel } from './PigeonPanel';
import { SquarePanel } from './SquarePanel';
import { DivisorPanel } from './DivisorPanel';

/**
 * Demo 1, "Pigeons and holes": more pigeons than holes means some hole is shared (there is no
 * injection from a bigger finite set into a smaller one), and two applications. One component per
 * view, so each mounts fresh when it is shown.
 */
export function PigeonsAndHoles() {
  const [view, setView] = useState<'pigeons' | 'square' | 'divisors'>('pigeons');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the view"
          options={[
            { value: 'pigeons', label: 'Pigeons and holes' },
            { value: 'square', label: 'Five points in a square' },
            { value: 'divisors', label: 'One number divides another' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      {view === 'pigeons' ? <PigeonPanel /> : view === 'square' ? <SquarePanel /> : <DivisorPanel />}
    </DemoFrame>
  );
}
