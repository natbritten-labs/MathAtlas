'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { BisectorsPanel } from './BisectorsPanel';
import { DiagonalsPanel } from './DiagonalsPanel';
import { MediansPanel } from './MediansPanel';
import { RightAnglePanel } from './RightAnglePanel';
import { VarignonPanel } from './VarignonPanel';

/**
 * Five theorems proved by calculation. Each shows a figure to drag and the
 * algebra that proves the theorem, with the figure's numbers substituted
 * live beneath the symbols; the readouts are measured from the figure.
 */

type Theorem = 'medians' | 'diagonals' | 'varignon' | 'semicircle' | 'bisectors';
const THEOREMS: { value: Theorem; label: string }[] = [
  { value: 'medians', label: 'Medians' },
  { value: 'diagonals', label: 'Parallelogram diagonals' },
  { value: 'varignon', label: 'Varignon' },
  { value: 'semicircle', label: 'Angle in a semicircle' },
  { value: 'bisectors', label: 'Perpendicular bisectors' },
];

export function ProofByCalculation() {
  const [theorem, setTheorem] = useState<Theorem>('medians');
  const [snap, setSnap] = useState(true);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup options={THEOREMS} value={theorem} onValueChange={setTheorem} aria-label="Theorem" />
          <ToggleButton pressed={snap} onPressedChange={setSnap}>
            Snap to whole numbers
          </ToggleButton>
        </div>
      </DemoControls>
      {theorem === 'medians' && <MediansPanel snap={snap} />}
      {theorem === 'diagonals' && <DiagonalsPanel snap={snap} />}
      {theorem === 'varignon' && <VarignonPanel snap={snap} />}
      {theorem === 'semicircle' && <RightAnglePanel snap={snap} />}
      {theorem === 'bisectors' && <BisectorsPanel snap={snap} />}
    </DemoFrame>
  );
}
