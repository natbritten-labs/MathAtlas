'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { ChainPanel } from './ChainPanel';
import { DimensionsPanel } from './DimensionsPanel';
import { IslandsPanel } from './IslandsPanel';
import { LaddersPanel } from './LaddersPanel';

/** A chain never orders; a plane does. Walls, widths, islands and dimensions. */

const PANELS = [
  { name: 'A chain', panel: ChainPanel },
  { name: 'Wider and wider', panel: LaddersPanel },
  { name: 'Islands', panel: IslandsPanel },
  { name: 'Dimensions', panel: DimensionsPanel },
];

export function OneDimensionIsNotEnough() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
