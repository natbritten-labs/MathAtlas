'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CircleEnergy } from './CircleEnergy';
import { MeshPythagoras } from './MeshPythagoras';

/**
 * Least energy, twice: on a circle, where the harmonic flow c dθ beats every c dθ + df; and on a
 * torus, where ‖h + dα‖² = ‖h‖² + ‖dα‖² is computed both ways. One component per tab, so each
 * canvas is mounted fresh when its tab is chosen.
 */

type Tab = 'circle' | 'surface';

export function LeastEnergy() {
  const [tab, setTab] = useState<Tab>('circle');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          options={[
            { value: 'circle' as Tab, label: 'On a circle' },
            { value: 'surface' as Tab, label: 'On a torus' },
          ]}
          value={tab}
          onValueChange={setTab}
          aria-label="Where to compare energies"
        />
      </DemoControls>
      <div className="p-4">{tab === 'circle' ? <CircleEnergy /> : <MeshPythagoras />}</div>
    </DemoFrame>
  );
}
