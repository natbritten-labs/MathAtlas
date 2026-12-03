'use client';

import React from 'react';
import { BarrierPanel } from './BarrierPanel';
import { ChannelsPanel } from './ChannelsPanel';
import { HydrogenPanel } from './HydrogenPanel';
import { MagnetPanel } from './MagnetPanel';
import { StarsPanel } from './StarsPanel';
import { Tabs } from './shared';

/** Five uses of one factor: heat capacities, reaction rates, stars, ion channels and magnets. */

const PANELS = [
  { name: 'Hydrogen’s heat', panel: HydrogenPanel },
  { name: 'Why warm is fast', panel: BarrierPanel },
  { name: 'Lines in stars', panel: StarsPanel },
  { name: 'A channel in a nerve', panel: ChannelsPanel },
  { name: 'Magnets and cold', panel: MagnetPanel },
];

export function ItExplainsThings() {
  return <Tabs label="What to explain" panels={PANELS} />;
}
