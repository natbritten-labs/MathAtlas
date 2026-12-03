'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { BallsPanel } from './BallsPanel';
import { DiscsPanel } from './DiscsPanel';

/**
 * Two balls make a 3-sphere: first two discs glued along their rims into a sphere, then two solid balls
 * glued along their boundary spheres into the 3-sphere. One panel per tab, so only the open tab's
 * canvases and 3D scene exist.
 */

type Step = 'discs' | 'balls';

export function TwoBalls() {
  const [step, setStep] = useState<Step>('discs');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Step"
          options={[
            { value: 'discs', label: '1. Two discs make a sphere' },
            { value: 'balls', label: '2. Two balls make a 3-sphere' },
          ]}
          value={step}
          onValueChange={setStep}
        />
      </div>
      {step === 'discs' ? <DiscsPanel /> : <BallsPanel />}
    </DemoFrame>
  );
}
