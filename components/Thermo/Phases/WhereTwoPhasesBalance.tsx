'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { AreasPanel } from './AreasPanel';
import { CylinderPanel } from './CylinderPanel';
import { MapPanel } from './MapPanel';
import { RoundPanel } from './RoundPanel';
import { SkatePanel } from './SkatePanel';

/** The pressure at which two phases live together: from an equation, in a cylinder, on the map of a real substance. */
export function WhereTwoPhasesBalance() {
  return (
    <Tabs
      label="Which picture to use"
      panels={[
        { name: 'Two equal areas', panel: AreasPanel },
        { name: 'In a cylinder', panel: CylinderPanel },
        { name: 'A map of water', panel: MapPanel },
        { name: 'Round the critical point', panel: RoundPanel },
        { name: 'Under a skate', panel: SkatePanel },
      ]}
    />
  );
}
