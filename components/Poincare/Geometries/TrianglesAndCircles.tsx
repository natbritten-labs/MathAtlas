'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CircleGrowth } from './CircleGrowth';
import { TriangleTrio } from './TriangleTrio';

/** Demo 2: measuring from inside. Triangles in the first tab, circles in the second. */
export function TrianglesAndCircles() {
  const [tab, setTab] = useState<'triangles' | 'circles'>('triangles');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Panel"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'triangles', label: 'Triangles' },
            { value: 'circles', label: 'Circles' },
          ]}
        />
      </div>
      {tab === 'triangles' ? <TriangleTrio /> : <CircleGrowth />}
    </DemoFrame>
  );
}
