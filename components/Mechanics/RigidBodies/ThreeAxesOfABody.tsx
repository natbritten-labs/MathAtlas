'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import type { PointMass } from '@/lib/mechanics/rigid-body';
import { vec3 } from '@/lib/mechanics/vec';
import { BuildBodyPanel, type BodyPreset } from './BuildBodyPanel';
import { PolhodePanel } from './PolhodePanel';

/**
 * Where the special axes come from: build a body from point masses, find the
 * directions in which L follows ω, then see the curves L can follow when the
 * same body tumbles freely.
 */

const ball = (m: number, x: number, y: number, z: number): PointMass => ({ m, r: vec3(x, y, z) });

const PRESETS: BodyPreset[] = [
  {
    value: 'lopsided',
    label: 'Lopsided cluster',
    masses: [ball(2, 0.7, 0.1, 0.4), ball(1, -0.6, 0.5, -0.2), ball(1.5, -0.2, -0.6, 0.3), ball(0.8, 0.3, 0.3, -0.7), ball(0.5, -0.4, -0.2, -0.5)],
  },
  {
    value: 'block',
    label: 'Book-like block',
    masses: [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => ball(0.5, 0.8 * i, 0.5 * j, 0.15 * k)))),
  },
  {
    value: 'ell',
    label: 'L-shape',
    masses: [ball(1, -0.4, 0, -0.5), ball(1, 0, 0, -0.5), ball(1, 0.4, 0, -0.5), ball(1, 0.8, 0, -0.5), ball(1, -0.4, 0, -0.1), ball(1, -0.4, 0, 0.3)],
  },
  { value: 'dumbbell', label: 'Dumbbell', masses: [ball(1, 0.6, 0.3, 0.3), ball(1, -0.6, -0.3, -0.3)] },
];

type Panel = 'build' | 'curves';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'build', label: 'Build a body' },
  { value: 'curves', label: 'Curves on the sphere' },
];

export function ThreeAxesOfABody() {
  const [panel, setPanel] = useState<Panel>('build');
  const [masses, setMasses] = useState<PointMass[]>(PRESETS[0].masses);
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Build a body, or watch it tumble" />
      </div>
      {panel === 'build' ? (
        <BuildBodyPanel masses={masses} onMasses={setMasses} presets={PRESETS} />
      ) : (
        <PolhodePanel masses={masses} onMasses={setMasses} presets={PRESETS} />
      )}
    </DemoFrame>
  );
}
