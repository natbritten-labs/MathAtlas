'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CentrePanel } from './CentrePanel';
import { FireworkPanel } from './FireworkPanel';
import { PucksPanel } from './PucksPanel';
import { WrenchPanel } from './WrenchPanel';

/**
 * The centre of mass, in four panels: two carts (with a switch to its own
 * frame), pucks on a table, a firework and a tumbling wrench. Each panel owns
 * its canvases, so a canvas mounts together with the state it draws.
 */

type Panel = 'carts' | 'pucks' | 'firework' | 'wrench';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'carts', label: 'Two carts' },
  { value: 'pucks', label: 'Pucks on a table' },
  { value: 'firework', label: 'A firework' },
  { value: 'wrench', label: 'A thrown wrench' },
];

export function ThePointThatDoesNotNotice() {
  const [panel, setPanel] = useState<Panel>('carts');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which centre of mass to follow" />
      </div>
      {panel === 'carts' && <CentrePanel />}
      {panel === 'pucks' && <PucksPanel />}
      {panel === 'firework' && <FireworkPanel />}
      {panel === 'wrench' && <WrenchPanel />}
    </DemoFrame>
  );
}
