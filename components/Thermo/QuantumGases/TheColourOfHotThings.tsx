'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { CavityPanel } from './CavityPanel';
import { GlowPanel } from './GlowPanel';
import { SolidsPanel } from './SolidsPanel';

/** Waves in an oven, the colours they make, and the same trick for vibrating solids. */

const PANELS = [
  { name: 'An oven full of waves', panel: CavityPanel },
  { name: 'The glow', panel: GlowPanel },
  { name: 'The same trick for solids', panel: SolidsPanel },
];

export function TheColourOfHotThings() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
