'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { CrowdPanel } from './CrowdPanel';
import { SeaPanel } from './SeaPanel';
import { SqueezePanel } from './SqueezePanel';
import { StarPanel } from './StarPanel';
import { TilesPanel } from './TilesPanel';

/** Three ways of counting the same particles, and what each makes of a crowd, a metal and a star. */

const PANELS = [
  { name: 'List every state', panel: TilesPanel },
  { name: 'A crowd on a ladder', panel: CrowdPanel },
  { name: 'The sea in a metal', panel: SeaPanel },
  { name: 'Squeeze them', panel: SqueezePanel },
  { name: 'A star held up by counting', panel: StarPanel },
];

export function CountingIdenticalThings() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
