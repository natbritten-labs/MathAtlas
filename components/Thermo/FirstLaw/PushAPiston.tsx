'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BouncePanel } from './BouncePanel';
import { FreeExpansionPanel } from './FreeExpansionPanel';
import { PistonPanel } from './PistonPanel';

/**
 * The simulated gas behind a piston: squeezed with insulated walls or with
 * walls that are heat baths, let into an empty half of the box, and one bounce
 * magnified.
 */

type Tab = 'insulated' | 'bath' | 'free' | 'bounce';
const TABS: { value: Tab; label: string }[] = [
  { value: 'insulated', label: 'Insulated walls' },
  { value: 'bath', label: 'Heat-bath walls' },
  { value: 'free', label: 'Free expansion' },
  { value: 'bounce', label: 'One bounce, magnified' },
];

export function PushAPiston() {
  const [tab, setTab] = useState<Tab>('insulated');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Experiment" />
      </DemoControls>
      {tab === 'insulated' && <PistonPanel key="insulated" baths={false} />}
      {tab === 'bath' && <PistonPanel key="bath" baths />}
      {tab === 'free' && <FreeExpansionPanel />}
      {tab === 'bounce' && <BouncePanel />}
    </DemoFrame>
  );
}
