'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { BathPanel } from './BathPanel';
import { CountPanel } from './CountPanel';
import { CrowdingPanel } from './CrowdingPanel';
import { FoldPanel } from './FoldPanel';
import { RubberPanel } from './RubberPanel';

/** A rubber band, its shapes counted, a hairpin that melts, where F comes from, and order out of crowding. */

const PANELS = [
  { name: 'Rubber', panel: RubberPanel },
  { name: 'Count the shapes', panel: CountPanel },
  { name: 'Fold or melt', panel: FoldPanel },
  { name: 'Why F', panel: BathPanel },
  { name: 'Order from crowding', panel: CrowdingPanel },
] as const;

export function EnergyAgainstEntropy() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
