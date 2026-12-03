'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { ChainPanel } from './ChainPanel';
import { LatticePanel } from './LatticePanel';

/**
 * New points from old. Rank 1 (37a1): every rational point is a multiple of P = (0, 0); add P again
 * and again and watch the fractions grow like n². Rank 2 (389a1): every point is aP + bQ, and the
 * digits follow a quadratic form on the grid of (a, b). One panel component per view, so each
 * canvas mounts fresh when the view changes.
 */

type View = 'chain' | 'lattice';

export function NewPointsFromOld() {
  const [view, setView] = useState<View>('chain');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <OptionGroup<View>
          aria-label="Curve"
          options={[
            { value: 'chain', label: '37a1: multiples nP' },
            { value: 'lattice', label: '389a1: combinations aP + bQ' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </DemoControls>
      {view === 'chain' ? <ChainPanel /> : <LatticePanel />}
    </DemoFrame>
  );
}
