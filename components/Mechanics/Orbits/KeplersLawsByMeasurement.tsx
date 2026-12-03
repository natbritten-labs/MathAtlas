'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { AreasPanel } from './AreasPanel';
import { EllipsePanel } from './EllipsePanel';
import { PeriodsPanel } from './PeriodsPanel';
import { WeighingPanel } from './WeighingPanel';

/** Kepler's three laws, each checked on a simulated orbit or on real data, and the third put to use. */

type Panel = 'ellipse' | 'areas' | 'periods' | 'weigh';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'ellipse', label: 'First law: ellipses' },
  { value: 'areas', label: 'Second law: equal areas' },
  { value: 'periods', label: 'Third law: T² and a³' },
  { value: 'weigh', label: 'Use it: weigh the Sun' },
];

export function KeplersLawsByMeasurement() {
  const [panel, setPanel] = useState<Panel>('ellipse');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which of Kepler’s laws to check" />
      </div>
      {panel === 'ellipse' && <EllipsePanel />}
      {panel === 'areas' && <AreasPanel />}
      {panel === 'periods' && <PeriodsPanel />}
      {panel === 'weigh' && <WeighingPanel />}
    </DemoFrame>
  );
}
