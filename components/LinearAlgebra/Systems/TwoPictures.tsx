'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { TwoPictures2D } from './TwoPictures2D';
import { TwoPictures3D } from './TwoPictures3D';

/**
 * Demo 2, "Two pictures of one system": rows (lines or planes crossing) and columns (combining A's
 * columns to reach b), for 2 unknowns on a board or 3 unknowns in 3D. One component per mode, so
 * each mounts its own canvases or scenes.
 */
export function TwoPictures() {
  const [mode, setMode] = useState<2 | 3>(2);
  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <OptionGroup<2 | 3>
          aria-label="Number of unknowns"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 2, label: '2 unknowns: lines' },
            { value: 3, label: '3 unknowns: planes' },
          ]}
        />
      </div>
      {mode === 2 ? <TwoPictures2D /> : <TwoPictures3D />}
    </DemoFrame>
  );
}
