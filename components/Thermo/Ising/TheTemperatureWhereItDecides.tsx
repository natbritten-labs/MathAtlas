'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { CountPanel } from './CountPanel';
import { CrossingPanel } from './CrossingPanel';
import { MeasurePanel } from './MeasurePanel';
import { SlowingPanel } from './SlowingPanel';
import { ValleysPanel } from './ValleysPanel';

/** Magnetisation, energy and their fluctuations against temperature, and why an endless lattice decides. */

const PANELS = [
  { name: 'Measure', panel: MeasurePanel },
  { name: 'Read off the temperature', panel: CrossingPanel },
  { name: 'Count every state', panel: CountPanel },
  { name: 'Two valleys', panel: ValleysPanel },
  { name: 'Slowing down', panel: SlowingPanel },
];

export function TheTemperatureWhereItDecides() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
