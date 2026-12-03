'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { ClusterPanel } from './ClusterPanel';
import { EdgePanel } from './EdgePanel';
import { ForestPanel } from './ForestPanel';
import { OutbreakPanel } from './OutbreakPanel';
import { SandPanel } from './SandPanel';

/** Connection, contagion and avalanches: critical points with no temperature in them. */

const PANELS = [
  { name: 'A forest', panel: ForestPanel },
  { name: 'A way across', panel: EdgePanel },
  { name: 'Clusters of every size', panel: ClusterPanel },
  { name: 'Outbreaks', panel: OutbreakPanel },
  { name: 'A sandpile', panel: SandPanel },
];

export function GrowingToTheEdge() {
  return <Tabs label="What to grow" panels={PANELS} />;
}
