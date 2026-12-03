'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { CellPanel } from './CellPanel';
import { FuelPanel } from './FuelPanel';
import { OsmosisPanel } from './OsmosisPanel';
import { OxygenPanel } from './OxygenPanel';
import { ReactionPanel } from './ReactionPanel';
import { TerracePanel } from './TerracePanel';

/** Reactions, particles moving between places, binding, osmosis and fuel: all settle where free energy is least. */

const PANELS = [
  { name: 'A reaction', panel: ReactionPanel },
  { name: 'Between two boxes', panel: TerracePanel },
  { name: 'Catching oxygen', panel: OxygenPanel },
  { name: 'Osmosis', panel: OsmosisPanel },
  { name: 'Paying the way up', panel: FuelPanel },
  { name: 'The most work', panel: CellPanel },
] as const;

export function ReachingBalance() {
  return <Tabs label="Which balance to look at" panels={PANELS} />;
}
