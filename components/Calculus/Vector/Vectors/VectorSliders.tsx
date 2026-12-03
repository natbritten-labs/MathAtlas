'use client';

import React from 'react';
import { LabeledSlider } from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import type { Vec3 } from '@/lib/calculus/vectors';
import { fmt } from '../sceneKit';

/**
 * Three sliders for the components of a vector (or a point), laid out in a
 * row, with the vector’s colour as the slider accent.
 */
export function VectorSliders({
  name,
  value,
  onChange,
  tone,
  min = -3,
  max = 3,
  step = 0.1,
  lockZ = false,
  componentLabels,
}: {
  name: string;
  value: Vec3;
  onChange: (v: Vec3) => void;
  tone?: AccentColor;
  min?: number;
  max?: number;
  step?: number;
  lockZ?: boolean;
  /** e.g. ['x', 'y', 'z'] for a point; by default the name with subscripts 1, 2, 3 */
  componentLabels?: [string, string, string];
}) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {[0, 1, 2].map((i) => (
        <LabeledSlider
          key={i}
          tone={tone}
          label={componentLabels ? `${name} ${componentLabels[i]}` : `${name}${'₁₂₃'[i]}`}
          aria-label={`${name}, ${'xyz'[i]} component`}
          value={value[i]}
          displayValue={fmt(value[i], 1)}
          min={min}
          max={max}
          step={step}
          disabled={lockZ && i === 2}
          onValueChange={(x) => {
            const next: Vec3 = [...value];
            next[i] = x;
            onChange(next);
          }}
        />
      ))}
    </div>
  );
}
