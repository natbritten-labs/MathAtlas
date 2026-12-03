'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { IntegersPanel } from './IntegersPanel';
import { RationalsPanel } from './RationalsPanel';
import { ShapesPanel } from './ShapesPanel';

/**
 * Demo 3, "Building numbers by gluing": the integers as classes of pairs of naturals, the rationals as
 * classes of pairs of integers, and a circle and a torus glued from a segment and a square. Each tab
 * is its own component.
 */
type Tab = 'integers' | 'rationals' | 'shapes';

export function GluingNumbers() {
  const [tab, setTab] = useState<Tab>('integers');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose what to build"
          options={[
            { value: 'integers', label: 'Integers from pairs' },
            { value: 'rationals', label: 'Fractions from pairs' },
            { value: 'shapes', label: 'Shapes by gluing' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'integers' ? <IntegersPanel /> : tab === 'rationals' ? <RationalsPanel /> : <ShapesPanel />}
    </DemoFrame>
  );
}
