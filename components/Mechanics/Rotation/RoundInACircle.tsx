'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CarOnABend } from './CarOnABend';
import { Satellite } from './Satellite';
import { VerticalCircle } from './VerticalCircle';
import { WhirledBall } from './WhirledBall';

/**
 * Going round at steady speed is accelerating. Four settings of the same
 * fact: something must supply a force towards the centre of size mv²/r, and
 * in each one it is an ordinary force (a string, friction, the road, gravity).
 */

type Panel = 'ball' | 'car' | 'vertical' | 'satellite';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'ball', label: 'Ball on a string' },
  { value: 'car', label: 'Car on a bend' },
  { value: 'vertical', label: 'Vertical circle' },
  { value: 'satellite', label: 'Satellite' },
];

export function RoundInACircle() {
  const [panel, setPanel] = useState<Panel>('ball');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={PANELS} value={panel} onValueChange={setPanel} aria-label="Which circular motion to study" />
      </div>
      {panel === 'ball' && <WhirledBall />}
      {panel === 'car' && <CarOnABend />}
      {panel === 'vertical' && <VerticalCircle />}
      {panel === 'satellite' && <Satellite />}
    </DemoFrame>
  );
}
