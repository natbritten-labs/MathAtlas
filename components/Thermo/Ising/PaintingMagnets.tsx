'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { HysteresisPanel } from './HysteresisPanel';
import { PaintPanel } from './PaintPanel';
import { RulePanel } from './RulePanel';

/** The model itself: a lattice to paint, the rule for one spin, and a field to sweep. */

const PANELS = [
  { name: 'Paint and cool', panel: PaintPanel },
  { name: 'One spin', panel: RulePanel },
  { name: 'Sweep the field', panel: HysteresisPanel },
];

export function PaintingMagnets() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
