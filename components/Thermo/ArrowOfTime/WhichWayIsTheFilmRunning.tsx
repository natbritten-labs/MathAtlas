'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CloudPanel } from './CloudPanel';
import { FilmPanel } from './FilmPanel';
import { OriginPanel } from './OriginPanel';
import { PondPanel } from './PondPanel';

/** Films of a gas with and without an arrow, and where the arrow came from. */

type Panel = 'film' | 'origin' | 'cloud' | 'pond';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'film', label: 'Films' },
  { value: 'origin', label: 'Back to the beginning' },
  { value: 'cloud', label: 'Gravity clumps' },
  { value: 'pond', label: 'Other arrows' },
];

export function WhichWayIsTheFilmRunning() {
  const [panel, setPanel] = useState<Panel>('film');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="What to look at" />
      </div>
      {panel === 'film' && <FilmPanel />}
      {panel === 'origin' && <OriginPanel />}
      {panel === 'cloud' && <CloudPanel />}
      {panel === 'pond' && <PondPanel />}
    </DemoFrame>
  );
}
