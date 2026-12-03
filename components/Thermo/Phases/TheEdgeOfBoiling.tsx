'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { BarrierPanel } from './BarrierPanel';
import { QuenchPanel } from './QuenchPanel';
import { RealPanel } from './RealPanel';
import { SeedsPanel } from './SeedsPanel';

/** How a phase change gets started: a barrier to climb by luck, seeds that lower it, and the quench that has none. */
export function TheEdgeOfBoiling() {
  return (
    <Tabs
      label="Which experiment to run"
      panels={[
        { name: 'Waiting for luck', panel: BarrierPanel },
        { name: 'A speck of dust', panel: SeedsPanel },
        { name: 'Real water', panel: RealPanel },
        { name: 'A sudden quench', panel: QuenchPanel },
      ]}
    />
  );
}
