'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { TriangulationPanel } from './TriangulationPanel';
import { TrilaterationPanel } from './TrilaterationPanel';

/**
 * Two ways to fix positions: triangulation measures one length and many
 * angles; trilateration measures distances, as satellite navigation does.
 */

type Tab = 'angles' | 'distances';
const TABS: { value: Tab; label: string }[] = [
  { value: 'angles', label: 'Triangulation: angles' },
  { value: 'distances', label: 'Trilateration: distances' },
];

export function TriangulationAndTrilateration() {
  const [tab, setTab] = useState<Tab>('angles');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Triangulation or trilateration" />
      </DemoControls>
      {tab === 'angles' && <TriangulationPanel />}
      {tab === 'distances' && <TrilaterationPanel />}
    </DemoFrame>
  );
}
