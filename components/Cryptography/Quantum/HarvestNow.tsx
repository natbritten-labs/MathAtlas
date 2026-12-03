'use client';

import React from 'react';
import { DemoFrame } from '@/components/shared/DemoControls';
import { MoscaPanel } from './MoscaPanel';
import { EstimatesPanel } from './EstimatesPanel';

/**
 * Demo 3: harvest now, decrypt later. Mosca's inequality as a timeline, with Eve recording traffic into
 * a vault that opens when the quantum computer arrives; beneath it, the published estimates of the
 * machine needed to factor RSA-2048, falling over time, beside the largest real devices.
 */
export function HarvestNow() {
  return (
    <DemoFrame>
      <MoscaPanel />
      <div className="border-t" />
      <EstimatesPanel />
    </DemoFrame>
  );
}
