'use client';

import React from 'react';
import { Tabs } from '../Boltzmann/shared';
import { ClassPanel } from './ClassPanel';
import { CollapsePanel } from './CollapsePanel';
import { FluidsPanel } from './FluidsPanel';
import { LinePanel } from './LinePanel';

/** Critical exponents, measured by hand, by collapse, and in systems that share nothing else. */

const PANELS = [
  { name: 'Lay a line', panel: LinePanel },
  { name: 'Four sizes, one curve', panel: CollapsePanel },
  { name: 'What matters', panel: ClassPanel },
  { name: 'Real fluids', panel: FluidsPanel },
];

export function SameNumbersDifferentStuff() {
  return <Tabs label="Which way to measure" panels={PANELS} />;
}
