'use client';

import React from 'react';
import { EvenPanel } from './EvenPanel';
import { LevelsPanel } from './LevelsPanel';
import { WobblePanel } from './WobblePanel';
import { Tabs } from './shared';

/** One sum over levels, and everything that can be read off it. */

const PANELS = [
  { name: 'Build the levels', panel: LevelsPanel },
  { name: 'The wobble', panel: WobblePanel },
  { name: 'The most even spread', panel: EvenPanel },
];

export function ThePartitionFunction() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
