'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CyclicPanel } from './CyclicPanel';
import { InscribedPanel } from './InscribedPanel';
import { SemicirclePanel } from './SemicirclePanel';
import { ViewersPanel } from './ViewersPanel';

/**
 * The inscribed angle theorem and its family: the angle in a semicircle,
 * cyclic quadrilaterals, and every seat on an arc seeing the same angle.
 */

type Mode = 'inscribed' | 'semicircle' | 'cyclic' | 'viewers';
const MODES: { value: Mode; label: string }[] = [
  { value: 'inscribed', label: 'Inscribed angle' },
  { value: 'semicircle', label: 'Angle in a semicircle' },
  { value: 'cyclic', label: 'Cyclic quadrilateral' },
  { value: 'viewers', label: 'Many viewers' },
];

export function TheAngleThatWillNotChange() {
  const [mode, setMode] = useState<Mode>('inscribed');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Theorem" />
      </DemoControls>
      {mode === 'inscribed' && <InscribedPanel />}
      {mode === 'semicircle' && <SemicirclePanel />}
      {mode === 'cyclic' && <CyclicPanel />}
      {mode === 'viewers' && <ViewersPanel />}
    </DemoFrame>
  );
}
