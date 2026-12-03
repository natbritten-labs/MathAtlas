'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { DropPanel } from './DropPanel';
import { HeatPanel } from './HeatPanel';
import { RampPanel } from './RampPanel';
import { StickyPanel } from './StickyPanel';

/** A few hundred sticky particles: their three states, the heat it takes to change them, and why stickiness matters. */
export function SolidLiquidGas() {
  return (
    <Tabs
      label="Which experiment to run"
      panels={[
        { name: 'Heat and cool', panel: HeatPanel },
        { name: 'Two sudden jumps', panel: RampPanel },
        { name: 'Why they stick', panel: StickyPanel },
        { name: 'A drop rounds itself', panel: DropPanel },
      ]}
    />
  );
}
