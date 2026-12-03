'use client';

import React from 'react';
import { DemoFrame } from '@/components/shared/DemoControls';
import { ArithmetisationPanel } from './ArithmetisationPanel';
import { BarrierMap } from './BarrierMap';

/**
 * The trick that got past relativisation (a formula as a polynomial, which
 * can be evaluated where an oracle has nothing to say), followed by the table
 * of techniques against the three barriers.
 */
export function ArithmetizationAndTheMap() {
  return (
    <DemoFrame>
      <ArithmetisationPanel />
      <BarrierMap />
    </DemoFrame>
  );
}
