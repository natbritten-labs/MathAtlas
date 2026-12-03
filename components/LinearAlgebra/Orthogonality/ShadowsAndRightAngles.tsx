'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { PlaneProjection3D } from './PlaneProjection3D';
import { ShadowBoard } from './ShadowBoard';

/**
 * Demo 1, "Shadows and right angles": the dot product as alignment on a board you drag, and in 3D the
 * projection of a vector onto a plane with its perpendicular error. Each view is its own component, so
 * the 3D scene (and its WebGL context) exists only while it is shown.
 */
export function ShadowsAndRightAngles() {
  const [view, setView] = useState<'2d' | '3d'>('2d');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the view"
          options={[
            { value: '2d', label: 'Two vectors in the plane' },
            { value: '3d', label: 'Onto a plane in 3D' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      {view === '2d' ? <ShadowBoard /> : <PlaneProjection3D />}
    </DemoFrame>
  );
}
