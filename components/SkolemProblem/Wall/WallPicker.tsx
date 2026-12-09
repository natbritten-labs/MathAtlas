'use client';

import React from 'react';
import { OptionGroup } from '@/components/shared/DemoControls';
import { WALL_EXAMPLES } from '@/lib/skolem/torus';

/** Choose one of the order-5 recurrences of the wall shape. */
export function WallPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">Sequence</span>
      <OptionGroup aria-label="Sequence" options={WALL_EXAMPLES.map((e) => ({ value: e.id, label: e.label }))} value={value} onValueChange={onChange} />
    </div>
  );
}

export const wallExample = (id: string) => WALL_EXAMPLES.find((e) => e.id === id) ?? WALL_EXAMPLES[0];
