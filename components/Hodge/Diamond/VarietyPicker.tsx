'use client';

import React from 'react';
import { LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import type { NamedVariety, VarietySpec } from '@/lib/hodge/diamond-extras';

/** The picker the first two demos share: a family, then its parameters. Each family keeps its own settings. */

type Family = VarietySpec['kind'];

export interface PickerState {
  family: Family;
  genus: number;
  hyperDim: number;
  hyperDegree: number;
  abelianDim: number;
  projectiveDim: number;
  named: NamedVariety;
}

export const DEFAULT_PICKER: PickerState = {
  family: 'named',
  genus: 2,
  hyperDim: 2,
  hyperDegree: 4,
  abelianDim: 2,
  projectiveDim: 2,
  named: 'k3',
};

export function specOf(state: PickerState): VarietySpec {
  switch (state.family) {
    case 'curve':
      return { kind: 'curve', genus: state.genus };
    case 'hypersurface':
      return { kind: 'hypersurface', dim: state.hyperDim, degree: state.hyperDegree };
    case 'abelian':
      return { kind: 'abelian', dim: state.abelianDim };
    case 'projective':
      return { kind: 'projective', dim: state.projectiveDim };
    case 'named':
      return { kind: 'named', name: state.named };
  }
}

const FAMILIES: { value: Family; label: string }[] = [
  { value: 'named', label: 'Famous examples' },
  { value: 'curve', label: 'Curve' },
  { value: 'hypersurface', label: 'Hypersurface' },
  { value: 'abelian', label: 'Abelian variety' },
  { value: 'projective', label: 'Projective space' },
];

const NAMED: { value: NamedVariety; label: string }[] = [
  { value: 'k3', label: 'K3 quartic' },
  { value: 'cubicSurface', label: 'Cubic surface' },
  { value: 'quinticThreefold', label: 'Quintic threefold' },
  { value: 'ellipticCurve', label: 'Elliptic curve' },
];

export function VarietyPicker({ state, onChange }: { state: PickerState; onChange: (next: PickerState) => void }) {
  const set = (patch: Partial<PickerState>) => onChange({ ...state, ...patch });
  return (
    <div className="space-y-3">
      <OptionGroup options={FAMILIES} value={state.family} onValueChange={(family) => set({ family })} aria-label="Kind of variety" />
      {state.family === 'named' && (
        <OptionGroup options={NAMED} value={state.named} onValueChange={(named) => set({ named })} aria-label="Famous example" />
      )}
      {state.family === 'curve' && (
        <LabeledSlider
          label="Genus g"
          value={state.genus}
          displayValue={state.genus === 0 ? '0 (a sphere)' : String(state.genus)}
          min={0}
          max={6}
          onValueChange={(genus) => set({ genus })}
        />
      )}
      {state.family === 'hypersurface' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Dimension n"
            value={state.hyperDim}
            displayValue={`${state.hyperDim} (in ℙ^${state.hyperDim + 1})`}
            min={1}
            max={4}
            onValueChange={(hyperDim) => set({ hyperDim })}
          />
          <LabeledSlider label="Degree d" value={state.hyperDegree} min={1} max={7} onValueChange={(hyperDegree) => set({ hyperDegree })} />
        </div>
      )}
      {state.family === 'abelian' && (
        <LabeledSlider label="Dimension g" value={state.abelianDim} min={1} max={4} onValueChange={(abelianDim) => set({ abelianDim })} />
      )}
      {state.family === 'projective' && (
        <LabeledSlider
          label="Dimension n"
          value={state.projectiveDim}
          displayValue={`ℙ^${state.projectiveDim}`}
          min={1}
          max={4}
          onValueChange={(projectiveDim) => set({ projectiveDim })}
        />
      )}
    </div>
  );
}
