'use client';

import React from 'react';
import { AirPanel } from './AirPanel';
import { GravityPanel } from './GravityPanel';
import { LoanPanel } from './LoanPanel';
import { Tabs } from './shared';

/** Why the chance of borrowing E is e^{−E/kT}: by counting, by simulation, and in real air. */

const PANELS = [
  { name: 'Counting the loans', panel: LoanPanel },
  { name: 'Discs under gravity', panel: GravityPanel },
  { name: 'Real air', panel: AirPanel },
];

export function BorrowingFromABath() {
  return <Tabs label="Which experiment to run" panels={PANELS} />;
}
