'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { SubsetPanel } from './SubsetPanel';
import { CatalanPanel } from './CatalanPanel';
import { LatticePanel } from './LatticePanel';
import { ReflectionPanel } from './ReflectionPanel';

/**
 * Demo 2, "Pair them off": synchronised pictures of the two (or three) sides of a bijection, stepped
 * through every object, and the reflection principle animated. One component per view.
 */
export function PairThemOff() {
  const [view, setView] = useState<'subsets' | 'catalan' | 'lattice' | 'reflection'>('subsets');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the family"
          options={[
            { value: 'subsets', label: 'Subsets ↔ bit strings' },
            { value: 'catalan', label: 'Brackets ↔ paths ↔ trees' },
            { value: 'lattice', label: 'Lattice paths ↔ words' },
            { value: 'reflection', label: 'The reflection trick' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      {view === 'subsets' ? <SubsetPanel /> : view === 'catalan' ? <CatalanPanel /> : view === 'lattice' ? <LatticePanel /> : <ReflectionPanel />}
    </DemoFrame>
  );
}
