'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { CorrelationPanel } from './CorrelationPanel';
import { MilkyPanel } from './MilkyPanel';
import { ZoomPanel } from './ZoomPanel';

/** A critical lattice looks the same at every magnification; how far its spins agree, and why it turns milky. */

const PANELS = [
  { name: 'Zoom out', panel: ZoomPanel },
  { name: 'How far they agree', panel: CorrelationPanel },
  { name: 'Why it turns milky', panel: MilkyPanel },
];

export function FluctuationsOfEverySize() {
  return <Tabs label="Which picture to look at" panels={PANELS} />;
}
