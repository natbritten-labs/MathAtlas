'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { Cobweb } from './Cobweb';
import { PhiFourFlow } from './PhiFourFlow';

/**
 * Three renormalisation maps to iterate: the exact one for the Ising chain,
 * the Migdal–Kadanoff approximation for the plane, and the two-coupling flow
 * of φ⁴ theory in 4 − ε dimensions.
 */

type Tab = 'chain' | 'plane' | 'phi4';
const TABS: { value: Tab; label: string }[] = [
  { value: 'chain', label: '1. The chain, exactly' },
  { value: 'plane', label: '2. The plane, approximately' },
  { value: 'phi4', label: '3. A flow in two couplings' },
];

const BLURBS: Record<Tab, string> = {
  chain:
    'Sum over every other spin of a one-dimensional Ising chain and what is left is again an Ising chain, with a weaker coupling. Tap the diagram to choose a starting coupling and watch it step down.',
  plane:
    'In two dimensions the same trick needs an approximation, and the map it gives crosses the diagonal. Start just below the crossing, then just above.',
  phi4: 'With two couplings the flow is a vector field. Tap to drop points and watch where they go; slide ε to move between four dimensions and three.',
};

export function FlowsAndFixedPoints() {
  const [tab, setTab] = useState<Tab>('chain');
  return (
    <DemoFrame>
      <div className="space-y-2 border-b p-4">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which renormalisation map to iterate" />
        <p className="text-xs text-muted-foreground">{BLURBS[tab]}</p>
      </div>
      {tab === 'phi4' ? <PhiFourFlow /> : <Cobweb key={tab} kind={tab} />}
    </DemoFrame>
  );
}
