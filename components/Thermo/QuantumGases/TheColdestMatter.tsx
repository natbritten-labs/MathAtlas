'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { EvaporationPanel } from './EvaporationPanel';
import { FlightPanel } from './FlightPanel';
import { LadderPanel } from './LadderPanel';
import { OverlapPanel } from './OverlapPanel';
import { TrapPanel } from './TrapPanel';

/** Bosons cooled until they share one state: in levels, in flight, as waves, and how it is done. */

const PANELS = [
  { name: 'Cool a trap', panel: TrapPanel },
  { name: 'Let them go', panel: FlightPanel },
  { name: 'When waves overlap', panel: OverlapPanel },
  { name: 'Cooling by evaporation', panel: EvaporationPanel },
  { name: 'How cold is cold', panel: LadderPanel },
];

export function TheColdestMatter() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
