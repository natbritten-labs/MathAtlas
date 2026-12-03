'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { CrooksPanel } from './CrooksPanel';
import { HandPanel } from './HandPanel';
import { RunsPanel } from './RunsPanel';

/** Work done on one molecule, by hand, thousands of times over, and there and back. */

const PANELS = [
  { name: 'By hand', panel: HandPanel },
  { name: 'Thousands of pulls', panel: RunsPanel },
  { name: 'There and back', panel: CrooksPanel },
] as const;

export function PullingTooFast() {
  return <Tabs label="How to pull" panels={PANELS} />;
}
