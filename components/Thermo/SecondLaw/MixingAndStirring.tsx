'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { GibbsPanel } from './GibbsPanel';
import { MixPanel } from './MixPanel';
import { StirPanel } from './StirPanel';
import { WorkOfMixingPanel } from './WorkOfMixingPanel';

/** Two gases mixing, the same gas “mixing” with itself, dye stirred in and out, and the work mixing could have done. */

type Panel = 'mix' | 'gibbs' | 'stir' | 'work';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'mix', label: 'Two gases' },
  { value: 'gibbs', label: 'The same gas twice' },
  { value: 'stir', label: 'Stirring' },
  { value: 'work', label: 'Work from mixing' },
];

export function MixingAndStirring() {
  const [panel, setPanel] = useState<Panel>('mix');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which experiment to run" />
      </div>
      {panel === 'mix' && <MixPanel />}
      {panel === 'gibbs' && <GibbsPanel />}
      {panel === 'stir' && <StirPanel />}
      {panel === 'work' && <WorkOfMixingPanel />}
    </DemoFrame>
  );
}
